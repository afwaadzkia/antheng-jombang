import { useEffect, useRef } from 'react'

/** Amati tiap bagian sekali. Tautan langsung dan posisi baca yang dipulihkan tetap terlihat. */
export function useSectionReveal(enabled = true) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const page = root.current
    if (!enabled || !page || !('IntersectionObserver' in window)) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    if (preference.matches) return

    const blocks = page.querySelectorAll<HTMLElement>(
      '[data-appear], .chooser__head, .door, .menu__head, .dish, .location > img, .location__text',
    )
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const block = entry.target as HTMLElement
        if (block.dataset.reveal === 'pending') block.dataset.reveal = 'visible'
        observer.unobserve(block)
      }
    })

    // Baca posisi sekaligus sebelum menulis perubahan tampilan.
    const below = Array.from(blocks).filter(block => block.getBoundingClientRect().top >= innerHeight)
    for (const block of below) {
      block.dataset.reveal = 'pending'
      observer.observe(block)
    }

    // Fokus keyboard tidak boleh menunggu animasi masuk.
    function showFocus(event: FocusEvent) {
      if (!(event.target instanceof Element)) return
      const block = event.target.closest<HTMLElement>('[data-reveal]')
      if (!block) return
      observer.unobserve(block)
      delete block.dataset.reveal
    }
    function showAll() {
      observer.disconnect()
      for (const block of below) delete block.dataset.reveal
    }
    page.addEventListener('focusin', showFocus)
    preference.addEventListener('change', showAll)
    return () => {
      showAll()
      page.removeEventListener('focusin', showFocus)
      preference.removeEventListener('change', showAll)
    }
  }, [enabled])

  return root
}
