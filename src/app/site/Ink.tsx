/* Setiap garis digambar sesuai urutan pena, tanpa gambar atau font tambahan. */
const drawings = {
  sweep: {
    box: '0 0 234 25',
    paths: ['M4 21 Q85 2 227 6 Q147 8 83 21'],
  },
  circle: {
    box: '0 0 106 48',
    paths: ['M80 9 C49 1 1 13 4 30 C7 53 105 40 102 19 C100 4 60 2 42 8'],
  },
  cup: {
    box: '0 0 108 86',
    paths: [
      'M15 38 C10 28 86 28 80 38 C77 46 16 46 15 38 C16 61 28 72 49 71 C66 70 78 61 80 37 C102 20 101 56 75 56',
      'M28 65 C-9 67 1 82 53 80 C98 79 111 63 72 65',
      'M41 26 C24 15 54 15 44 3 M56 27 C46 19 66 19 60 9',
    ],
  },
  route: {
    box: '0 0 168 72',
    paths: [
      'M5 48 C24 59 79 28 62 18 C42 6 38 57 88 46 S111 65 140 56',
      'M140 56 C134 47 117 33 122 18 C128 -1 160 0 159 22 Q159 36 140 56',
      'M141 15 C152 15 150 30 140 30 C130 30 131 15 141 15',
    ],
  },
  heart: {
    box: '0 0 108 80',
    paths: ['M5 64 Q27 61 48 70 C34 59 5 13 25 10 Q41 7 49 38 C68 -17 111 1 72 41 Q43 68 33 73 Q47 56 101 58'],
  },
}

export type Drawing = keyof typeof drawings

export function Ink({ name }: { name: Drawing }) {
  const { box, paths } = drawings[name]
  return <svg className={'ink ink-' + name} viewBox={box} fill="none" aria-hidden="true" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round">
    {paths.map(d => <path key={d} d={d} pathLength="1" />)}
  </svg>
}
