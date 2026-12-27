import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import type { Input } from './input'

const RADIUS = 0.3
const HALF_HEIGHT = 0.6 // capsule is 2 * (HALF_HEIGHT + RADIUS) = 1.8m tall
const EYE_OFFSET = 0.8 // eyes 1.7m above the floor
const WALK_SPEED = 4
const SPRINT_SPEED = 7
const JUMP_SPEED = 5
const GRAVITY = 9.81

// First-person player: kinematic capsule driven by Rapier's character controller.
export class Player {
  readonly body: RAPIER.RigidBody
  private collider: RAPIER.Collider
  private controller: RAPIER.KinematicCharacterController
  private controls: PointerLockControls
  private velocityY = 0
  private grounded = false
  private prev = new THREE.Vector3()
  private curr = new THREE.Vector3()

  constructor(
    world: RAPIER.World,
    private camera: THREE.Camera,
    private input: Input,
    canvas: HTMLElement,
    spawn: THREE.Vector3,
  ) {
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z),
    )
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF_HEIGHT, RADIUS), this.body)

    this.controller = world.createCharacterController(0.01)
    this.controller.enableSnapToGround(0.3)
    this.controller.enableAutostep(0.3, 0.2, true)
    this.controller.setMaxSlopeClimbAngle((45 * Math.PI) / 180)

    this.controls = new PointerLockControls(camera, canvas)
    canvas.addEventListener('click', () => this.controls.lock())

    this.prev.copy(spawn)
    this.curr.copy(spawn)
  }

  // Fixed-step update. Call before world.step().
  step(dt: number) {
    const forward = new THREE.Vector3()
    this.camera.getWorldDirection(forward)
    forward.y = 0
    forward.normalize()
    const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP)

    const move = new THREE.Vector3()
    if (this.input.down('KeyW')) move.add(forward)
    if (this.input.down('KeyS')) move.sub(forward)
    if (this.input.down('KeyD')) move.add(right)
    if (this.input.down('KeyA')) move.sub(right)
    const speed = this.input.down('ShiftLeft') ? SPRINT_SPEED : WALK_SPEED
    if (move.lengthSq() > 0) move.normalize().multiplyScalar(speed * dt)

    const jump = this.input.consume('Space')
    if (jump && this.grounded) this.velocityY = JUMP_SPEED
    this.velocityY -= GRAVITY * dt
    move.y = this.velocityY * dt

    this.controller.computeColliderMovement(this.collider, move)
    const m = this.controller.computedMovement()
    this.grounded = this.controller.computedGrounded()
    if (this.grounded && this.velocityY < 0) this.velocityY = 0

    const p = this.body.translation()
    const next = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }
    this.body.setNextKinematicTranslation(next)
    this.prev.copy(this.curr)
    this.curr.set(next.x, next.y, next.z)
  }

  // Place the camera between the last two steps; alpha in [0, 1].
  updateCamera(alpha: number) {
    this.camera.position.lerpVectors(this.prev, this.curr, alpha)
    this.camera.position.y += EYE_OFFSET
  }
}
