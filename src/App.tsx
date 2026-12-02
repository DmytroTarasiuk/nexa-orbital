import { LazyMotion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Landing } from './pages/Landing'

const loadFeatures = () => import('./lib/motion-features').then((r) => r.default)
// The booking flow (forms, validation) is only downloaded when someone starts reserving.
const Reserve = lazy(() => import('./pages/reserve/ReservePage'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadFeatures} strict>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<div className="h-svh" />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/reserve" element={<Reserve />} />
              <Route path="*" element={<Landing />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </LazyMotion>
    </MotionConfig>
  )
}
