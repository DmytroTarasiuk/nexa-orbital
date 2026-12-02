import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { MultiPolygon, Polygon, Position } from 'geojson'

const DEG = Math.PI / 180

/** Unit vector for a lat/lon in the globe's local (Y-up) frame. */
export function latLonToVec(lat: number, lon: number, r = 1): [number, number, number] {
  const la = lat * DEG
  const lo = lon * DEG
  return [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)]
}

export interface LandMask {
  isLand(lat: number, lon: number): boolean
}

/**
 * Rasterises Natural Earth 110m land polygons to an equirectangular bitmap
 * once, so "is this point on land?" becomes a constant-time pixel lookup.
 */
export async function loadLandMask(width = 1024): Promise<LandMask> {
  const topo = (await import('world-atlas/land-110m.json')).default as unknown as Topology<{
    land: GeometryCollection
  }>
  const land = feature(topo, topo.objects.land)
  const height = width / 2
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const sx = width / 360
  const sy = height / 180

  const ring = (coords: Position[]) => {
    coords.forEach(([lon, lat], i) => {
      const x = (lon + 180) * sx
      const y = (90 - lat) * sy
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
    ctx.closePath()
  }

  ctx.fillStyle = '#fff'
  ctx.beginPath()
  for (const f of land.features) {
    const g = f.geometry as Polygon | MultiPolygon
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
    for (const poly of polys) poly.forEach(ring)
  }
  ctx.fill('evenodd')

  const data = ctx.getImageData(0, 0, width, height).data
  return {
    isLand(lat, lon) {
      const x = Math.min(width - 1, Math.max(0, Math.floor((lon + 180) * sx)))
      const y = Math.min(height - 1, Math.max(0, Math.floor((90 - lat) * sy)))
      return data[(y * width + x) * 4 + 3] > 127
    },
  }
}

/** Evenly distributed points on a sphere (Fibonacci lattice) as lat/lon pairs. */
export function* fibonacciLatLon(n: number) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2
    const theta = golden * i
    const lat = Math.asin(y) / DEG
    let lon = ((theta / DEG) % 360) - 180
    if (lon < -180) lon += 360
    yield { lat, lon }
  }
}

/* ---------- Orbit model ---------- */

export const ORBIT_PERIOD_S = 92.68 * 60
const SIDEREAL_DAY_S = 86_164.1
const INCLINATION = 51.64 * DEG
const RAAN = 40 * DEG

/** Earth rotation angle at a given unix time (radians, simplified GMST). */
export function earthAngle(t: number) {
  return ((t / SIDEREAL_DAY_S) * 2 * Math.PI) % (2 * Math.PI)
}

/** Station position in the inertial frame (unit sphere, Y-up) at unix time t seconds. */
export function stationInertial(t: number): [number, number, number] {
  const u = ((t % ORBIT_PERIOD_S) / ORBIT_PERIOD_S) * 2 * Math.PI
  const x = Math.cos(RAAN) * Math.cos(u) - Math.sin(RAAN) * Math.sin(u) * Math.cos(INCLINATION)
  const y = Math.sin(RAAN) * Math.cos(u) + Math.cos(RAAN) * Math.sin(u) * Math.cos(INCLINATION)
  const z = Math.sin(u) * Math.sin(INCLINATION)
  // ECI (z-up) → three.js (y-up)
  return [x, z, -y]
}

/** Sub-satellite latitude/longitude for the station at unix time t. */
export function stationGround(t: number) {
  const [x, y, z] = stationInertial(t)
  const lat = Math.asin(y) / DEG
  let lon = Math.atan2(-z, x) / DEG - earthAngle(t) / DEG
  lon = ((((lon + 180) % 360) + 360) % 360) - 180
  return { lat, lon }
}

/** Direction to the Sun in the Earth-fixed frame (approximate, good to a degree or so). */
export function sunEarthFixed(t: number): [number, number, number] {
  const date = new Date(t * 1000)
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = (date.getTime() - start) / 86_400_000
  const decl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81))
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  const subsolarLon = -(utcHours - 12) * 15
  return latLonToVec(decl, subsolarLon)
}
