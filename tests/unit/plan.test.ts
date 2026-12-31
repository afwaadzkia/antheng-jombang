import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../../src/content/demo/katalog-menu.ts'
import { initialPlan, limits, planHash, preferences, readPlan, splitCost, suggestedArea, suggestions } from '../../src/domain/plan.ts'
import type { EffectiveStatus } from '../../src/domain/types.ts'

const ids = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor']
const coffees = new Set(['Kopi Hitam', 'Americano', 'Kopi Susu', 'Es Kopsu Gula Aren', 'Es Kopsu Antheng'])

test('360 kombinasi bujet, jumlah orang, dan selera memberi pilihan berbeda sesuai katalog', () => {
  for (let people = 1; people <= 20; people++) for (const limit of limits) for (const taste of preferences) {
    const plan = { ...initialPlan, people, limit, taste }
    const options = suggestions(plan)
    assert.ok(options.length >= 2, JSON.stringify(plan))
    assert.equal(new Set(options.map(c => JSON.stringify(c.lines))).size, options.length)
    for (const { lines, total, each } of options) {
      assert.ok(lines.every(([item, n]) => catalog.includes(item) && n >= 1 && Number.isInteger(n)))
      assert.equal(total, lines.reduce((sum, [item, n]) => sum + n * item.price, 0))
      assert.equal(each, Math.ceil(total / people))
      assert.ok(each <= limit)
      const groups = splitCost(total, people)
      assert.equal(groups.reduce((sum, group) => sum + group.price * group.count, 0), total)
      assert.equal(groups.reduce((n, group) => n + group.count, 0), people)
      assert.equal(groups[0]!.price, each)
      const drinks = lines.filter(([item]) => !['Daharan', 'Cemilan'].includes(item.category))
      const cups = drinks.reduce((n, [, qty]) => n + qty, 0)
      const coffee = drinks.reduce((n, [item, qty]) => n + (coffees.has(item.name) ? qty : 0), 0)
      assert.equal(cups, people)
      if (taste === 'nonkopi') assert.equal(coffee, 0)
      if (taste === 'kopi') assert.equal(coffee, people)
      if (taste === 'campur' && people > 1) assert.ok(coffee > 0 && coffee < people)
    }
  }
})

test('tautan mengembalikan rencana dan harga katalog tanpa menyalin status area', () => {
  for (const area of ids) for (const taste of preferences) {
    const plan = { ...initialPlan, area, taste, pick: 1 }
    const url = planHash(plan)
    assert.deepEqual(readPlan(url, ids), plan)
    assert.ok(!url.includes('open'))
  }
  const choice = suggestions(initialPlan)[0]!
  assert.equal(choice.total, 78000)
  assert.equal(choice.each, 19500)
})

test('tautan yang rusak, jumlah tidak wajar dan harga sisipan tidak diterima', () => {
  for (const fragment of ['indoor/0/10000/kopi/0', 'teras/21/10000/kopi/0', 'teras/4/10000/kopi/0/1',
    'teras/1/1/kopi/0', 'teras/1/20000/kopi/99', 'teras/2/15000/teh/1', 'kasir/4/20000/kopi/1',
    'halaman/4/20000/kopi/-1', 'teras/2.2/20000/kopi/0', 'teras/4/20000/kopi/NaN']) {
    assert.equal(readPlan('#ngopi/v1/' + fragment, ids), null)
  }
  assert.equal(readPlan('#menu', ids), null)
})

test('utamakan longgar, pilih ramai bila perlu, jangan memilih penuh atau tutup', () => {
  const state: Record<string, EffectiveStatus> = { teras: 'limited', halaman: 'unknown', selasar: 'open', indoor: 'full', 'teras-belakang': 'closed' }
  const next = () => suggestedArea(ids, id => state[id]!)
  assert.equal(next(), 'selasar')
  state.selasar = 'full'
  assert.equal(next(), 'teras')
  state.teras = 'closed'
  assert.equal(next(), 'halaman')
  state.halaman = 'full'
  assert.equal(next(), undefined)
})
