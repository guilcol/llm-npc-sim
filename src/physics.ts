import RAPIER from '@dimforge/rapier3d-compat'

export const STEP = 1 / 120

export async function createPhysics() {
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.timestep = STEP
  return world
}
