import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

const REACH = 2.5 // m
const PUSH = 10 // N·s, recoverable from any side
const SHOVE = 40 // N·s, with Shift. Enough to knock it over

// Click while the mouse is locked: push whatever dynamic body is in front of the camera.
export function enablePush(world: RAPIER.World, camera: THREE.Camera, canvas: HTMLElement, self: RAPIER.RigidBody) {
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || document.pointerLockElement !== canvas) return

    const origin = camera.getWorldPosition(new THREE.Vector3())
    const dir = camera.getWorldDirection(new THREE.Vector3())
    const hit = world.castRay(new RAPIER.Ray(origin, dir), REACH, true, undefined, undefined, undefined, self)
    const body = hit?.collider.parent()
    if (!hit || !body?.isDynamic()) return

    const point = origin.clone().addScaledVector(dir, hit.timeOfImpact)
    const impulse = dir.setY(0).normalize().multiplyScalar(e.shiftKey ? SHOVE : PUSH)
    body.applyImpulseAtPoint(impulse, point, true)
  })
}
