import { catalog } from '../content/demo/katalog-menu.ts'
import type { EffectiveStatus } from './types.ts'

export const limits = [10000, 15000, 20000, 25000, 30000, 35000]
export const preferences = ['campur', 'kopi', 'nonkopi'] as const
export type Preference = typeof preferences[number]
export type Plan = { area: string; people: number; limit: number; taste: Preference; pick: number }
export const initialPlan: Plan = { area: '', people: 4, limit: 20000, taste: 'campur', pick: 0 }
type Item = typeof catalog[number]
export type Suggestion = { lines: [Item, number][]; total: number; each: number }
export type Notes = ReadonlyMap<Item, number>
// Setiap bit mewakili satu orang (maksimal 20). Menu tanpa pilihan dibagi bersama.
export type Payers = ReadonlyMap<Item, number>
export type Draft = { plan: Plan; notes: Notes; payers?: Payers }

export function setPayers(draft: Draft, item: Item, mask: number): Draft {
  const payers = new Map(draft.payers)
  const everyone = (1 << draft.plan.people) - 1
  if (mask > 0 && mask < everyone && draft.notes.has(item)) payers.set(item, mask)
  else payers.delete(item)
  if (payers.size) return { ...draft, payers }
  return { plan: draft.plan, notes: draft.notes }
}

export function individualCosts({ notes, plan, payers }: Draft) {
  const amounts = Array<number>(plan.people).fill(0)
  // Geser penerima sisa rupiah agar pembulatan tidak selalu dibayar orang pertama.
  let offset = 0
  for (const [item, n] of notes) {
    const mask = payers?.get(item)
    const group = amounts.map((_, i) => i).filter(i => !mask || (mask & (1 << i)))
    const subtotal = item.price * n
    const base = Math.floor(subtotal / group.length)
    const extra = subtotal % group.length
    for (let i = 0; i < group.length; i++) {
      const id = group[(i + offset) % group.length]!
      amounts[id] = amounts[id]! + base + Number(i < extra)
    }
    offset = (offset + extra) % plan.people
  }
  return amounts
}
export const maxPortions = 999

export function summarize(notes: Notes, people: number): Suggestion {
  const lines = Array.from(notes)
  const total = lines.reduce((sum, [item, n]) => sum + item.price * n, 0)
  return { lines, total, each: Math.ceil(total / people) }
}

// Satu minuman per orang. Dua daftar dipasangkan agar pilihan campur tetap bervariasi.
const coffee = ['Es Kopsu Antheng', 'Kopi Susu', 'Americano', 'Kopi Hitam', 'Es Kopsu Gula Aren']
const other = ['Es Dawet Antheng', 'Es Teh', 'Lemon Tea', 'Wedang Jahe', 'Strawberry Squash']
const dishes = ['Nasi Ayam Sambal Matah', 'Nasi Pecel', 'Penyetan Tempe Telur', 'Warmindo Telur']
const snacks = ['Mendoan', 'Cireng', 'Pisang Goreng', 'Siomay Goreng', 'Dimsum']
const byName = new Map(catalog.map(item => [item.name, item]))

// Bagikan sisa pembagian rupiah satu per satu agar jumlah akhir tepat.
export function splitCost(total: number, people: number) {
  const base = Math.floor(total / people)
  const extra = total % people
  return extra ? [{ count: extra, price: base + 1 }, { count: people - extra, price: base }]
    : [{ count: people, price: base }]
}

