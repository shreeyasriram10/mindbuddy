import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { motionOn } from '../lib/motion'
import type { Mood } from '../lib/types'
import { cloudShape, hill, landShape, puffs, random } from './geometry'
import { Nim } from './Nim'
import { WEATHER } from './weather'

const COLORS = ['top', 'low', 'land', 'tree', 'cloud', 'light', 'sun'] as const
const NUMBERS = ['sunY', 'sunGlow', 'clouds', 'rain', 'wind', 'bright'] as const
type Live = Record<(typeof COLORS)[number], THREE.Color> & Record<(typeof NUMBERS)[number], number>

const vert = `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 m = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix*m; }`

/** A glass globe holding a small landscape whose weather is the chosen mood. */
export function World({ mood, detail = 1, nim = true, spin = true, onPick }: { mood: Mood; detail?: number; nim?: boolean; spin?: boolean; onPick?: () => void }) {
  const invalidate = useThree(s => s.invalidate)
  const root = useRef<THREE.Group>(null); const inner = useRef<THREE.Group>(null); const sun = useRef<THREE.Group>(null)
  const sky = useRef<THREE.Group>(null); const buddy = useRef<THREE.Group>(null); const light = useRef<THREE.DirectionalLight>(null)
  const leaves = useRef<THREE.InstancedMesh>(null)
  const drag = useRef({ on: false, x: 0, v: 0, turn: 0 }); const poke = useRef(0); const wind = useRef(0)
  const target = WEATHER[mood]

  const live = useMemo<Live>(() => ({
    ...(Object.fromEntries(COLORS.map(k => [k, new THREE.Color(target[k])])) as Record<(typeof COLORS)[number], THREE.Color>),
    ...(Object.fromEntries(NUMBERS.map(k => [k, target[k]])) as Record<(typeof NUMBERS)[number], number>),
  }), [])
  const goal = useMemo(() => new THREE.Color(), [])

  const kit = useMemo(() => {
    const r = random(7)
    const trees = Array.from({ length: Math.round(26 * detail) }, () => {
      let x = 0, z = 0
      do { const a = r() * Math.PI * 2, d = 0.25 + r() * 0.55; x = Math.cos(a) * d; z = Math.sin(a) * d } while (z > 0.12 && Math.abs(x) < 0.52)
      return { x, z, s: 0.045 + r() * 0.045, h: r() }
    })
    const rainCount = Math.round(420 * detail); const seeds = new Float32Array(rainCount * 2 * 3); const ends = new Float32Array(rainCount * 2)
    for (let i = 0; i < rainCount; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.82, y = r()
      for (const e of [0, 1]) { seeds.set([Math.cos(a) * d, y, Math.sin(a) * d], (i * 2 + e) * 3); ends[i * 2 + e] = e }
    }
    const rain = new THREE.BufferGeometry(); rain.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); rain.setAttribute('end', new THREE.BufferAttribute(ends, 1))
    return {
      land: landShape(), cloud: cloudShape(), trees, rain,
      crown: puffs([[0, 0, 0, 1], [0.35, 0.5, 0.1, 0.72], [-0.4, 0.35, -0.1, 0.66]], 3),
      clouds: [[-0.42, 0.5, -0.32, 0.3], [0.48, 0.56, -0.24, 0.26], [0.02, 0.66, -0.42, 0.34], [-0.58, 0.3, 0.12, 0.17], [0.6, 0.3, 0.14, 0.18]] as const,
      leaf: Array.from({ length: Math.round(46 * detail) }, () => ({ a: r() * 6.28, d: 0.35 + r() * 0.42, y: -0.15 + r() * 0.75, s: 0.6 + r() * 0.9, p: r() * 6.28 })),
    }
  }, [detail])

  const mat = useMemo(() => ({
    sky: new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: live.top }, low: { value: live.low }, sun: { value: live.sun }, glow: { value: 0 }, sunPos: { value: new THREE.Vector3() } }, vertexShader: vert,
      fragmentShader: `uniform vec3 top,low,sun,sunPos; uniform float glow; varying vec3 vP; void main(){ float h = smoothstep(-.35,.8,vP.y); vec3 c = mix(low,top,h); float d = distance(normalize(vP),normalize(sunPos)); c += sun*glow*.42*exp(-d*3.2); gl_FragColor = vec4(c,1.);
#include <colorspace_fragment>
}` }),
    glass: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint: { value: live.low } }, vertexShader: vert,
      fragmentShader: `uniform vec3 tint; varying vec3 vN,vV; void main(){ vec3 n=normalize(vN), v=normalize(vV); float f = pow(1.-max(dot(n,v),0.),2.6);
        float rr=length(n.xy), ang=dot(n.xy/max(rr,.001),normalize(vec2(-.62,.78))); float key=smoothstep(.86,.95,ang)*smoothstep(.80,.815,rr)*smoothstep(.875,.86,rr); float strip=smoothstep(.97,.99,-ang)*smoothstep(.84,.85,rr)*smoothstep(.885,.875,rr)*.5;
        vec3 c = mix(vec3(1.),tint,.25); gl_FragColor = vec4(c, clamp(f*.85+key*.75+strip,0.,.92));
#include <colorspace_fragment>
}` }),
    rain: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, amount: { value: 0 }, lean: { value: 0 } },
      vertexShader: `attribute float end; uniform float time,lean; varying float a; void main(){ vec3 p=position; float y = fract(p.y - time*(.75+fract(p.x*17.)*.35)); p.y = mix(-.36,.74,y) + end*.055; p.x += lean*(p.y)*.3; a = step(length(p),.93)*(.35+end*.5); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float amount; varying float a; void main(){ gl_FragColor = vec4(.86,.93,1.,a*amount); }` }),
    halo: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: { value: live.sun }, glow: { value: 0 } }, vertexShader: `varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 sun; uniform float glow; varying vec2 u; void main(){ float d=length(u); gl_FragColor=vec4(sun, pow(max(1.-d,0.),2.4)*glow*.8); }` }),
    land: new THREE.MeshStandardMaterial({ color: live.land, roughness: 0.95 }),
    tree: new THREE.MeshStandardMaterial({ color: live.tree, roughness: 0.9 }),
    cloud: new THREE.MeshStandardMaterial({ color: live.cloud, roughness: 1, emissive: live.cloud, emissiveIntensity: 0.3 }),
    leaf: new THREE.MeshBasicMaterial({ color: '#FFD0DA', side: THREE.DoubleSide, transparent: true }),
    water: new THREE.MeshStandardMaterial({ color: '#8FC9F2', roughness: 0.18, metalness: 0.1 }),
  }), [])
  for (const [k, c] of [['land', live.land], ['tree', live.tree], ['cloud', live.cloud]] as const) mat[k].color = c

  useEffect(() => () => { Object.values(mat).forEach(m => m.dispose()); kit.land.dispose(); kit.cloud.dispose(); kit.rain.dispose(); kit.crown.dispose() }, [mat, kit])
  useEffect(() => { poke.current = 1; invalidate() }, [mood, invalidate])
  const plant = (m: THREE.InstancedMesh | null) => {
    if (!m) return
    const o = new THREE.Object3D()
    kit.trees.forEach((t, i) => { o.position.set(t.x, hill(t.x, t.z) + t.s * 1.25, t.z); o.scale.set(t.s, t.s * (1.1 + t.h * 0.5), t.s); o.rotation.y = t.h * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true
  }
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ clock, pointer }, delta) => {
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime, moving = motionOn()
    const k = moving ? 1 - Math.exp(-dt * 2.6) : 1
    for (const c of COLORS) live[c].lerp(goal.set(target[c]), k)
    for (const n of NUMBERS) live[n] += (target[n] - live[n]) * k
    wind.current += dt * live.wind; poke.current *= Math.exp(-dt * 4)
    const x = 0.44, y = live.sunY, z = -0.5
    sun.current?.position.set(x, y, z); mat.sky.uniforms.sunPos.value.set(x, y, z)
    mat.sky.uniforms.glow.value = mat.halo.uniforms.glow.value = live.sunGlow
    mat.rain.uniforms.time.value = t; mat.rain.uniforms.amount.value = live.rain; mat.rain.uniforms.lean.value = live.wind * 0.2
    if (light.current) { light.current.color.copy(live.light); light.current.intensity = live.bright * 2.1 }
    sky.current?.children.forEach((c, i) => {
      const base = kit.clouds[i], a = Math.sin(wind.current * 0.22 + i * 2.1) * 0.22
      c.position.set(base[0] + a, base[1] + Math.sin(t * 0.5 + i) * 0.012, base[2])
      const size = Math.max(0.001, base[3] * THREE.MathUtils.clamp(live.clouds * 5 - i * 0.8, 0, 1)); c.scale.setScalar(size)
    })
    if (buddy.current) {
      const shake = live.wind > 1.5 ? Math.sin(t * 9) * 0.006 * live.wind : 0
      buddy.current.position.set(shake, 0.1 + Math.sin(t * 1.1) * 0.03 + poke.current * 0.06, 0.3)
      buddy.current.scale.setScalar(0.43 * (1 + poke.current * 0.1)); buddy.current.rotation.z = shake * 2 + Math.sin(t * 0.8) * 0.03
    }
    if (leaves.current) {
      const show = THREE.MathUtils.clamp((live.wind - 1.2) / 2, 0, 1); leaves.current.visible = show > 0.02
      if (leaves.current.visible) {
        kit.leaf.forEach((l, i) => { const a = l.a + wind.current * 0.55 * l.s; dummy.position.set(Math.cos(a) * l.d, l.y + Math.sin(a * 2 + l.p) * 0.07, Math.sin(a) * l.d); dummy.rotation.set(a * 3, l.p + t * 2, a); dummy.scale.setScalar(0.02 * show); dummy.updateMatrix(); leaves.current!.setMatrixAt(i, dummy.matrix) })
        leaves.current.instanceMatrix.needsUpdate = true
      }
    }
    if (root.current && spin) {
      const d = drag.current
      if (!d.on) { d.turn += d.v; d.v *= 0.94; d.turn *= 0.985 }
      root.current.rotation.y += (d.turn + pointer.x * 0.28 - root.current.rotation.y) * Math.min(1, dt * 6)
      root.current.rotation.x += (-pointer.y * 0.12 + 0.06 - root.current.rotation.x) * Math.min(1, dt * 6)
    }
  })

  return (
    <group ref={root}
      onPointerDown={e => { drag.current.on = true; drag.current.x = e.clientX; poke.current = 1; (e.target as Element | null)?.setPointerCapture?.(e.pointerId) }}
      onPointerMove={e => { const d = drag.current; if (!d.on) return; d.v = (e.clientX - d.x) * 0.006; d.turn += d.v; d.x = e.clientX }}
      onPointerUp={() => { drag.current.on = false; onPick?.() }}>
      <hemisphereLight args={['#ffffff', '#A99BE8', 1.5]} />
      <directionalLight ref={light} position={[1.6, 2.6, 1.8]} intensity={2} />
      <group ref={inner}>
        <mesh material={mat.sky}><sphereGeometry args={[0.965, 64, 48]} /></mesh>
        <mesh geometry={kit.land} material={mat.land} />
        <mesh position={[-0.2, -0.395, 0.42]} rotation-x={-Math.PI / 2} material={mat.water}><circleGeometry args={[0.24, 40]} /></mesh>
        <instancedMesh ref={plant} args={[kit.crown, mat.tree, kit.trees.length]} />
        <group position={[0.42, hill(0.42, 0.26) + 0.035, 0.26]} rotation-y={-0.5}>
          <mesh><boxGeometry args={[0.13, 0.1, 0.11]} /><meshStandardMaterial color="#FFF4E4" /></mesh>
          <mesh position-y={0.085} rotation-y={Math.PI / 4}><coneGeometry args={[0.115, 0.08, 4]} /><meshStandardMaterial color="#E0709A" flatShading /></mesh>
          <mesh position={[0.02, 0, 0.057]}><planeGeometry args={[0.034, 0.042]} /><meshBasicMaterial color="#FFC24B" /></mesh>
        </group>
        <group ref={sun}>
          <mesh><sphereGeometry args={[0.13, 32, 24]} /><meshBasicMaterial color={live.sun} ref={m => { if (m) m.color = live.sun }} /></mesh>
          <mesh material={mat.halo}><planeGeometry args={[0.56, 0.56]} /></mesh>
        </group>
        <group ref={sky}>{kit.clouds.map((c, i) => <mesh key={i} geometry={kit.cloud} material={mat.cloud} position={[c[0], c[1], c[2]]} scale={c[3]} />)}</group>
        <instancedMesh ref={leaves} args={[undefined, mat.leaf, kit.leaf.length]} visible={false}><circleGeometry args={[1, 5]} /></instancedMesh>
        <lineSegments geometry={kit.rain} material={mat.rain} frustumCulled={false} />
        {nim && <group ref={buddy} position={[0, 0.1, 0.3]} scale={0.43}><Nim smile={target.smile} tint={mood === 'sad' ? '#E6ECFA' : '#FFFFFF'} shade={mood === 'sad' ? '#93A8DB' : '#C9BDF8'} /></group>}
      </group>
      <mesh material={mat.glass} renderOrder={5}><sphereGeometry args={[1, 64, 48]} /></mesh>
    </group>
  )
}
