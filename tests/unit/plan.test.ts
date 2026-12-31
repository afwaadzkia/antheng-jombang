import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../../src/content/demo/katalog-menu.ts'
import {
  draftHash, individualCosts, setPayers, initialPlan, limits, maxPortions, planHash, preferences, readDraft, readPlan,
  splitCost, suggestedArea, suggestions, summarize,
} from '../../src/domain/plan.ts'
import type { EffectiveStatus } from '../../src/domain/types.ts'

const ids = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor']
test('dua kopi, dua dawet dan mendoan bersama menghasilkan bagian tepat tanpa nama', () => {
  const notes = new Map(suggestions(initialPlan)[0]!.lines)
  const [coffee, dawet] = [...notes.keys()]
  const first = setPayers({ plan: initialPlan, notes }, coffee!, 3)
  const draft = setPayers(first, dawet!, 12)
  assert.deepEqual(individualCosts(draft), [21000,21000,18000,18000])
  const hash = draftHash(draft)
  assert.ok(hash.startsWith('#ngopi/v3/'))
  assert.deepEqual(readDraft(hash, ids), draft)
  assert.equal(readDraft(hash.replace('~3.', '~g.'), ids), null)
  assert.equal(readDraft(hash.replace('/v3/', '/v2/'), ids), null)
  assert.equal(readDraft(hash.replace('~3.', '~0.'), ids), null)
  assert.equal(readDraft(hash.replace('~3.', '~3x.'), ids), null)
  assert.ok(draftHash(setPayers(first, coffee!, 15)).startsWith('#ngopi/v2/'))
})

test('pembagian per menu selalu cocok dengan total, juga untuk 20 orang dan sisa rupiah', () => {
  for (let people = 2; people <= 20; people++) {
    const plan = { ...initialPlan, people }
    const notes = new Map(suggestions(plan)[0]!.lines)
    const draft = setPayers({ plan, notes }, [...notes.keys()][0]!, 1 << (people - 1))
    const amounts = individualCosts(draft)
    assert.equal(amounts.length, people)
    assert.equal(amounts.reduce((x,y) => x+y, 0), summarize(notes, people).total)
    assert.ok(amounts.every(Number.isInteger))
    assert.deepEqual(readDraft(draftHash(draft), ids), draft)
  }
})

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

test('catatan setelah tambah mendoan tetap Rp90.000 saat dibagikan tanpa menggandakan saran', () => {
  const plan = { ...initialPlan, area: 'halaman' }
  const notes = new Map(suggestions(plan)[0]!.lines)
  const snack = catalog.find(item => item.name === 'Mendoan')!
  notes.set(snack, notes.get(snack)! + 1)
  const fragment = draftHash({ plan, notes })
  assert.doesNotMatch(fragment, /90000|12000|22500|open|full/)
  const received = readDraft(fragment, ids)!
  assert.deepEqual(received, { plan, notes })
  assert.equal(received.notes.get(snack), 3)
  const { total, each } = summarize(received.notes, received.plan.people)
  assert.equal(total, 90000)
  assert.equal(each, 22500)
  assert.equal(suggestions(plan)[0]!.total, 78000)
  assert.equal(readPlan(fragment, ids), null)
})

test('nama serupa di kategori berbeda dan pilihan tanpa area kembali ke item katalog yang tepat', () => {
  const notes = new Map(catalog.map(item => [item, maxPortions]))
  const fragment = draftHash({ plan: initialPlan, notes })
  const received = readDraft(fragment, ids)!
  assert.equal(received.notes.size, catalog.length)
  for (const item of catalog) assert.equal(received.notes.get(item), maxPortions)
  assert.equal(received.plan.area, '')
})

test('tautan suntingan yang diubah tidak menyisipkan harga, baris ganda, atau porsi di luar batas', () => {
  const good = draftHash({ plan: { ...initialPlan, area: 'teras' }, notes: new Map([[catalog[0]!, 1]]) })
  assert.ok(readDraft(good, ids))
  const prefix = good.slice(0, good.lastIndexOf('/') + 1)
  const line = good.slice(prefix.length)
  for (const bad of [prefix, good + '.' + line, good + '/harga', good + '~9000', good + '\n',
    good.replace('teras', 'kasir'), good.replace('/4/', '/21/'), good.replace('20000', '0'), good.replace('campur', 'teh'),
    prefix + 'asing~1', ...['0', '-1', '1.5', '01', '1000', 'Infinity', '1'.repeat(4096)].map(x => good.slice(0, -1) + x)]) {
    assert.equal(readDraft(bad, ids), null)
  }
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
