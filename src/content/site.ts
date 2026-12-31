export const address = 'Jl. Mayjend Sungkono No. 59, Sengon, Jombang'
// Titik peta cabang Sengon, berbeda dari cabang Jl. Garuda.
export const sengon = { lat: -7.5497328, lng: 112.219448, zoom: 16 } as const
export const osmUrl = `https://www.openstreetmap.org/?mlat=${sengon.lat}&mlon=${sengon.lng}#map=${sengon.zoom}/${sengon.lat}/${sengon.lng}`
export const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent('Antheng Jombang, ' + address + ', Jawa Timur')
export const instagram = 'https://www.instagram.com/warkopantheng.jbg/'
export const menuUrl = 'https://anthengwarkop.vercel.app/menu.html'

// Hanya nomor resmi dalam format internasional yang dapat mengaktifkan tautan.
// Teks pengganti ini tidak pernah dikirim ke penyedia pesan.
export const whatsapp = '628XXXXXXXXXX'

export function chatLink(number: string, message: string) {
  return /^628\d{8,11}$/.test(number) ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(message) : null
}

// Pilihan dari daftar daring di menuUrl. Nilai dalam rupiah, bukan harga kasir terkini.
export const menu = [
  { name: 'Kopi', items: [
    ['Es Kopsu Antheng', 15000], ['Es Kopsu Gula Aren', 16000], ['Kopi Susu', 10000], ['Kopi Hitam', 8000],
    ['Americano', 10000], ['Es Kopsu Hazelnut', 16000],
  ] },
  { name: 'Nonkopi', items: [
    ['Es Dawet Antheng', 12000], ['Matcha', 15000], ['Lemon Tea', 11000], ['Wedang Jahe', 8000],
    ['Es Teh', 7000], ['Beras Kencur', 11000],
  ] },
  { name: 'Camilan', items: [
    ['Mendoan', 12000], ['Siomay Goreng', 10000], ['Pisang Goreng', 12000], ['Cireng', 10000],
    ['Dimsum', 12000], ['Martabak', 12000],
  ] },
  { name: 'Makanan', items: [
    ['Nasi Ayam Sambal Matah', 17000], ['Chicken Katsu Saus Madu', 17000], ['Nasi Pecel', 12000], ['Warmindo Telur', 13000],
    ['Penyetan Tempe Telur', 14000], ['Ayam Songkem', 18000],
  ] },
] as const
