import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { random } from './geometry'
import { Nim } from './Nim'

export type SceneId = 'lake' | 'rain' | 'aurora' | 'meadow'
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }`

type Palette = { top: string; mid: string; low: string; sun: string; sunPos: [number, number, number]; sunSize: number; glow: number; ridge: [string, string, string]; water?: string; stars: number; fog: string }
const LOOK: Record<SceneId, Palette> = {
  lake:   { top: '#5C6FD6', mid: '#C9A7E8', low: '#FFD2A6', sun: '#FFF0C4', sunPos: [0.1, 0.115, -1], sunSize: 0.0016, glow: 0.75, ridge: ['#B79AD6', '#8879C6', '#5A54A6'], water: '#6E76CF', stars: 0, fog: '#EBC4CE' },
  rain:   { top: '#141B3F', mid: '#2C3B74', low: '#5E77B4', sun: '#DCE6FF', sunPos: [-0.36, 0.42, -1], sunSize: 0.0014, glow: 0.14, ridge: ['#3C4F8C', '#2A3A70', '#1A2650'], water: '#22305F', stars: 0, fog: '#46609E' },
  aurora: { top: '#070A24', mid: '#142250', low: '#2C4A7C', sun: '#FFFFFF', sunPos: [0.6, 0.7, -1], sunSize: 0, glow: 0, ridge: ['#33507F', '#C4D6F2', '#EAF1FF'], water: '#16264E', stars: 1, fog: '#2C4A7C' },
  meadow: { top: '#1D1F55', mid: '#6A4A98', low: '#F09A7E', sun: '#FFE1A8', sunPos: [0.3, 0.02, -1], sunSize: 0.0006, glow: 0.5, ridge: ['#7F5A9A', '#4C3F7C', '#2A2B5C'], stars: 0.55, fog: '#B06F92' },
}

function Sky({ look }: { look: Palette }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { time: { value: 0 }, top: { value: new THREE.Color(look.top) }, mid: { value: new THREE.Color(look.mid) }, low: { value: new THREE.Color(look.low) }, sun: { value: new THREE.Color(look.sun) }, dir: { value: new THREE.Vector3(...look.sunPos).normalize() }, size: { value: look.sunSize }, glow: { value: look.glow }, stars: { value: look.stars } },
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `${NOISE} uniform vec3 top,mid,low,sun,dir; uniform float size,glow,stars,time; varying vec3 d; void main(){ vec3 n=normalize(d); float h=n.y;
      vec3 c=mix(low,mid,smoothstep(0.,.2,h)); c=mix(c,top,smoothstep(.12,.62,h)); float s=1.-dot(n,dir); c=mix(c,sun,glow*exp(-s*22.)); if(size>0.) c=mix(c,sun,smoothstep(size*1.25,size*.9,s));
      vec2 q=vec2(atan(n.x,-n.z),h)*vec2(1.,1.35); float cl=fbm(q*vec2(3.2,11.)+vec2(time*.012,0.)); c=mix(c,mix(low,sun,.45),smoothstep(.52,.86,cl)*.36*smoothstep(.02,.16,h)*(1.-smoothstep(.35,.75,h))*(1.-stars));
      if(stars>0.){ vec2 g=q*70.; vec2 id=floor(g); float r=h2(id); vec2 o=vec2(h2(id+3.),h2(id+9.))*.6+.2; float tw=.65+.35*sin(time*(.4+r)+r*40.); c+=step(.86,r)*smoothstep(.13*r,.0,length(fract(g)-o))*tw*stars*smoothstep(.05,.35,h); }
      gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }), [look])
  useEffect(() => () => m.dispose(), [m])
  useFrame(({ clock }) => { m.uniforms.time.value = clock.elapsedTime })
  return <mesh material={m} renderOrder={-10}><sphereGeometry args={[60, 48, 32]} /></mesh>
}

