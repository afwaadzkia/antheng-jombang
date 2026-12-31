import { useEffect, useRef } from 'react'

/** Putar ulang judul saat kembali dari bagian sebelumnya. Konten lain cukup sekali. */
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
        const block = entry.target as HTMLElement
        if (block.dataset.appear === 'type') {
          if (!entry.isIntersecting && entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? innerHeight)) {
            block.dataset.reveal = 'pending'
          } else if (entry.isIntersecting && (entry.intersectionRatio >= .45 ||
            entry.boundingClientRect.height > innerHeight)) block.dataset.reveal = 'visible'
          continue
        }
        if (!entry.isIntersecting) continue
        if (block.dataset.reveal === 'pending') block.dataset.reveal = 'visible'
        observer.unobserve(block)
      }
    }, { threshold: [0, .45] })

    // Baca posisi sekaligus sebelum menulis perubahan tampilan.
    const observed = Array.from(blocks).filter(block =>
      block.dataset.appear === 'type' || block.getBoundingClientRect().top >= innerHeight)
    for (const block of observed) {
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
      for (const block of observed) delete block.dataset.reveal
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
