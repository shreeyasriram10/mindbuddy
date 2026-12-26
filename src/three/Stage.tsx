import { Canvas, type CanvasProps } from '@react-three/fiber'
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useMotionOn } from '../lib/motion'

let webgl: boolean | null = null
function hasWebGL() {
  if (webgl === null) try { const c = document.createElement('canvas').getContext('webgl2'); webgl = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext() } catch { webgl = false }
  return webgl
}
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? this.props.fallback : this.props.children }
}

/**
 * Shared canvas wrapper. It stops drawing when off screen, when the tab is hidden, or when motion is
 * turned off, and shows a flat fallback when the device has no WebGL.
 */
export function Stage({ children, className, fallback = null, ...props }: { children: ReactNode; className?: string; fallback?: ReactNode } & Omit<CanvasProps, 'children' | 'fallback'>) {
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(true)
  const motion = useMotionOn()
  useEffect(() => {
    let inView = true
    const update = () => setSeen(inView && !document.hidden)
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; update() }, { rootMargin: '80px' })
    io.observe(box.current!); document.addEventListener('visibilitychange', update)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [])
  return (
    <div ref={box} className={className} aria-hidden="true">
      {hasWebGL() ? (
        <Guard fallback={fallback}>
          <Canvas flat dpr={[1, 1.75]} frameloop={motion && seen ? 'always' : 'demand'} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} {...props}>
            <Suspense fallback={null}>{children}</Suspense>
          </Canvas>
        </Guard>
      ) : fallback}
    </div>
  )
}
