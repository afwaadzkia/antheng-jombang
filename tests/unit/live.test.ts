import assert from 'node:assert/strict'
import test from 'node:test'
import { expireReports, parseBoard } from '../../src/domain/live.ts'

const ids = ['teras', 'indoor']
const now = 1_800_000_000
const first = { id: 'teras', status: 'open', version: 3, at: now - 599 }
const second = { id: 'indoor', status: null, version: 0, at: null }

test('Laporan lintas perangkat mengikuti jam server dan berakhir pada detik ke-600', () => {
  const areas = [first, second]
  const before = parseBoard({ now, areas }, ids)
  assert.equal(before.reports.teras?.status, 'open')
  assert.equal(before.reports.indoor, undefined)
  assert.equal(before.versions.indoor, 0)
  const after = parseBoard({ now: now + 1, areas }, ids)
  assert.deepEqual(after.reports, {})
  assert.equal(after.versions.teras, 3)
})

test('Status asing dan waktu di masa depan tidak menjadi laporan pengunjung', () => {
  const areas = [{ ...first, status: 'yes' }, { ...second, status: 'full', at: now + 1 }]
  assert.deepEqual(parseBoard({ now, areas }, ids).reports, {})
})

test('Laporan hilang per area ketika respons berikutnya tertunda, revisi tetap tersedia', () => {
  const board = parseBoard({ now, areas: [first, { ...second, status: 'limited', at: now - 570 }] }, ids)
  assert.equal(expireReports(board, 999).reports.teras?.status, 'open')
  const partial = expireReports(board, 1000)
  assert.equal(partial.reports.teras, undefined)
  assert.equal(partial.reports.indoor?.status, 'limited')
  assert.equal(partial.versions.teras, 3)
  assert.deepEqual(expireReports(partial, 30000).reports, {})
  assert.equal(board.reports.teras?.status, 'open')
})

test('Tolak laporan ganda, area asing, data parsial, dan versi tidak valid', () => {
  for (const areas of [[first, first], [first, { ...second, id: 'x' }], [first],
    [first, { ...second, version: -1 }], [first, { ...second, version: '0' }]]) {
    assert.throws(() => parseBoard({ now, areas }, ids))
  }
  assert.throws(() => parseBoard(null, ids))
  assert.throws(() => parseBoard({ now: 0, areas: [first, second] }, ids))
})
