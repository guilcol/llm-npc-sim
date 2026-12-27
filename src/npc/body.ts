import * as THREE from 'three'

type Vec3 = [number, number, number]

export type Part = {
  name: string
  parent: string | null
  joint: Vec3 // pivot position, relative to the parent's pivot
  size: Vec3 // box width, height, depth
  offset: Vec3 // box center, relative to its own pivot
  color: keyof typeof COLORS
}

const COLORS = {
  skin: 0xd9a77e,
  shirt: 0x4f7cac,
  pants: 0x4a4a52,
  shoes: 0x2b2420,
}

// Standing pose, facing +z, feet at y = 0, about 1.8m tall.
export const PARTS: Part[] = [
  { name: 'belly', parent: null, joint: [0, 0.95, 0], size: [0.35, 0.29, 0.2], offset: [0, 0.075, 0], color: 'shirt' },
  { name: 'chest', parent: 'belly', joint: [0, 0.22, 0], size: [0.4, 0.3, 0.22], offset: [0, 0.15, 0], color: 'shirt' },
  { name: 'neck', parent: 'chest', joint: [0, 0.3, 0], size: [0.1, 0.1, 0.1], offset: [0, 0.05, 0], color: 'skin' },
  { name: 'head', parent: 'neck', joint: [0, 0.08, 0], size: [0.19, 0.25, 0.22], offset: [0, 0.125, 0], color: 'skin' },

  ...side('L', 1),
  ...side('R', -1),
]

// Arm and leg parts for one side. sign = 1 for left (+x), -1 for right.
function side(s: string, sign: number): Part[] {
  return [
    { name: `upperArm${s}`, parent: 'chest', joint: [0.245 * sign, 0.27, 0], size: [0.09, 0.3, 0.09], offset: [0, -0.15, 0], color: 'shirt' },
    { name: `forearm${s}`, parent: `upperArm${s}`, joint: [0, -0.3, 0], size: [0.08, 0.27, 0.08], offset: [0, -0.135, 0], color: 'skin' },
    { name: `hand${s}`, parent: `forearm${s}`, joint: [0, -0.27, 0], size: [0.08, 0.17, 0.04], offset: [0, -0.085, 0], color: 'skin' },
    { name: `thigh${s}`, parent: 'belly', joint: [0.1 * sign, 0, 0], size: [0.14, 0.45, 0.15], offset: [0, -0.225, 0], color: 'pants' },
    { name: `shin${s}`, parent: `thigh${s}`, joint: [0, -0.45, 0], size: [0.11, 0.43, 0.12], offset: [0, -0.215, 0], color: 'pants' },
    { name: `foot${s}`, parent: `shin${s}`, joint: [0, -0.43, 0], size: [0.1, 0.07, 0.25], offset: [0, -0.035, 0.06], color: 'shoes' },
  ]
}

const materials = Object.fromEntries(
  Object.entries(COLORS).map(([k, color]) => [k, new THREE.MeshStandardMaterial({ color })]),
)

export type PartLayout = { part: Part; pivot: THREE.Vector3; center: THREE.Vector3 }

// World-space pivot and box center of every part in the standing pose.
export function restLayout(): PartLayout[] {
  const pivots: Record<string, THREE.Vector3> = {}
  return PARTS.map((part) => {
    const pivot = new THREE.Vector3(...part.joint)
    if (part.parent) pivot.add(pivots[part.parent])
    pivots[part.name] = pivot
    const center = pivot.clone().add(new THREE.Vector3(...part.offset))
    return { part, pivot, center }
  })
}

export function createPartMesh(part: Part) {
  return new THREE.Mesh(new THREE.BoxGeometry(...part.size), materials[part.color])
}
