import test from 'node:test'
import assert from 'node:assert/strict'
import { budgetReport } from '../../src/domain/budget.ts'
import { draftHash, individualCosts, readDraft } from '../../src/domain/plan.ts'

const link = '#ngopi/v3/selasar/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2'

test('tautan empat teman tetap memperingatkan dua peminum kopi meski sisa grup Rp2.000', () => {
  const draft = readDraft(link, ['selasar'])!
  const amounts = individualCosts(draft)
  assert.deepEqual(amounts, [21000, 21000, 18000, 18000])
  const report = budgetReport(amounts, draft.plan.limit)
  assert.equal(report.balance, 2000)
  assert.equal(report.warning, '2 orang lewat bujet')
  assert.deepEqual(report.excess, [1000, 1000, 0, 0])
})

test('bagi rata dapat dibagikan tanpa menimpa pembayar di tautan awal', () => {
  const before = readDraft(link, ['selasar'])!
  const even = draftHash({ plan: before.plan, notes: before.notes })
  const amounts = individualCosts(readDraft(even, ['selasar'])!)
  assert.deepEqual(amounts, [19500, 19500, 19500, 19500])
  assert.equal(budgetReport(amounts, 20000).over, 0)
  assert.equal(draftHash(before), link)
})

test('bujet grup pas, kelebihan tiap orang bisa berbeda dan ada yang tidak ikut bayar', () => {
  const report = budgetReport([25000, 35000, 0], 20000)
  assert.equal(report.balance, 0)
  assert.deepEqual(report.excess, [5000, 15000, 0])
  assert.equal(report.over, 2)
})

test('satu rupiah di atas batas terhitung, untuk satu orang maupun dua puluh', () => {
  for (const n of [1, 20]) {
    const amounts = Array<number>(n).fill(15000)
    amounts[0] = 15001
    const report = budgetReport(amounts, 15000)
    assert.equal(report.over, 1)
    assert.equal(report.balance, -1)
    assert.equal(report.excess[0], 1)
    assert.equal(report.warning, n === 1 ? '' : '1 orang lewat bujet')
  }
})