export function suggestions({ people, limit, taste }: Plan): Suggestion[] {
  const options: Suggestion[] = []
  const cap = limit * people
  for (let i = 0; i < coffee.length; i++) {
    const drinks: [Item, number][] = []
    const cups = taste === 'kopi' ? people : taste === 'nonkopi' ? 0
      : people === 1 ? i % 2 : Math.ceil(people / 2)
    if (cups) drinks.push([byName.get(coffee[i]!)!, cups])
    if (cups < people) drinks.push([byName.get(other[i]!)!, people - cups])
    const drinkCost = drinks.reduce((sum, [item, n]) => sum + item.price * n, 0)
    if (drinkCost > cap) continue
    const lines = [...drinks]
    let total = drinkCost
    // Dahulukan makan bersama jika cukup. Jika tidak, tawarkan camilan berbagi.
    for (const [names, qty] of [[dishes, people], [snacks, Math.ceil(people / 3)]] as const) {
      const extra = names.map((_, j) => byName.get(names[(i + j) % names.length]!)!)
        .find(item => item.price * qty + drinkCost <= cap)
      if (!extra) continue
      lines.push([extra, qty])
      total += extra.price * qty
      break
    }
    options.push({ lines, total, each: Math.ceil(total / people) })
  }
  return options
}

// Kasir tetap menentukan harga. Tautan hanya menyimpan pilihan, tanpa harga, identitas atau laporan staf.
export function planHash(plan: Plan) {
  return ['#ngopi', 'v1', plan.area, plan.people, plan.limit, plan.taste, plan.pick].join('/')
}

export function readPlan(fragment: string, areaIds: string[]): Plan | null {
  const parts = fragment.split('/')
  const [key, version, area, count, budget, type, index] = parts
  if (parts.length !== 7 || key !== '#ngopi' || version !== 'v1' || !area || !areaIds.includes(area)) return null
  const taste = preferences.find(value => value === type)
  const people = Number(count), limit = Number(budget), pick = Number(index)
  if (!taste || !Number.isInteger(people) || people < 1 || people > 20 || !limits.includes(limit)) return null
  const plan = { area, people, limit, taste, pick }
  if (planHash(plan) !== fragment || !Number.isInteger(pick) || pick < 0 || pick >= suggestions(plan).length) return null
  return plan
}

// Versi 2 mencatat porsi hasil suntingan. Nama dan kategori tetap stabil jika katalog diurutkan ulang.
const itemKey = (item: Item) => (item.category + '-' + item.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')
const byKey = new Map(catalog.map(item => [itemKey(item), item]))

export function draftHash({ plan, notes, payers }: Draft) {
  const lines = Array.from(notes, ([item, n]) => {
    const mask = payers?.get(item)
    return itemKey(item) + '~' + n + (mask ? '~' + mask.toString(36) : '')
  })
  return ['#ngopi', payers?.size ? 'v3' : 'v2', plan.area || '-', plan.people, plan.limit, plan.taste, lines.join('.')].join('/')
}

export function readDraft(fragment: string, areaIds: string[]): Draft | null {
  if (!/^#ngopi\/v[23]\//.test(fragment) || fragment.length > 4096) return null
  const [, , area, count, budget, type, list] = fragment.split('/')
  if (!list || !area || (area !== '-' && !areaIds.includes(area))) return null
  const taste = preferences.find(value => value === type)
  const people = Number(count), limit = Number(budget)
  if (!taste || !Number.isInteger(people) || people < 1 || people > 20 || !limits.includes(limit)) return null
  const notes = new Map<Item, number>()
  const payers = new Map<Item, number>()
  for (const line of list.split('.')) {
    const [key, quantity, group] = line.split('~')
    const item = byKey.get(key ?? '')
    const n = Number(quantity)
    if (!item || notes.has(item) || !Number.isInteger(n) || n < 1 || n > maxPortions) return null
    if (group) {
      const mask = Number.parseInt(group, 36)
      if (!Number.isSafeInteger(mask) || mask < 1 || mask >= (1 << people) - 1) return null
      payers.set(item, mask)
    }
    notes.set(item, n)
  }
  const draft = { plan: { area: area === '-' ? '' : area, people, limit, taste, pick: 0 }, notes,
    ...(payers.size ? { payers } : {}) }
  return draftHash(draft) === fragment ? draft : null
}

export function suggestedArea(ids: string[], state: (id: string) => EffectiveStatus) {
  for (const status of ['open', 'limited', 'unknown']) {
    const id = ids.find(key => state(key) === status)
    if (id) return id
  }
  return undefined
}
