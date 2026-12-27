import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { restLayout, type Part } from './body'

const DENSITY = 750 // kg/m³, about 76 kg in total
const FOOT_FRICTION = 1.5
// Joint motor stiffness in N·m/rad, by joint (the child part's name minus L/R).
// Load-bearing joints are stiff, light limbs are soft. Damping is a fixed fraction.
const STIFFNESS: Record<string, number> = {
  chest: 2000,
  neck: 300,
  head: 150,
  upperArm: 150,
  forearm: 80,
  hand: 15,
  thigh: 3000,
  shin: 3000,
  foot: 1200,
}
const DAMPING_RATIO = 0.02
// A chain of stiff joints needs more solver passes to stay stable.
const SOLVER_ITERATIONS = 12

// NPC parts are in group 1 and ignore each other, but still hit everything else.
const GROUPS = (0x0002 << 16) | 0xfffd

// One-axis joints, bending around the body's x axis.
const HINGES = new Set(['forearmL', 'forearmR', 'shinL', 'shinR'])

const { AngX, AngY, AngZ } = RAPIER.JointAxis

export type RagdollPart = { part: Part; body: RAPIER.RigidBody; mass: number; pivot: THREE.Vector3 } // pivot in body space

// Physical NPC body: one dynamic box per part, joined at the pivots.
// Joint motors hold each joint at a target angle relative to its parent (0 = standing pose).
export class Ragdoll {
  readonly parts: RagdollPart[] = []
  private byName: Record<string, RagdollPart> = {}
  private joints: Record<string, RAPIER.ImpulseJoint> = {} // keyed by child part

  constructor(world: RAPIER.World, position: THREE.Vector3) {
    const layout = restLayout()

    for (const { part, pivot, center } of layout) {
      const c = center.clone().add(position)
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(c.x, c.y, c.z)
          .setAdditionalSolverIterations(SOLVER_ITERATIONS),
      )
      const [w, h, d] = part.size
      const collider = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setDensity(DENSITY)
        .setCollisionGroups(GROUPS)
      if (part.name.startsWith('foot')) collider.setFriction(FOOT_FRICTION)
      world.createCollider(collider, body)

      const p = { part, body, mass: DENSITY * w * h * d, pivot: pivot.clone().sub(center) }
      this.parts.push(p)
      this.byName[part.name] = p
    }

    const centers = Object.fromEntries(layout.map((l) => [l.part.name, l.center]))
    for (const { part, pivot, center } of layout) {
      if (!part.parent) continue
      const a1 = pivot.clone().sub(centers[part.parent])
      const a2 = pivot.clone().sub(center)
      const data = HINGES.has(part.name)
        ? RAPIER.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 })
        : RAPIER.JointData.spherical(a1, a2)
      const joint = world.createImpulseJoint(data, this.byName[part.parent].body, this.byName[part.name].body, true)
      // Rapier 0.21 returns spherical joints as generic ones, which lack the motor methods.
      if (!HINGES.has(part.name)) Object.setPrototypeOf(joint, RAPIER.SphericalImpulseJoint.prototype)
      this.joints[part.name] = joint
      this.setTarget(part.name, 0, 0, 0)
    }
  }

  // Target angles (radians) of a part relative to its parent. Hinges use only x.
  setTarget(name: string, x: number, y = 0, z = 0) {
    const joint = this.joints[name]
    const k = STIFFNESS[name.replace(/[LR]$/, '')]
    const d = k * DAMPING_RATIO
    if (HINGES.has(name)) {
      const h = joint as RAPIER.RevoluteImpulseJoint
      h.configureMotorModel(RAPIER.MotorModel.ForceBased)
      h.configureMotorPosition(x, k, d)
      return
    }
    const s = joint as RAPIER.SphericalImpulseJoint
    for (const [axis, target] of [[AngX, x], [AngY, y], [AngZ, z]] as const) {
      s.configureMotorModel(axis, RAPIER.MotorModel.ForceBased)
      s.configureMotorPosition(axis, target, k, d)
    }
  }

  body(name: string) {
    return this.byName[name].body
  }

  // World position of a part's joint pivot.
  pivot(name: string) {
    const { body, pivot } = this.byName[name]
    const q = body.rotation()
    const t = body.translation()
    return pivot.clone().applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)).add(t)
  }

  // Center of mass and its velocity.
  com() {
    const pos = new THREE.Vector3()
    const vel = new THREE.Vector3()
    let mass = 0
    for (const { body, mass: m } of this.parts) {
      const t = body.translation()
      const v = body.linvel()
      pos.x += t.x * m; pos.y += t.y * m; pos.z += t.z * m
      vel.x += v.x * m; vel.y += v.y * m; vel.z += v.z * m
      mass += m
    }
    return { pos: pos.divideScalar(mass), vel: vel.divideScalar(mass) }
  }
}
