import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Puff = [x: number, y: number, z: number, r: number]
export function puffs(list: Puff[], detail = 4) {
  return mergeGeometries(list.map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, detail).translate(x, y, z)))
}
export const cloudShape = () => puffs([[0, 0, 0, 0.5], [0.52, -0.08, 0.02, 0.36], [-0.5, -0.1, 0.04, 0.34], [0.22, 0.24, -0.08, 0.36], [-0.24, 0.18, 0.02, 0.32], [0.9, -0.2, 0, 0.2]], 3)

/** Repeatable random numbers, so scenes look the same on every visit. */
export function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Height of the hills inside the globe. The dip near the front is the pond. */
export function hill(x: number, z: number) {
  const pond = Math.exp(-((x + 0.2) ** 2 + (z - 0.42) ** 2) * 16)
  return -0.34 + 0.13 * Math.sin(x * 3.1 + 0.6) * Math.cos(z * 2.6) + 0.07 * Math.sin(z * 5.2 + x * 2) - 0.13 * pond
}
export function landShape(radius = 0.955) {
  const rings = 40, seg = 96, pos: number[] = [], index: number[] = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2, k = i / rings
    let r = k * radius
    for (let n = 0; n < 4; n++) { const y = hill(Math.cos(a) * r, Math.sin(a) * r); r = k * Math.sqrt(radius * radius - y * y) }
    pos.push(Math.cos(a) * r, hill(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r)
  }
  const top = pos.length / 3
  // The underside follows the globe from the shoreline to the bottom.
  const under = 16
  for (let i = 0; i <= under; i++) for (let j = 0; j <= seg; j++) {
    const e = (rings * (seg + 1) + j) * 3, y0 = pos[e + 1], a = (j / seg) * Math.PI * 2
    const phi = THREE.MathUtils.lerp(Math.asin(y0 / radius), -Math.PI / 2, i / under)
    pos.push(Math.cos(a) * Math.cos(phi) * radius, Math.sin(phi) * radius, Math.sin(a) * Math.cos(phi) * radius)
  }
  const quads = (start: number, rows: number) => { for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = start + i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, a + 1, b + 1, b) } }
  quads(0, rings); quads(top, under)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals()
  return g
}
/** A curved mouth. 1 is a wide smile, -1 a frown. */
export function mouthShape(smile: number) {
  const w = 0.085, d = smile * 0.075
  const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-w, 0, 0), new THREE.Vector3(0, -d * 2, 0.015), new THREE.Vector3(w, 0, 0)), 32, 0.014, 12)
  return mergeGeometries([tube, ...[-w, w].map(x => new THREE.SphereGeometry(0.014, 14, 10).translate(x, 0, 0))])
}