function Ridges({ look, snow }: { look: Palette; snow?: boolean }) {
  const layers = useMemo(() => [0, 1, 2].map(n => {
    const r = random(20 + n * 7), phase = [r() * 9, r() * 9, r() * 9], pts: number[] = [], idx: number[] = [], shade: number[] = []
    const width = 74 - n * 12, height = [5.6, 3.5, 1.7][n], N = 220
    for (let i = 0; i <= N; i++) {
      const x = (i / N - 0.5) * width, u = x * (0.13 + n * 0.05)
      const peak = Math.abs(Math.sin(u + phase[0])) * 0.55 + Math.abs(Math.sin(u * 2.3 + phase[1])) * 0.25 + Math.sin(u * 6.1 + phase[2]) * 0.05 + 0.24
      const valley = 0.35 + 0.65 * Math.min(1, Math.abs(x + n * 1.5) / (13 - n * 2))
      pts.push(x, -0.4, 0, x, peak * height * valley, 0); shade.push(0, 1); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('up', new THREE.Float32BufferAttribute(shade, 1)); g.setIndex(idx)
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(look.ridge[n]) }, fog: { value: new THREE.Color(look.fog) }, snow: { value: snow && n > 0 ? 1 : 0 } },
      vertexShader: `varying float y; varying vec2 p; void main(){ y=position.y; p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${NOISE} uniform vec3 c,fog; uniform float snow; varying float y; varying vec2 p; void main(){ vec3 k=mix(c,c*.8,fbm(p*vec2(.7,1.1))*.55); k=mix(fog,k,mix(smoothstep(-.4,2.6,y),smoothstep(-.5,.5,y),snow)); gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}` })
    return { g, m, z: -34 + n * 8 }
  }), [look, snow])
  useEffect(() => () => layers.forEach(l => { l.g.dispose(); l.m.dispose() }), [layers])
  return <>{layers.map((l, i) => <mesh key={i} geometry={l.g} material={l.m} position={[0, 0, l.z]} />)}</>
}

function Water({ look, drops }: { look: Palette; drops?: boolean }) {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, low: { value: new THREE.Color(look.low) }, mid: { value: new THREE.Color(look.mid) }, deep: { value: new THREE.Color(look.water) }, ridge: { value: new THREE.Color(look.ridge[2]) }, sun: { value: new THREE.Color(look.sun) }, dir: { value: new THREE.Vector3(...look.sunPos).normalize() }, glow: { value: look.glow }, drops: { value: drops ? 1 : 0 } },
    vertexShader: `varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `${NOISE} uniform float time,glow,drops; uniform vec3 low,mid,deep,ridge,sun,dir; varying vec3 w;
      float ring(vec2 p){ float s=0.; for(int k=0;k<3;k++){ vec2 q=p*(.75+float(k)*.32)+float(k)*17.; vec2 i=floor(q); float r=h2(i+float(k)*5.); float t=fract(time*(.35+r*.25)+r*7.); float cyc=floor(time*(.35+r*.25)+r*7.); vec2 o=vec2(h2(i+cyc),h2(i+cyc+4.))*.5+.25; float d=length(fract(q)-o); s+=smoothstep(.028,.0,abs(d-t*.24))*(1.-t); } return s; }
      void main(){ vec3 v=normalize(w-cameraPosition); float dist=length(w.xz-cameraPosition.xz);
        vec2 p=w.xz*vec2(.55,1.5); float a=fbm(p+vec2(time*.09,time*.05)), b=fbm(p*2.3-vec2(time*.12,-time*.03)); vec2 n=(vec2(a,b)-.47)*mix(.5,.16,smoothstep(2.,24.,dist));
        vec3 r=normalize(vec3(v.x+n.x*.3,-v.y+abs(n.y)*.12,v.z)); float f=pow(1.-max(-v.y,0.),3.2);
        vec3 refl=mix(low,mid,smoothstep(.02,.32,r.y)); refl=mix(ridge,refl,smoothstep(.03,.1,r.y+n.y*.08)); vec3 c=mix(deep,refl,clamp(f*1.05,.12,.92));
        float s=max(dot(normalize(vec3(v.x+n.x*.55,-v.y+n.y*.5,v.z)),dir),0.); c+=sun*(pow(s,420.)*1.1+pow(s,38.)*.32)*glow*1.4; c+=vec3(.6,.72,1.)*ring(w.xz)*drops*.38*smoothstep(15.,3.,dist);
        c=mix(c,low,smoothstep(12.,27.,dist)*.42); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }), [look, drops])
  useEffect(() => () => m.dispose(), [m])
  useFrame(({ clock }) => { m.uniforms.time.value = clock.elapsedTime })
  return <mesh material={m} rotation-x={-Math.PI / 2} position={[0, 0, -10]}><planeGeometry args={[90, 46]} /></mesh>
}

