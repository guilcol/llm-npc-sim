import * as THREE from 'three'
import { createPhysics, STEP } from './physics'
import { createScene } from './scene'
import { addLights } from './lights'
import { addFloor } from './floor'
import { Input } from './input'
import { Player } from './player'
import { createBody } from './npc/body'

const world = await createPhysics()
const { renderer, scene, camera } = createScene(document.querySelector('#app')!)

addLights(scene)
addFloor(scene, world, 20)

const npc = createBody()
npc.root.position.set(0, 0, -4)
scene.add(npc.root)

const player = new Player(world, camera, new Input(), renderer.domElement, new THREE.Vector3(0, 1, 0))

let last = performance.now()
let acc = 0

renderer.setAnimationLoop(() => {
  const now = performance.now()
  acc += Math.min((now - last) / 1000, 0.25)
  last = now

  while (acc >= STEP) {
    player.step(STEP)
    world.step()
    acc -= STEP
  }

  player.updateCamera(acc / STEP)
  renderer.render(scene, camera)
})
