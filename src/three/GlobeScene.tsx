import { Html, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  earthAngle,
  fibonacciLatLon,
  latLonToVec,
  loadLandMask,
  ORBIT_PERIOD_S,
  stationGround,
  stationInertial,
  sunEarthFixed,
  type LandMask,
} from './geo'

/** Station orbit radius in globe units. Real altitude is 0.064 R⊕; doubled so it reads at this scale. */
const ORBIT_R = 1.13

export interface Telemetry {
  lat: number
  lon: number
  sunlit: boolean
  overLand: boolean
  simTime: number
}

export interface GlobeProps {
  active: boolean
  speed: number
  follow: boolean
  interactive: boolean
  reduced: boolean
  onFollowChange: (follow: boolean) => void
  onTelemetry: (t: Telemetry) => void
}

const HOTSPOTS = [
  { id: 'launch', lat: 28.57, lon: -80.65, label: 'Launch · Florida' },
  { id: 'recovery', lat: 27.5, lon: -117.5, label: 'Splashdown · Pacific' },
]

/* ---------- Shaders ---------- */

const dotsVertex = /* glsl */ `
  uniform float uSize;
  uniform float uPixelRatio;
  uniform vec3 uSun;
  attribute float aRand;
  varying float vLight;
  varying float vRand;
  varying float vFacing;
  void main() {
    vec3 worldN = normalize((modelMatrix * vec4(position, 0.0)).xyz);
    vLight = dot(worldN, uSun);
    vRand = aRand;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
    gl_PointSize = uSize * uPixelRatio * (0.8 + aRand * 0.4) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const dotsFragment = /* glsl */ `
  uniform float uTime;
  varying float vLight;
  varying float vRand;
  varying float vFacing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float disc = smoothstep(0.5, 0.18, d);
    float day = smoothstep(-0.12, 0.22, vLight);
    vec3 dayCol = mix(vec3(0.52, 0.66, 0.86), vec3(0.97, 0.94, 0.88), clamp(vLight * 1.4, 0.0, 1.0));
    float city = step(0.86, vRand) * (0.8 + 0.2 * sin(uTime * 1.7 + vRand * 90.0));
    vec3 nightCol = mix(vec3(0.16, 0.22, 0.4), vec3(1.0, 0.72, 0.4), city);
    vec3 col = mix(nightCol, dayCol, day);
    float a = disc * mix(0.5 + city * 0.5, 0.95, day) * smoothstep(-0.05, 0.3, vFacing);
    gl_FragColor = vec4(col, a);
  }
