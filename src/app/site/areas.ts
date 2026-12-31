import indoorCard from '../../assets/site/ringan/indoor.webp'
import indoorSmall from '../../assets/site/ringan/indoor-640.webp'
import indoorThumb from '../../assets/site/ringan/indoor-mini.webp'
import sideCard from '../../assets/site/ringan/selasar.webp'
import sideSmall from '../../assets/site/ringan/selasar-640.webp'
import sideThumb from '../../assets/site/ringan/selasar-mini.webp'
import backCard from '../../assets/site/ringan/teras.webp'
import backSmall from '../../assets/site/ringan/teras-640.webp'
import backThumb from '../../assets/site/ringan/teras-mini.webp'
import gardenCard from '../../assets/site/ringan/halaman.webp'
import gardenSmall from '../../assets/site/ringan/halaman-640.webp'
import gardenThumb from '../../assets/site/ringan/halaman-mini.webp'
import terasCard from '../../assets/site/ringan/depan.webp'
import terasSmall from '../../assets/site/ringan/depan-640.webp'
import terasThumb from '../../assets/site/ringan/depan-mini.webp'
import teras from '../../assets/site/hd/Depan_Sela2304.webp'
import garden from '../../assets/site/hd/Halaman_Sela2304.webp'
import back from '../../assets/site/hd/Teras_Sela2304.webp'
import side from '../../assets/site/hd/Selasar_Sela2304.webp'
import roster from '../../assets/site/hd/Roster_Sela2304.webp'
import indoor from '../../assets/site/hd/Indoor_Sela2304.webp'
import windowSide from '../../assets/site/hd/Sisi_kaca2304.webp'

export const areas = [
  {
    id: 'teras', name: 'Teras depan', detail: 'Bangku panjang', image: terasCard, small: terasSmall, thumb: terasThumb, large: teras, group: 'area-b',
    alt: 'Kursi kayu dan meja panjang di bawah lampu teras',
    text: 'Begitu masuk, lihat ke kanan. Bangku panjang ada di bawah atap teras.',
  },
  {
    id: 'halaman', name: 'Halaman tengah', detail: 'Area terbuka', image: gardenCard, small: gardenSmall, thumb: gardenThumb, large: garden, group: 'area-a',
    alt: 'Jalur terbuka di antara meja-meja hitam di halaman',
    text: 'Dari ujung kasir, turun tangga lalu belok kanan.',
  },
  {
    id: 'teras-belakang', name: 'Teras belakang', detail: 'Dekat jendela', image: backCard, small: backSmall, thumb: backThumb, large: back, group: 'area-b',
    alt: 'Deretan meja dan bangku di bawah atap rangka baja',
    text: 'Seberangi halaman untuk sampai ke bangku dekat jendela.',
  },
  {
    id: 'selasar', name: 'Selasar', detail: 'Tepi halaman', image: sideCard, small: sideSmall, thumb: sideThumb, large: side, other: roster, group: 'area-b',
    alt: 'Meja roster dan bangku logam di sepanjang selasar beratap',
    text: 'Meja di sepanjang selasar menghadap halaman, dekat tangga kasir.',
  },
  {
    id: 'indoor', name: 'Ruang dalam', detail: 'Meja komunal', image: indoorCard, small: indoorSmall, thumb: indoorThumb, large: indoor, group: 'indoor',
    alt: 'Meja komunal dan kursi biru di depan dua rak album yang mengapit susunan speaker.',
    text: 'Masuk dari selasar. Meja panjang ada di depan rak album.',
    other: windowSide,
  },
]
export type Area = typeof areas[number]
