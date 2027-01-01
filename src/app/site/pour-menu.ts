// Impor aset Vite hanya memberikan URL. Satu racikan yang dipilih meminta berkas medianya.
import coffee from '../../assets/site/ringan/tuang-es.mp4'
import coffeeLight from '../../assets/site/ringan/tuang-hemat.mp4'
import coffeeStart from '../../assets/site/ringan/gelas-awal.webp'
import coffeeEnd from '../../assets/site/ringan/gelas-besar.webp'
import coffeeSmall from '../../assets/site/ringan/gelas.webp'
import latte from '../../assets/site/ringan/kopi.webp'
import smallLatte from '../../assets/site/ringan/kopi-kecil.webp'
import matcha from '../../assets/site/ringan/tuang-matcha-es.mp4'
import matchaLight from '../../assets/site/ringan/tuang-matcha-hemat.mp4'
import matchaStart from '../../assets/site/ringan/gelas-awal-matcha.webp'
import matchaEnd from '../../assets/site/ringan/gelas-besar-matcha.webp'
import matchaSmall from '../../assets/site/ringan/gelas-matcha.webp'
import matchaWrap from '../../assets/site/ringan/matcha.webp'
import matchaSmallWrap from '../../assets/site/ringan/matcha-kecil.webp'
import berry from '../../assets/site/ringan/tuang-stroberi-es.mp4'
import berryLight from '../../assets/site/ringan/tuang-stroberi-hemat.mp4'
import berryStart from '../../assets/site/ringan/gelas-awal-stroberi.webp'
import berryEnd from '../../assets/site/ringan/gelas-besar-stroberi.webp'
import berrySmall from '../../assets/site/ringan/gelas-stroberi.webp'
import berryWrap from '../../assets/site/ringan/stroberi.webp'
import berrySmallWrap from '../../assets/site/ringan/stroberi-kecil.webp'

export const drinks = [
  {
    id: 'kopi', name: 'Es Kopsu Antheng', film: coffee, lightFilm: coffeeLight,
    start: coffeeStart, still: coffeeEnd, smallStill: coffeeSmall,
    wrap: latte, smallWrap: smallLatte, base: 0x4d210e,
  },
  {
    id: 'matcha', name: 'Matcha', film: matcha, lightFilm: matchaLight,
    start: matchaStart, still: matchaEnd, smallStill: matchaSmall,
    wrap: matchaWrap, smallWrap: matchaSmallWrap, base: 0x788244,
  },
  {
    id: 'stroberi', name: 'Strawberry Squash', film: berry, lightFilm: berryLight,
    start: berryStart, still: berryEnd, smallStill: berrySmall,
    wrap: berryWrap, smallWrap: berrySmallWrap, base: 0x940d23,
  },
] as const
export type Drink = typeof drinks[number]

const lastShown = 'antheng.racikan'
export function nextOpening() {
  try {
    const last = localStorage.getItem(lastShown)
    return (drinks.findIndex(item => item.id === last) + 1) % drinks.length
  } catch {
    return 0
  }
}

export function rememberOpening(drink: Drink) {
  try {
    localStorage.setItem(lastShown, drink.id)
  } catch {
    // Pilihan manual tetap berfungsi saat penyimpanan peramban dibatasi.
  }
}
