import assert from 'node:assert/strict'
import test from 'node:test'
import { expireReports, parseBoard } from '../../src/domain/live.ts'
import { crowdFrom, guestLayers, queueFor, visitorNote } from '../../src/features/scene/crowd.ts'
import { centers, seating } from '../../src/features/scene/seating.ts'
import { counterWalk, strideAt } from '../../src/features/scene/gait.ts'

test('Jalur kasir mengitari tiang, bangku dan pelanggan yang menunggu tanpa melompat', () => {
  for (const full of [false, true]) {
    let previous = counterWalk(0, full)
    let arrival = false, departure = false
    for (let i = 1; i <= 6000; i++) {
      const p = counterWalk(i/100, full)
      assert.ok(Math.hypot(p.x - previous.x, p.z - previous.z) < .011)
      assert.ok(Math.abs(p.turn - previous.turn) < .04)
      assert.ok(p.z < -8.1 || p.x < -14.32, 'Lewati ujung tali sebelum berbelok')
      assert.ok(p.x > -14.98, 'Jaga jarak dari sisi konter')
      if (full) assert.ok(Math.hypot(p.x + 14.59, p.z + 5.32) >= .9)
      if (p.pace === 0 && p.x < -14.5 && p.turn === -1.49) arrival = true
      if (p.x > -10.3 && p.pace === 0) departure = true
      previous = p
    }
    assert.ok(arrival && departure)
    assert.equal(counterWalk(null, full).pace, 0)
  }
})

test('Langkah bergantian, kaki yang menumpu menapak lantai dan kedua kaki rileks saat diam', () => {
  for (let i = 0; i < 100; i++) {
    const step = strideAt(1.08*i/100, 1)
    const aboveFloor = [step.left,step.right].map(leg =>
      .78 - step.drop - .39 * (Math.cos(leg.thigh) + Math.cos(leg.shin)))
    assert.ok(aboveFloor.every(h => h >= -1e-6 && h <= .103))
    assert.ok(Math.min(...aboveFloor) < .001)
  }
  const idle = strideAt(1.25, 0)
  assert.equal(idle.left.thigh, 0)
  assert.equal(idle.right.shin, 0)
})

test('Antrean ilustratif mengikuti laporan aktif dari area mana pun', () => {
  assert.equal(queueFor({}), null)
  assert.equal(queueFor({ teras: 'limited' }), 'limited')
  assert.equal(queueFor({ selasar: 'limited', indoor: 'full' }), 'full')
  assert.equal(queueFor({ halaman: 'full', teras: 'limited' }), 'full')
})

const ids = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor']
const now = 1_800_000_000

test('Tanpa laporan aktif hanya ada ilustrasi tamu duduk, tanpa mengisi laporan staf', () => {
  const areas = ids.map((id, i) => ({ id, version: 1, status: 'limited', at: now - 600 - i }))
  const expired = parseBoard({ now, areas }, ids)
  for (const reports of [{}, expired.reports]) {
    const state = crowdFrom(Object.freeze(reports))
    assert.deepEqual(reports, {})
    assert.deepEqual(state, Object.fromEntries(ids.map(id => [id, 'unknown'])))
    assert.deepEqual(guestLayers(state), ['seated'])
    assert.equal(queueFor(state), null)
    assert.equal(visitorNote(state, 'kasir'), '')
    assert.match(visitorNote(state, 'indoor'), /ilustrasi/)
  }
})

test('Ketika semua area tutup tidak ada pengunjung atau antrean', () => {
  const areas = ids.map(id => ({ id, version: 1, status: 'closed', at: now }))
  const state = crowdFrom(parseBoard({ now, areas }, ids).reports)
  assert.deepEqual(state, {})
  assert.deepEqual(guestLayers(state), [])
  assert.equal(queueFor(state), null)
})

test('Area tutup tetap kosong meskipun ada area lain yang belum dicek atau penuh', () => {
  const areas = ids.map((id, i) => ({
    id, version: 1, status: ['limited', 'open', 'closed', null, 'full'][i], at: i === 0 ? now - 599 : now,
  }))
  const board = parseBoard({ now, areas }, ids)
  const initial = { teras: 'limited', halaman: 'open', selasar: 'unknown', indoor: 'full' }
  assert.deepEqual(crowdFrom(board.reports), initial)
  assert.deepEqual(crowdFrom(expireReports(board, 1000).reports), { ...initial, teras: 'unknown' })
  assert.deepEqual(crowdFrom(expireReports(board, 600000).reports), crowdFrom({}))
  assert.equal(queueFor(crowdFrom(expireReports(board, 600000).reports)), null)
})

test('Longgar memuat dua pengunjung duduk tanpa antrean', () => {
  const state = { teras: 'open' } as const
  assert.equal(queueFor(state), null)
  assert.equal(visitorNote(state, 'kasir'), '')
  assert.equal(visitorNote(state, 'indoor'), '')
  assert.match(visitorNote(state, 'teras'), /ilustrasi/)
  assert.deepEqual(guestLayers({}), [])
  assert.deepEqual(guestLayers(state), ['seated'])
  assert.deepEqual(guestLayers({...state, indoor: 'limited'}), ['seated','guests'])
})

test('Setiap area punya pasangan aktivitas berbeda pada semua profil tanpa model antrean', () => {
  const expected = [
    ['reply', 'talk'], ['reply', 'sip'], ['scroll', 'sip'], ['work', 'phone'], ['work', 'sip'],
  ]
  for (const profile of ['compact','mobile','desktop'] as const) {
    const pairs = ids.map(id => seating(id, 'unknown', profile).map(p => p.activity))
    assert.deepEqual(pairs, expected)
    assert.equal(new Set(pairs.map(p => p.slice().sort().join('/'))).size, ids.length)
    assert.ok(!pairs.flat().includes('listen'))
  }
  const [a, b] = seating('teras', 'open', 'compact')
  assert.equal(a!.table, b!.table)
  assert.equal(a!.side, -b!.side)
})

test('Setiap area menambah tamu bertahap tanpa memindahkan dua pengunjung awal', () => {
  assert.deepEqual(Object.keys(centers), ids)
  for (const profile of ['compact','mobile','desktop'] as const) for (const id of ids) {
    const open = seating(id, 'open', profile)
    assert.deepEqual(seating(id, 'unknown', profile), open)
    const busy = seating(id, 'limited', profile)
    const full = seating(id, 'full', profile)
    assert.equal(open.length, 2)
    assert.equal(new Set(full.map(p => p.table + '/' + p.side)).size, full.length)
    assert.ok(new Set(full.map(p => p.activity)).size >= 4)
    assert.deepEqual(busy.slice(0, 2), open)
    assert.deepEqual(full.slice(0,busy.length), busy)
    assert.ok(full.length > busy.length && busy.length > open.length)
    assert.ok(full.every(p => centers[id]![p.table]))
    if (profile === 'compact') assert.ok(full.length <= 8)
  }
})
