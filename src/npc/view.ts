import type * as THREE from 'three'
import { createPartMesh } from './body'
import type { Ragdoll } from './ragdoll'

// Box meshes that follow the ragdoll's bodies.
export class RagdollView {
  private meshes: THREE.Mesh[]

  constructor(scene: THREE.Scene, private ragdoll: Ragdoll) {
    this.meshes = ragdoll.parts.map(({ part }) => {
      const mesh = createPartMesh(part)
      scene.add(mesh)
      return mesh
    })
  }

  update() {
    this.ragdoll.parts.forEach(({ body }, i) => {
      const t = body.translation()
      const q = body.rotation()
      this.meshes[i].position.set(t.x, t.y, t.z)
      this.meshes[i].quaternion.set(q.x, q.y, q.z, q.w)
    })
  }
}
