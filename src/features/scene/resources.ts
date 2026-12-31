import { type Material, Mesh, type Object3D, Texture } from 'three'

export const meshesOf = (root: Object3D): Mesh[] => {
  const found: Mesh[] = []
  root.traverse((o) => {
    if (o instanceof Mesh) found.push(o)
  })
  return found
}

export const materialsOf = (mesh: Mesh): Material[] => (Array.isArray(mesh.material) ? mesh.material : [mesh.material])

/** Semua yang dibuat penampil dicatat di sini, lalu dilepas sekali. */
export function createBag() {
  const items = new Set<{ dispose(): void }>()
  const bitmaps = new Set<ImageBitmap>()
  return {
    add<T extends { dispose(): void }>(item: T): T {
      items.add(item)
      if (item instanceof Texture && item.image instanceof ImageBitmap) bitmaps.add(item.image)
      return item
    },
    addTree(root: Object3D) {
      for (const mesh of meshesOf(root)) {
        this.add(mesh.geometry)
        for (const material of materialsOf(mesh)) {
          this.add(material)
          for (const value of Object.values(material)) if (value instanceof Texture) this.add(value)
        }
      }
    },
    release() {
      for (const item of items) item.dispose()
      for (const bitmap of bitmaps) bitmap.close()
      items.clear()
      bitmaps.clear()
    },
  }
}
