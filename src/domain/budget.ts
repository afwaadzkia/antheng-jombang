import { rupiah } from './format.ts'

// Angka positif pada sisa grup tidak menjamin semua orang cukup uang.
export function budgetReport(amounts: readonly number[], limit: number) {
  const balance = amounts.reduce((sum, amount) => sum + limit - amount, 0)
  const excess = amounts.map(amount => Math.max(0, amount - limit))
  const over = excess.filter(Boolean).length
  const group = amounts.length > 1 ? ' grup' : ''
  const label = balance < 0 ? (group ? 'Grup kurang ' : 'Kurang ') + rupiah(-balance)
    : balance === 0 ? 'Bujet' + group + ' pas' : 'Sisa' + group + ' ' + rupiah(balance)
  const warning = over && amounts.length > 1 ? over + ' orang lewat bujet' : ''
  return { balance, excess, over, label, warning }
}
