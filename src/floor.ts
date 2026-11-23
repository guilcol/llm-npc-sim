import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

const WALL_HEIGHT = 10

// Square floor of `size` meters with a 1m grid, plus invisible walls at the edges.
export function addFloor(scene: THREE.Scene, world: RAPIER.World, size: number) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color: 0xb8b8b0 }),
  )
  mesh.rotation.x = -Math.PI / 2
  scene.add(mesh)

  const grid = new THREE.GridHelper(size, size, 0x555555, 0x888888)
  grid.position.y = 0.001
  scene.add(grid)

  const half = size / 2
  world.createCollider(RAPIER.ColliderDesc.cuboid(half, 0.5, half).setTranslation(0, -0.5, 0))

  const walls: [number, number, number, number][] = [
    [half + 0.5, 0, 0.5, half],
    [-half - 0.5, 0, 0.5, half],
    [0, half + 0.5, half, 0.5],
    [0, -half - 0.5, half, 0.5],
  ]
  for (const [x, z, hx, hz] of walls) {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, WALL_HEIGHT / 2, hz).setTranslation(x, WALL_HEIGHT / 2, z),
    )
  }
}
