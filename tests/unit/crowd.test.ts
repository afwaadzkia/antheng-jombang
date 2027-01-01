import assert from 'node:assert/strict'
import test from 'node:test'
import { crowdFrom } from '../../src/features/scene/crowd.ts'
import { expireReports, parseBoard } from '../../src/domain/live.ts'

test('saat laporan berakhir tiap area kembali ke ilustrasi belum dicek', () => {
  const ids = ['teras', 'selasar', 'indoor', 'halaman', 'teras-belakang']
  const now = 1798736400
  const statuses = ['limited', 'full', 'open', 'closed', null]
  const board = parseBoard({ now, areas: ids.map((id, i) => ({
    id, status: statuses[i], at: now - 599 + i, version: 1,
  })) }, ids)
  const unchecked = { teras: 'unknown', selasar: 'unknown', indoor: 'unknown', 'teras-belakang': 'unknown' }
  const at = (ms: number) => crowdFrom(expireReports(board, ms).reports)
  assert.deepEqual(at(0), { ...unchecked, teras: 'limited', selasar: 'full', indoor: 'open' })
  assert.deepEqual(at(1000), { ...unchecked, selasar: 'full', indoor: 'open' })
  assert.deepEqual(at(2000), { ...unchecked, indoor: 'open' })
  assert.deepEqual(at(3000), unchecked)
  assert.deepEqual(at(4000), { ...unchecked, halaman: 'unknown' })
})
