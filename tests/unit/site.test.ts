import { test } from 'node:test'
import assert from 'node:assert/strict'
import { address, chatLink, mapUrl, menu, osmUrl, sengon, whatsapp } from '../../src/content/site.ts'

test('kontak pengganti tidak membuka percakapan atau mengirim pesan', () => {
  assert.equal(chatLink('628XXXXXXXXXX', 'halo'), null)
  assert.equal(chatLink('', 'halo'), null)
  assert.equal(chatLink('62812345?text=abc', 'halo'), null)
  if (whatsapp.includes('X')) assert.equal(chatLink(whatsapp, 'halo'), null)
})

test('tautan kontak menyertakan isi pertanyaan secara utuh', () => {
  const message = 'Teras & selasar untuk 3 orang?'
  const target = new URL(chatLink('628123456789', message)!)
  assert.equal(target.origin, 'https://wa.me')
  assert.equal(target.searchParams.get('text'), message)
})

test('pencarian peta memuat alamat yang tampil di situs', () => {
  assert.ok(new URL(mapUrl).searchParams.get('query')?.includes(address))
})

test('penanda dan pusat OpenStreetMap mengikuti pin cabang Sengon dari dokumen proyek', () => {
  const url = new URL(osmUrl)
  assert.equal(url.origin, 'https://www.openstreetmap.org')
  assert.equal(sengon.lat, -7.5497328)
  assert.equal(sengon.lng, 112.219448)
  assert.equal(url.searchParams.get('mlat'), String(sengon.lat))
  assert.equal(url.searchParams.get('mlon'), String(sengon.lng))
  assert.equal(url.hash, '#map=' + [sengon.zoom, sengon.lat, sengon.lng].join('/'))
})

test('setiap halaman menu mempunyai item dan harga acuan dalam rupiah', () => {
  assert.equal(menu.length, 4)
  for (const page of menu) {
    assert.ok(page.items.length)
    const names = new Set(page.items.map(([name]) => name))
    assert.equal(names.size, page.items.length)
    for (const [, value] of page.items) assert.ok(Number.isInteger(value) && value > 0)
  }
})
