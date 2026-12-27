import * as THREE from 'three'
import { createPhysics, STEP } from './physics'
import { createScene } from './scene'
import { addLights } from './lights'
import { addFloor } from './floor'
import { Input } from './input'
import { Player } from './player'
import { Ragdoll } from './npc/ragdoll'
import { Balance } from './npc/balance'
import { RagdollView } from './npc/view'
import { enablePush } from './push'

const world = await createPhysics()
const { renderer, scene, camera } = createScene(document.querySelector('#app')!)

addLights(scene)
addFloor(scene, world, 20)

const npc = new Ragdoll(world, new THREE.Vector3(0, 0.005, -4))
const npcBalance = new Balance(npc)
const npcView = new RagdollView(scene, npc)

const player = new Player(world, camera, new Input(), renderer.domElement, new THREE.Vector3(0, 1, 0))
enablePush(world, camera, renderer.domElement, player.body)

let last = performance.now()
let acc = 0

renderer.setAnimationLoop(() => {
  const now = performance.now()
  acc += Math.min((now - last) / 1000, 0.25)
  last = now

  while (acc >= STEP) {
    player.step(STEP)
    npcBalance.step()
    world.step()
    acc -= STEP
  }

  player.updateCamera(acc / STEP)
  npcView.update()
  renderer.render(scene, camera)
})
