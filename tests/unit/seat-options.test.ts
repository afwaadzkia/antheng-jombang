import assert from 'node:assert/strict'
import test from 'node:test'
import { expiryTime, readings, type Reading } from '../../src/app/site/conditions.ts'
import { seatOptions, startingRoof, type SeatFilters } from '../../src/app/site/seat-options.ts'

const rooms = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor'].map(id => ({ id, name: id }))
const now = Date.parse('2027-01-01T16:58:00Z')
const at = new Date(now).toISOString()
const covered: SeatFilters = { roof: 'Beratap', filter: 'all' }
const rows: Reading[] = [
  { id: 'halaman', status: 'open', at },
  { id: 'indoor', status: 'full', at },
  { id: 'teras', status: 'closed', at },
  { id: 'selasar', status: 'limited', at },
]

test('pilihan beratap dan meja panjang dari tautan tetap mengarah ke jenis tempat yang benar', () => {
  assert.equal(startingRoof('#kondisi/beratap'), 'Beratap')
  assert.equal(startingRoof('#kondisi/panjang'), 'Meja panjang')
  assert.equal(startingRoof('#kondisi'), 'Semua')
  const options = seatOptions(rooms, {}, covered)
  assert.equal(options.matches.length, 4)
  assert.equal(options.checked, 0)
  assert.equal(options.question, 'Area beratap')
  assert.equal(options.path, 'beratap')
})

test('jam berlaku melintasi tengah malam WIB dan laporan hilang tepat pada detik 600', () => {
  const active = readings(rows, now + 599999)
  assert.equal(expiryTime(active.indoor), '00.08 WIB')
  assert.equal(seatOptions(rooms, active, covered).checked, 3)
  const expired = readings(rows, now + 600000)
  assert.equal(expiryTime(expired.indoor), '')
  assert.equal(seatOptions(rooms, expired, covered).reported, 0)
})

test('pilihan yang penuh atau tutup tidak diminta lagi saat bertanya', () => {
  const filtered = seatOptions(rooms, readings(rows, now), { roof: 'Meja panjang', filter: 'all' })
  assert.equal(filtered.blocked, true)
  assert.equal(filtered.question, undefined)
  assert.equal(filtered.other?.id, 'halaman')
  assert.equal(filtered.best, undefined)
})

test('jika kondisi berubah selama bertanya, data baru dipakai tanpa mengganti pilihan', () => {
  const filters = { ...covered, filter: 'full' } as const
  const initial = seatOptions(rooms, readings(rows, now), filters)
  assert.equal(initial.only?.id, 'indoor')
  const changed = rows.map(row => row.id === 'indoor' ? { ...row, status: 'open' as const } : row)
  const next = seatOptions(rooms, readings(changed, now), filters)
  assert.equal(next.matches.length, 0)
  assert.equal(next.selected, 'full')
  assert.equal(next.blocked, false)
  const reset = seatOptions(rooms, readings(changed, now), covered)
  assert.equal(reset.matches.length, 4)
  assert.equal(reset.best?.id, 'indoor')
})

test('jika seluruh laporan habis, daftar tetap bisa dibuka tanpa mengarang kondisi', () => {
  const options = seatOptions(rooms, {}, { ...covered, filter: 'open' })
  assert.equal(options.selected, 'all')
  assert.equal(options.other, undefined)
  assert.equal(options.best, undefined)
  assert.equal(options.matches.length, 4)
})
