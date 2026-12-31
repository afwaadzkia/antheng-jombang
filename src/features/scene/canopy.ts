import { DoubleSide, FrontSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D, type Texture } from 'three'
import TajukY0 from '../../assets/site/ringan/TajukY0.webp'
import TajukY1 from '../../assets/site/ringan/TajukY1.webp'
import TajukX0 from '../../assets/site/ringan/TajukX0.webp'
import TajukX1 from '../../assets/site/ringan/TajukX1.webp'
import TajukZ0 from '../../assets/site/ringan/TajukZ0.webp'
import JacarandaY0 from '../../assets/site/ringan/JacarandaY0.webp'
import JacarandaY1 from '../../assets/site/ringan/JacarandaY1.webp'
import JacarandaX0 from '../../assets/site/ringan/JacarandaX0.webp'
import JacarandaX1 from '../../assets/site/ringan/JacarandaX1.webp'
import JacarandaZ0 from '../../assets/site/ringan/JacarandaZ0.webp'

type Bag = { add<T extends { dispose(): void }>(resource: T): T }
const crowns = [
  { match: /^(Tree_Ramping_|Tree_Pangkas_|Naungan_|Pot_daun_)/, size: 4.55, x: .14, y: 3.15, z: .74,
    urls: [TajukY0, TajukY1, TajukX0, TajukX1, TajukZ0] },
  { match: /^Tree_Jalan_/, size: 25.4, x: -.6, y: 10.4, z: 0,
    urls: [JacarandaY0, JacarandaY1, JacarandaX0, JacarandaX1, JacarandaZ0] },
]

export function supportsCanopy(node: Object3D) {
  return crowns.some(crown => crown.match.test(node.name))
}

/**
 * tajuk.py memotret dua irisan berbeda pada tiap sumbu mendatar dan satu
 * dari atas. Posisi mengikuti ruang lokal pohon glTF. Ranting dan dedaunan
 * model dasar tetap tampak dari dekat dan saat berkas tambahan gagal dimuat.
 */
export async function loadCanopy(
  request: (url: string, color: boolean, flipY: boolean) => Promise<Texture | null>,
  bag: Bag, signal: AbortSignal, mobile: boolean,
) {
  const layers = await Promise.all(crowns.map(async crown => {
    const maps = await Promise.all(crown.urls.map(url => request(url, true, true)))
    return { ...crown, maps }
  }))
  return (root: Object3D) => {
    if (signal.aborted) return
    const plane = bag.add(new PlaneGeometry())
    const inverse = new Matrix4()
    if (mobile) {
      root.updateWorldMatrix(true, true)
      inverse.copy(root.matrixWorld).invert()
    }
    for (const { match, size, x, y, z, maps } of layers) {
      const trees: Object3D[] = []
      root.traverse(node => { if (match.test(node.name)) trees.push(node) })
      if (!trees.length) continue
      maps.forEach((map, i) => {
        if (!map) return
        const material = bag.add(new MeshBasicMaterial({
          // Tampak atas khusus denah. Dari bawah, bidang ini akan tampak
          // seperti garis datar di tengah pohon.
          map, side: i === 4 ? FrontSide : DoubleSide,
          toneMapped: false, alphaTest: .27, alphaToCoverage: true,
        }))
        const slice = new Mesh(plane, material)
        slice.name = 'Tajuk_' + i
        slice.castShadow = true
        slice.position.set(x, y, z)
        slice.scale.set(size, size, 1)
        if (i === 4) slice.rotation.x = -Math.PI / 2
        else {
          if (i >= 2) slice.rotation.y = Math.PI / 2
          slice.translateZ(size * (i % 2 === 0 ? .13 : -.13))
        }
        if (!mobile) {
          for (const tree of trees) tree.add(slice.clone())
          return
        }
        // Posisi pohon tetap. Gambar semua salinan satu irisan dengan sekali panggil.
        slice.updateMatrix()
        const group = bag.add(new InstancedMesh(plane, material, trees.length))
        group.castShadow = true
        group.name = slice.name
        const matrix = new Matrix4()
        trees.forEach((tree, index) => {
          group.setMatrixAt(index, matrix.multiplyMatrices(inverse, tree.matrixWorld).multiply(slice.matrix))
        })
        root.add(group)
      })
    }
  }
}
