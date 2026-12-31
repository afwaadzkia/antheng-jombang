import assert from 'node:assert/strict'
import test from 'node:test'
import { readings, checkTime, expiryTime, nextCheck, rankedAreas } from '../../src/app/site/conditions.ts'

const at = '2026-12-31T00:20:00Z'
const now = Date.parse(at)
test('Laporan berlaku per area dan habis tepat sepuluh menit', () => {
  const data = [{id:'indoor', at, status:'full'}, {id:'teras', at, status:'limited'}] as const
  const before = readings([...data], now + 599999)
  assert.equal(before.indoor?.status,'full')
  assert.equal(before.teras?.status,'limited')
  assert.equal(checkTime(before.indoor),'Dicek 07.20 WIB')
  const after = readings([...data], now + 600000)
  assert.equal(after.indoor?.status, 'unknown')
  assert.equal(checkTime(after.teras),'Perlu dicek ulang')
})
test('Laporan tak valid atau belum tersedia tidak menjanjikan tempat', () => {
  assert.equal(checkTime(readings([],now).indoor),'Tanyakan ke pengelola')
  assert.equal(readings([{id:'indoor',status:'open',at:'rusak'}],now).indoor?.status,'unknown')
  assert.equal(readings([{id:'indoor',status:'open',at}],now-10000).indoor?.status,'unknown')
})

test('Pengunjung melihat area longgar terbaru terlebih dahulu tanpa mengubah urutan daftar asli', () => {
  const areas = ['teras','halaman','indoor','selasar','teras-belakang'].map(id => ({ id }))
  const reports = readings([
    { id: 'teras', status: 'full', at },
    { id: 'halaman', status: 'limited', at },
    { id: 'indoor', status: 'open', at },
    { id: 'selasar', status: 'open', at: new Date(now + 5000).toISOString() },
  ], now + 5000)
  assert.deepEqual(rankedAreas(areas, reports).map(a => a.id), ['selasar','indoor','halaman','teras-belakang','teras'])
  assert.deepEqual(rankedAreas(areas, {}), areas)
  assert.equal(areas[0]!.id, 'teras')
})

test('Panel memprioritaskan area yang belum diperiksa, lalu laporan paling lama', () => {
  const areas = [{id:'teras'}, {id:'halaman'}, {id:'indoor'}]
  const reports = readings([
    { id: 'teras', status: 'open', at: new Date(now + 2000).toISOString() },
    { id: 'indoor', status: 'full', at },
  ], now + 2000)
  assert.deepEqual(nextCheck(areas, reports), { count: 2, next: areas[1] })
  assert.equal(expiryTime(reports.indoor), '07.30 WIB')
  assert.equal(expiryTime(reports.halaman), '')
  reports.halaman = { status: 'closed', checkedAt: new Date(now + 1000).toISOString() }
  assert.deepEqual(nextCheck(areas, reports), { count: 3, next: areas[2] })
  reports.teras = { status: 'unknown', checkedAt: at, why: 'stale' }
  assert.deepEqual(nextCheck(areas, reports), { count: 2, next: areas[0] })
})