function Rainfall() {
  const { g, m } = useMemo(() => {
    const r = random(3), N = 900, p = new Float32Array(N * 6), e = new Float32Array(N * 2)
    for (let i = 0; i < N; i++) { const x = (r() - 0.5) * 16, y = r(), z = 3 - r() * 14; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1))
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 } },
      vertexShader: `attribute float e; uniform float time; varying float a; void main(){ vec3 p=position; float y=fract(p.y-time*(.62+fract(p.x*7.)*.3)); p.y=y*8.+e*.42; p.x+=p.y*.05; a=e*.42; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying float a; void main(){ gl_FragColor=vec4(.8,.88,1.,a); }` })
    return { g, m }
  }, [])
  useEffect(() => () => { g.dispose(); m.dispose() }, [g, m])
  useFrame(({ clock }) => { m.uniforms.time.value = clock.elapsedTime })
  return <lineSegments geometry={g} material={m} frustumCulled={false} />
}

function Aurora() {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec2 u; void main(){ u=uv; vec3 p=position; p.z+=sin(p.x*.16+time*.08)*4.+sin(p.x*.37-time*.05)*1.6; p.y+=sin(p.x*.12+time*.06)*1.6; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `${NOISE} uniform float time; varying vec2 u; void main(){ float rays=fbm(vec2(u.x*26.+sin(u.x*9.+time*.1),time*.07)); float fine=ns(vec2(u.x*150.,time*.18)); float body=fbm(vec2(u.x*5.-time*.02,time*.04));
      float v=smoothstep(0.,.1,u.y)*pow(1.-u.y,1.7); float a=v*(rays*.95+fine*.18)*smoothstep(.22,.62,body)*smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x);
      vec3 c=mix(vec3(.30,1.,.72),vec3(.55,.42,1.),smoothstep(.1,.72,u.y)); c=mix(c,vec3(1.,.5,.75),smoothstep(.55,1.,u.y)*.5); gl_FragColor=vec4(c*a*1.55,a); }` }), [])
  useEffect(() => () => m.dispose(), [m])
  useFrame(({ clock }) => { m.uniforms.time.value = clock.elapsedTime })
  return <><mesh material={m} position={[-3, 13.5, -42]}><planeGeometry args={[78, 19, 160, 1]} /></mesh><mesh material={m} position={[9, 17, -48]} rotation-y={-0.35}><planeGeometry args={[70, 17, 120, 1]} /></mesh></>
}