`

const oceanVertex = /* glsl */ `
  varying vec3 vWorldN;
  varying vec3 vViewN;
  varying vec3 vViewPos;
  void main() {
    vWorldN = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vViewN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const oceanFragment = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uSunView;
  varying vec3 vWorldN;
  varying vec3 vViewN;
  varying vec3 vViewPos;
  void main() {
    float l = dot(vWorldN, uSun);
    vec3 col = mix(vec3(0.012, 0.018, 0.04), vec3(0.04, 0.1, 0.22), smoothstep(-0.2, 0.7, l));
    vec3 v = normalize(-vViewPos);
    float fres = pow(1.0 - max(dot(vViewN, v), 0.0), 3.0);
    col += fres * mix(vec3(0.04, 0.08, 0.22), vec3(0.3, 0.55, 1.0), smoothstep(-0.3, 0.5, l)) * 0.6;
    vec3 h = normalize(uSunView + v);
    col += pow(max(dot(vViewN, h), 0.0), 90.0) * vec3(1.0, 0.85, 0.65) * 0.55 * step(0.0, l);
    // Warm band along the terminator.
    col += vec3(1.0, 0.45, 0.2) * 0.08 * (1.0 - smoothstep(0.0, 0.18, abs(l)));
    gl_FragColor = vec4(col, 1.0);
  }
`

const atmoVertex = /* glsl */ `
  varying vec3 vViewN;
  varying vec3 vWorldN;
  void main() {
    vViewN = normalize(normalMatrix * normal);
    vWorldN = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const atmoFragment = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vViewN;
  varying vec3 vWorldN;
  void main() {
    // Back faces: z is 0 at the outer silhouette and grows towards the planet edge,
    // so the glow hugs the limb and fades out into space.
    float rim = pow(smoothstep(0.0, 0.5, -vViewN.z), 2.2);
    float lit = smoothstep(-0.45, 0.6, dot(vWorldN, uSun));
    vec3 col = mix(vec3(0.15, 0.28, 0.7), vec3(0.45, 0.7, 1.0), lit);
    gl_FragColor = vec4(col, rim * (0.25 + lit * 0.75));
  }
`

/* ---------- Pieces ---------- */

function LandDots({ mask, sun }: { mask: LandMask; sun: React.RefObject<THREE.Vector3> }) {
  const { gl, size } = useThree()
  const mobile = size.width < 640
  const geometry = useMemo(() => {
    const pos: number[] = []
    const rand: number[] = []
    for (const { lat, lon } of fibonacciLatLon(mobile ? 22_000 : 40_000)) {
      if (!mask.isLand(lat, lon)) continue
      pos.push(...latLonToVec(lat, lon, 1.002))
      rand.push(Math.random())
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aRand', new THREE.Float32BufferAttribute(rand, 1))
    return g
  }, [mask, mobile])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: dotsVertex,
        fragmentShader: dotsFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSize: { value: mobile ? 9 : 8 },
          uPixelRatio: { value: gl.getPixelRatio() },
          uSun: { value: new THREE.Vector3() },
          uTime: { value: 0 },
        },
      }),
    [gl, mobile],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock }) => {
    material.uniforms.uSun.value.copy(sun.current)
    material.uniforms.uTime.value = clock.elapsedTime
  })

  return <points geometry={geometry} material={material} />
}

function Ocean({ sun }: { sun: React.RefObject<THREE.Vector3> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: oceanVertex,
        fragmentShader: oceanFragment,
        uniforms: { uSun: { value: new THREE.Vector3() }, uSunView: { value: new THREE.Vector3() } },
      }),
    [],
  )
  useFrame(({ camera }) => {
    material.uniforms.uSun.value.copy(sun.current)
    material.uniforms.uSunView.value.copy(sun.current).transformDirection(camera.matrixWorldInverse)
  })
  return (
    <mesh material={material}>
      <sphereGeometry args={[0.995, 96, 96]} />
    </mesh>
  )
}

function Atmosphere({ sun }: { sun: React.RefObject<THREE.Vector3> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmoVertex,
        fragmentShader: atmoFragment,
        uniforms: { uSun: { value: new THREE.Vector3() } },
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  useFrame(() => material.uniforms.uSun.value.copy(sun.current))
  return (
    <mesh material={material} scale={1.12}>
      <sphereGeometry args={[1, 64, 64]} />
    </mesh>
  )
}

function StationModel() {
  const panel = <meshStandardMaterial color="#20355f" emissive="#122248" metalness={0.6} roughness={0.35} />
  return (
    <group scale={0.55}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.07, 12]} />
        <meshStandardMaterial color="#eeece7" roughness={0.5} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.004, 0.004, 0.16]} />
        <meshStandardMaterial color="#b9bac2" />
      </mesh>
      {[-0.06, 0.06].map((z) =>
        [-1, 1].map((s) => (
          <mesh key={`${z}${s}`} position={[0, s * 0.028, z]}>
            <boxGeometry args={[0.03, 0.045, 0.002]} />
            {panel}
          </mesh>
        )),
      )}
    </group>
  )
}

function Hotspot({ lat, lon, label }: { lat: number; lon: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const pos = useMemo(() => new THREE.Vector3(...latLonToVec(lat, lon, 1.005)), [lat, lon])
  const world = useMemo(() => new THREE.Vector3(), [])
  const group = useRef<THREE.Group>(null)

  useFrame(({ camera }) => {
    if (!group.current || !ref.current) return
    group.current.getWorldPosition(world)
    // Fade labels out as they rotate behind the planet.
    const facing = world.clone().normalize().dot(camera.position.clone().normalize())
    ref.current.style.opacity = String(THREE.MathUtils.smoothstep(facing, 0.05, 0.35))
  })

  return (
    <group ref={group} position={pos}>
      <mesh>
        <sphereGeometry args={[0.008, 12, 12]} />
        <meshBasicMaterial color="#ff8a4c" />
      </mesh>
      <Html ref={ref} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="translate-x-[calc(50%+10px)] rounded-full border border-white/10 bg-[#05060a]/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap text-[#eeece7] uppercase backdrop-blur">
          {label}
        </div>
      </Html>
    </group>
  )
}

/* ---------- Scene ---------- */

function World({
  mask,
  speed,
  follow,
  interactive,
  reduced,
  onFollowChange,
  onTelemetry,
}: Omit<GlobeProps, 'active'> & { mask: LandMask }) {
  const earth = useRef<THREE.Group>(null)
  const station = useRef<THREE.Group>(null)
  const controls = useRef<OrbitControlsImpl>(null)
  const sun = useRef(new THREE.Vector3(1, 0, 0))
  const simTime = useRef(Date.now() / 1000)
  const frame = useRef(0)
  const camera = useThree((s) => s.camera)
  const aspect = useThree((s) => s.size.width / s.size.height)

  // Pull the camera back on narrow screens so the whole planet stays in frame.
  useEffect(() => {
    camera.position.setLength(aspect < 0.8 ? 5.6 : aspect < 1.2 ? 4.8 : 4.3)
  }, [aspect, camera])

  const orbitLine = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 256; i++)
      pts.push(new THREE.Vector3(...stationInertial((i / 256) * ORBIT_PERIOD_S)).multiplyScalar(ORBIT_R))
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [])

  const TRACK = 160
  const track = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRACK * 3), 3))
    return g
  }, [])

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), next: new THREE.Vector3(), desired: new THREE.Vector3() }), [])

  const lines = useMemo(() => {
    const orbit = new THREE.LineLoop(
      orbitLine,
      new THREE.LineDashedMaterial({
        color: '#eeece7',
        transparent: true,
        opacity: 0.28,
        dashSize: 0.02,
        gapSize: 0.02,
      }),
    )
    orbit.computeLineDistances()
    const ground = new THREE.Line(
      track,
      new THREE.LineBasicMaterial({ color: '#ff8a4c', transparent: true, opacity: 0.75 }),
    )
    ground.frustumCulled = false
    return { orbit, ground }
  }, [orbitLine, track])

  useEffect(
    () => () => {
      orbitLine.dispose()
      track.dispose()
      ;(lines.orbit.material as THREE.Material).dispose()
      ;(lines.ground.material as THREE.Material).dispose()
    },
    [orbitLine, track, lines],
  )

  useFrame((_, delta) => {
    simTime.current += Math.min(delta, 0.1) * speed
    const t = simTime.current
    const theta = earthAngle(t)
    earth.current!.rotation.y = theta

    // Sun direction in world space = Earth-fixed direction rotated with the planet.
    sun.current.set(...sunEarthFixed(t)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, theta)

    // Station on its inertial orbit, nose along the velocity vector.
    tmp.v.set(...stationInertial(t)).multiplyScalar(ORBIT_R)
    tmp.next.set(...stationInertial(t + 20)).multiplyScalar(ORBIT_R)
    station.current!.position.copy(tmp.v)
    station.current!.lookAt(tmp.next)

    // Ground track for the last ~three-quarters of an orbit, drawn on the rotating Earth.
    const arr = track.attributes.position.array as Float32Array
    for (let i = 0; i < TRACK; i++) {
      const g = stationGround(t - (i / TRACK) * ORBIT_PERIOD_S * 0.75)
      const [x, y, z] = latLonToVec(g.lat, g.lon, 1.004)
      arr.set([x, y, z], i * 3)
    }
    track.attributes.position.needsUpdate = true

    if (follow) {
      const dist = camera.position.length()
      tmp.desired.copy(tmp.v).normalize().multiplyScalar(dist)
      tmp.desired.y += 0.35
      tmp.desired.setLength(dist)
      camera.position.lerp(tmp.desired, reduced ? 1 : 0.04)
      controls.current?.update()
    }

    if (++frame.current % 8 === 0) {
      const g = stationGround(t)
      onTelemetry({
        lat: g.lat,
        lon: g.lon,
        sunlit: tmp.v.clone().normalize().dot(sun.current) > -0.18,
        overLand: mask.isLand(g.lat, g.lon),
        simTime: t,
      })
    }
  })

  return (
    <>
      <ambientLight intensity={0.25} />
      <SunLight sun={sun} />

      <group ref={earth}>
        <Ocean sun={sun} />
        <LandDots mask={mask} sun={sun} />
        <primitive object={lines.ground} />
        {HOTSPOTS.map((h) => (
          <Hotspot key={h.id} {...h} />
        ))}
      </group>
      <Atmosphere sun={sun} />

      <primitive object={lines.orbit} />

      <group ref={station}>
        <StationModel />
        <mesh>
          <sphereGeometry args={[0.022, 16, 16]} />
          <meshBasicMaterial color="#ffc48a" transparent opacity={0.18} depthWrite={false} />
        </mesh>
        <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="-translate-y-6 font-mono text-[10px] font-medium tracking-[0.24em] whitespace-nowrap text-[#ffc48a]">
            NEXA
          </div>
        </Html>
      </group>

      <OrbitControls
        ref={controls}
        enabled={interactive}
        enablePan={false}
        enableZoom={interactive}
        minDistance={2.2}
        maxDistance={7}
        rotateSpeed={0.55}
        zoomSpeed={0.6}
        enableDamping={!reduced}
        dampingFactor={0.08}
        autoRotate={!follow && !reduced}
        autoRotateSpeed={0.35}
        onStart={() => follow && onFollowChange(false)}
      />
    </>
  )
}

function SunLight({ sun }: { sun: React.RefObject<THREE.Vector3> }) {
  const light = useRef<THREE.DirectionalLight>(null)
  useFrame(() => light.current?.position.copy(sun.current).multiplyScalar(10))
  return <directionalLight ref={light} intensity={2.2} color="#fff4e6" />
}

export default function GlobeScene({ active, ...props }: GlobeProps) {
  const [mask, setMask] = useState<LandMask | null>(null)
  useEffect(() => {
    let alive = true
    loadLandMask().then((m) => alive && setMask(m))
    return () => {
      alive = false
    }
  }, [])

  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [0.8, 1.2, 4.1], fov: 35, near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      style={{ touchAction: props.interactive ? 'none' : 'pan-y' }}
      aria-hidden="true"
    >
      {mask && <World mask={mask} {...props} />}
    </Canvas>
  )
}
