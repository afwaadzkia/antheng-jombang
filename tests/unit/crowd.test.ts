import assert from 'node:assert/strict'
import test from 'node:test'
import { crowdFrom } from '../../src/features/scene/crowd.ts'
import { expireReports, parseBoard } from '../../src/domain/live.ts'

test('hanya figur area ramai dan penuh yang aktif sampai laporan berakhir', () => {
  const ids = ['teras', 'selasar', 'indoor', 'halaman', 'teras-belakang']
  const now = 1798736400
  const statuses = ['limited', 'full', 'open', 'closed', null]
  const board = parseBoard({ now, areas: ids.map((id, i) => ({
    id, status: statuses[i], at: now - 599 + i, version: 1,
  })) }, ids)
  assert.deepEqual(crowdFrom(board.reports), { teras: 'limited', selasar: 'full' })
  assert.deepEqual(crowdFrom(expireReports(board, 1000).reports), { selasar: 'full' })
  assert.deepEqual(crowdFrom(expireReports(board, 2000).reports), {})
  assert.deepEqual(crowdFrom({}), {})
})
