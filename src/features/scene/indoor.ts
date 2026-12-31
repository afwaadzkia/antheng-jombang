import { PointLight, type Object3D } from 'three'

/** Titik cahaya lokal di bawah rel sorot. GLB web hanya menyimpan model dan material. */
export function illuminateRoom(root: Object3D) {
  if (!root.getObjectByName('Ruang_album')) return
  for (const x of [-23.84, -20.65]) {
    const lamp = new PointLight('#ffdfb0', 2.85, 3.8, 2)
    lamp.position.set(x, 1.96, -29.42)
    root.add(lamp)
  }
  const shared = new PointLight('#fff4e4', 4.4, 5.8, 2)
  shared.position.set(-22.4, 2.45, -26.0)
  root.add(shared)
  const booths = new PointLight('#fff5e9', 6.5, 6.2, 2)
  booths.position.set(-22.18, 2.47, -17.4)
  root.add(booths)
}
