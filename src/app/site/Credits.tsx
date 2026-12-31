import { IconArrowUpRight } from '@tabler/icons-react'
import { external } from './Details.tsx'
import { LICENSE_URL, polyhaven, polyhavenLicense, vehicles } from '../../content/demo/credits.ts'
import dm from '../../assets/lisensi/dm.txt?raw'
import script from '../../assets/lisensi/ooohbaby.txt?raw'
import poppins from '../../assets/lisensi/poppins.txt?raw'
import tabler from '../../assets/lisensi/tabler.txt?raw'

const materials = [...polyhaven, { title: 'Smooth Concrete Floor', url: 'https://polyhaven.com/a/smooth_concrete_floor' }]

export default function Credits() {
  return (
    <div className="sheet-content attribution">
      <p>Gelas, denah, dan tampilan warung dibuat dalam 3D. Ilustrasi makanan dan minuman dibuat dengan bantuan AI.</p>
      <h3>Model kendaraan</h3>
      <p>Model Sketchfab dengan lisensi <a href={LICENSE_URL} {...external}>CC BY 4.0 <IconArrowUpRight /></a></p>
      <ul>{vehicles.map(v => <li key={v.url}>
        <a href={v.url} {...external}>{v.title}</a> oleh {v.author}
        <p className="note">{v.title.startsWith('Harley-Davidson') ? 'Skala dan kilap disesuaikan. Bentuk disederhanakan untuk web dengan UV dan tiga tekstur sumber 2K.' : v.changes}</p>
      </li>)}</ul>
      <h3>Tipografi dan ikon</h3>
      {Object.entries({ 'Oooh Baby': script, 'DM Serif Display': dm, Poppins: poppins, Tabler: tabler }).map(([name, text]) =>
        <details key={name}><summary>{name}</summary><pre>{text}</pre></details>)}
      <h3>Material dan lingkungan</h3>
      <p>Poly Haven · <a href={polyhavenLicense} {...external}>CC0</a></p>
      <ul>{materials.map(item => <li key={item.url}><a href={item.url} {...external}>{item.title}</a></li>)}</ul>
    </div>
  )
}
