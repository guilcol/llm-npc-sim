import * as THREE from 'three'
import type { Ragdoll } from './ragdoll'

const GRAVITY = 9.81
const ANKLE_GAIN = 1.5 // rad of ankle lean per meter of capture-point offset
const ANKLE_MAX = 0.25
const HIP_GAIN = 3
const HIP_MAX = 0.8
const HIP_THRESHOLD = 0.06 // m of offset before the hips join in

// Standing balance. Keeps the capture point over the feet with the ankles,
// and bends at the hips when the ankles aren't enough.
export class Balance {
  constructor(private ragdoll: Ragdoll) {}

  step() {
    const r = this.ragdoll
    const { pos, vel } = r.com()
    const support = r.pivot('footL').add(r.pivot('footR')).multiplyScalar(0.5) // between the ankles

    // Where the body would have to step to stop, from the linear inverted pendulum.
    const t = Math.sqrt(Math.max(pos.y - support.y, 0.1) / GRAVITY)
    const offset = new THREE.Vector3(pos.x + vel.x * t - support.x, 0, pos.z + vel.z * t - support.z)

    // Into the pelvis frame: forward is +z, sideways is +x.
    const q = r.body('belly').rotation()
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w)
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).setY(0).normalize()
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(quat).setY(0).normalize()
    const f = offset.dot(forward)
    const s = offset.dot(side)

    const ankleX = clamp(ANKLE_GAIN * f, ANKLE_MAX)
    const ankleZ = clamp(-ANKLE_GAIN * s, ANKLE_MAX)
    r.setTarget('footL', ankleX, 0, ankleZ)
    r.setTarget('footR', ankleX, 0, ankleZ)

    const excess = Math.sign(f) * Math.max(Math.abs(f) - HIP_THRESHOLD, 0)
    const hipX = clamp(-HIP_GAIN * excess, HIP_MAX)
    r.setTarget('thighL', hipX)
    r.setTarget('thighR', hipX)
  }
}

function clamp(v: number, max: number) {
  return Math.max(-max, Math.min(max, v))
}
