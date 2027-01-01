import assert from 'node:assert/strict'
import test from 'node:test'
import { expireReports, parseBoard } from '../../src/domain/live.ts'
import { crowdFrom } from '../../src/features/scene/crowd.ts'

const ids = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor']
const now = 1_800_000_000

test('Denah tanpa laporan yang berlaku tidak menampilkan figur', () => {
  const areas = ids.map((id, i) => ({ id, version: 1, status: 'limited', at: now - 600 - i }))
  assert.deepEqual(crowdFrom({}), {})
  assert.deepEqual(crowdFrom(parseBoard({ now, areas }, ids).reports), {})
})

test('Hanya area ramai dan penuh yang memiliki figur sampai laporannya berakhir', () => {
  const areas = ids.map((id, i) => ({
    id, version: 1, status: ['limited', 'open', 'closed', null, 'full'][i], at: i === 0 ? now - 599 : now,
  }))
  const board = parseBoard({ now, areas }, ids)
  assert.deepEqual(crowdFrom(board.reports), { teras: 'limited', indoor: 'full' })
  assert.deepEqual(crowdFrom(expireReports(board, 1000).reports), { indoor: 'full' })
  assert.deepEqual(crowdFrom(expireReports(board, 600000).reports), {})
})
