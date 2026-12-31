/** Petunjuk opsional peramban. Jangan menganggap RAM yang tidak dilaporkan sebagai RAM rendah. */
export type Profile = 'compact' | 'mobile' | 'desktop'

export function chooseProfile(touch: boolean, cores?: number, memory?: number, saveData?: boolean): Profile {
  if (!touch) return 'desktop'
  if (saveData || (memory && memory <= 4) || (cores && cores <= 4)) return 'compact'
  return 'mobile'
}

export function deviceProfile(): Profile {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return chooseProfile(
    matchMedia('(pointer: coarse), (max-width: 640px)').matches,
    device.hardwareConcurrency, device.deviceMemory, device.connection?.saveData,
  )
}

// Beri kesempatan pada input dan indikator muat di sela tahap pemrosesan model.
export async function yieldToInput(signal: AbortSignal) {
  await new Promise<void>(resolve => window.setTimeout(resolve, 0))
  signal.throwIfAborted()
}
