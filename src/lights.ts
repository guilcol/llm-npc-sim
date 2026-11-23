import * as THREE from 'three'

export function addLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b6b5a, 1.2))

  const sun = new THREE.DirectionalLight(0xffffff, 1.5)
  sun.position.set(10, 20, 8)
  scene.add(sun)
}