function Meadow() {
  const { grass, gm, flies, fm, ground } = useMemo(() => {
    const r = random(11), N = 9000
    const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.018, 0, 0, 0.018, 0, 0, -0.012, 0.5, 0, 0.012, 0.5, 0, 0, 1, 0], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
    const grass = new THREE.InstancedBufferGeometry(); grass.index = blade.index; grass.setAttribute('position', blade.getAttribute('position')); grass.instanceCount = N
    const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const d = Math.pow(r(), 1.5) * 19; o.set([(r() - 0.5) * (6 + d * 1.7), 2.7 - d, 0.35 + r() * 0.55, r()], i * 4) }
    grass.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4))
    const gm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
      vertexShader: `attribute vec4 o; uniform float time; varying float h; varying float r; varying float z; ${NOISE} void main(){ h=position.y; r=o.w; z=o.y; float a=o.w*6.28; vec3 p=vec3(position.x*cos(a),position.y*o.z,position.x*sin(a)); float w=ns(vec2(o.x*.5-time*.55,o.y*.5))-.35; p.x+=(w*.42+(o.w-.5)*.25)*h*h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(o.x,0.,o.y),1.); }`,
      fragmentShader: `varying float h,r,z; void main(){ vec3 c=mix(vec3(.004,.006,.028),vec3(.045,.085,.15),h*.8+r*.2); c=mix(c,vec3(.62,.20,.24),h*h*h*.34); c=mix(c,vec3(.17,.075,.19),smoothstep(-2.,-15.,z)*.75); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })
    const F = 90, p = new Float32Array(F * 3), s = new Float32Array(F); for (let i = 0; i < F; i++) { p.set([(r() - 0.5) * 11, 0.35 + r() * 1.9, 1.4 - r() * 9], i * 3); s[i] = r() }
    const flies = new THREE.BufferGeometry(); flies.setAttribute('position', new THREE.BufferAttribute(p, 3)); flies.setAttribute('s', new THREE.BufferAttribute(s, 1))
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, dpr: { value: 1 } },
      vertexShader: `attribute float s; uniform float time,dpr; varying float a; void main(){ vec3 p=position; float t=time*(.25+s*.25)+s*50.; p+=vec3(sin(t),sin(t*1.7)*.4,cos(t*.8))*.5; a=.25+.75*pow(.5+.5*sin(time*(.7+s*.5)+s*90.),2.); vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=(70.+s*60.)*dpr/-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,.85,.42,(pow(max(1.-d,0.),3.)*.75+smoothstep(.17,.08,d))*a); }` })
    return { grass, gm, flies, fm, ground: new THREE.MeshBasicMaterial({ color: '#15183A' }) }
  }, [])
  useEffect(() => () => { grass.dispose(); gm.dispose(); flies.dispose(); fm.dispose(); ground.dispose() }, [grass, gm, flies, fm, ground])
  useFrame(({ clock, gl }) => { gm.uniforms.time.value = fm.uniforms.time.value = clock.elapsedTime; fm.uniforms.dpr.value = gl.getPixelRatio() })
  return <><mesh material={ground} rotation-x={-Math.PI / 2} position={[0, -0.02, -12]}><planeGeometry args={[90, 44]} /></mesh><mesh geometry={grass} material={gm} frustumCulled={false} /><points geometry={flies} material={fm} frustumCulled={false} /></>
}

/** A full-screen place to sit. The camera drifts slightly and follows the pointer a little. */
export function Place({ id }: { id: SceneId }) {
  const look = LOOK[id]; const camera = useThree(s => s.camera); const nim = useRef<THREE.Group>(null)
  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime, k = Math.min(1, dt * 1.2)
    camera.position.x += (Math.sin(t * 0.05) * 0.25 + pointer.x * 0.3 - camera.position.x) * k
    camera.position.y += (1.25 + Math.sin(t * 0.09) * 0.05 + pointer.y * 0.1 - camera.position.y) * k
    camera.position.z = 5; camera.lookAt(0, id === 'aurora' ? 2.7 : 1.75, -8)
    if (nim.current) nim.current.position.y = (id === 'meadow' ? 0.95 : 0.62) + Math.sin(t * 0.7) * 0.05
  })
  return (
    <>
      <Sky key={id} look={look} /><Ridges look={look} snow={id === 'aurora'} />
      {look.water && <Water look={look} drops={id === 'rain'} />}
      {id === 'rain' && <Rainfall />}{id === 'aurora' && <Aurora />}{id === 'meadow' && <Meadow />}
      <group ref={nim} position={[1.75, 0.62, 0.4]} scale={0.42} rotation-y={-0.42}>
        <Nim sleepy look={false} smile={0.5} tint={id === 'lake' ? '#FFF6F0' : id === 'meadow' ? '#F6DCE6' : '#C9D4F4'} shade={id === 'lake' ? '#C3A3DE' : id === 'meadow' ? '#6F569B' : '#4B5E9C'} />
      </group>
    </>
  )
}

/** Nim breathes with you: `level` runs from 0 (empty) to 1 (full). */
export function BreathingNim({ level }: { level: React.RefObject<number> }) {
  const g = useRef<THREE.Group>(null); const mist = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const v = level.current; g.current?.scale.setScalar(0.72 + v * 0.62); if (g.current) g.current.position.y = v * 0.1 + Math.sin(clock.elapsedTime * 0.8) * 0.02
    mist.current?.children.forEach((c, i) => { const s = 1.02 + v * (0.62 + i * 0.3) + i * 0.1; c.scale.setScalar(s); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (0.34 - i * 0.09) * (0.35 + v * 0.65) })
  })
  return (
    <>
      <group ref={mist} position-z={-0.8}>{[0, 1, 2].map(i => <mesh key={i} position-z={-i * 0.05}><circleGeometry args={[1, 72]} /><meshBasicMaterial color="#fff" transparent depthWrite={false} /></mesh>)}</group>
      <group ref={g}><Nim smile={0.55} /></group>
    </>
  )
}
