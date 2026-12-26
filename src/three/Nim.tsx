import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mouthShape, puffs } from './geometry'

const INK = '#231A4C'

/** Nim, the MindBuddy mascot: an original cloud character built entirely in code. */
export function Nim({ smile = 0.8, tint = '#FFFFFF', shade = '#CFC4FB', sleepy = false, look = true, ...group }: {
  smile?: number; tint?: string; shade?: string; sleepy?: boolean; look?: boolean
} & React.ComponentProps<'group'>) {
  const face = useRef<THREE.Group>(null); const eyes = useRef<THREE.Group>(null); const body = useRef<THREE.Mesh>(null)
  const shape = useMemo(() => puffs([[0, 0.1, 0, 0.5], [0.47, -0.08, 0, 0.35], [-0.47, -0.08, 0, 0.35], [0, -0.13, 0.13, 0.38], [0.27, -0.16, 0.06, 0.33], [-0.27, -0.16, 0.06, 0.33], [0.24, 0.24, -0.12, 0.34], [-0.76, -0.2, -0.02, 0.18], [0.75, -0.2, -0.02, 0.19]], 7), [])
  const mouth = useMemo(() => mouthShape(Math.round(smile * 20) / 20), [Math.round(smile * 20)])
  const paint = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(tint) }, uShade: { value: new THREE.Color(shade) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    // Soft light from above, a lilac underside and a bright rim give a cotton look without textures.
    fragmentShader: `uniform vec3 uTint; uniform vec3 uShade; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec3 n = normalize(vN); float l = smoothstep(-.75,.75, dot(n, normalize(vec3(.35,.85,.4))));
        l *= mix(.72, 1., smoothstep(-.5,.15,vP.y)); float rim = pow(1.-max(dot(n,normalize(vV)),0.), 3.);
        vec3 c = mix(uShade, uTint, l); c = mix(c, uTint, rim*.45); gl_FragColor = vec4(c,1.);
#include <colorspace_fragment>
}`,
  }), [])
  paint.uniforms.uTint.value.set(tint); paint.uniforms.uShade.value.set(shade)

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime
    const blink = sleepy ? 0.12 : Math.max(0.08, Math.min(1, Math.abs(((t + 1.2) % 4.1) - 0.1) * 11))
    if (eyes.current) eyes.current.scale.y = blink
    if (body.current) body.current.scale.set(1 + Math.sin(t * 1.7) * 0.012, 1 - Math.sin(t * 1.7) * 0.016, 1)
    if (face.current && look) {
      const k = 1 - Math.exp(-dt * 5)
      face.current.position.x += (pointer.x * 0.07 - face.current.position.x) * k
      face.current.position.y += (pointer.y * 0.045 - face.current.position.y) * k
    }
  })
  return (
    <group {...group}>
      <mesh ref={body} geometry={shape} material={paint} />
      <group ref={face}>
        <group ref={eyes} position={[0, 0.07, 0.5]}>
          {[-0.17, 0.17].map(x => (
            <group key={x} position={[x, 0, 0]}>
              <mesh scale={[0.046, 0.066, 0.03]}><sphereGeometry args={[1, 32, 24]} /><meshBasicMaterial color={INK} /></mesh>
              <mesh position={[0.014, 0.024, 0.026]} scale={0.014}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#fff" /></mesh>
            </group>
          ))}
        </group>
        <mesh geometry={mouth} position={[0, smile < 0 ? -0.1 : -0.035, 0.515]}><meshBasicMaterial color={INK} /></mesh>
        {[-0.29, 0.29].map(x => (
          <mesh key={x} position={[x, -0.03, 0.475]} rotation={[0, x * 1.7, 0]} scale={[1.5, 0.9, 1]}><circleGeometry args={[0.042, 40]} /><meshBasicMaterial color="#FF9C8A" transparent opacity={0.65} depthWrite={false} /></mesh>
        ))}
      </group>
    </group>
  )
}
