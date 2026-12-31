import assert from 'node:assert/strict'
import test from 'node:test'
import { readings, checkTime } from '../../src/app/site/conditions.ts'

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
