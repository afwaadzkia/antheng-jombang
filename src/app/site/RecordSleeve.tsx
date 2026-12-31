import { useLayoutEffect, type RefObject } from 'react'
import { IconArrowUpRight } from '@tabler/icons-react'
import { areas } from './areas.ts'
import '../../styles/record.css'

// Posisi diukur dari akhir perjalanan. Gulir biasa tetap mengatur seluruh urutan.
function part(t: number, start: number, end: number) {
  const x = Math.min(1, Math.max(0, (t - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

function SleeveArt() {
  return <>
    <div className="press-photos">
      {areas.slice(0, 4).map(area => <a key={area.id} className="print" href={'#kondisi/' + area.id}
        aria-label={'Lihat ' + area.name} title={area.name}>
        <img src={area.image} srcSet={area.small + ' 640w, ' + area.image + ' 960w'}
          sizes="(max-width: 640px) 81vw, (max-width: 1000px) 46vw, 34vw" alt="" decoding="async" fetchPriority="low" />
        <IconArrowUpRight aria-hidden="true" />
      </a>)}
    </div>
    <div className="press-title">
      <svg viewBox="0 0 384 112" className="press-type" fill="currentColor" aria-hidden="true">
        <path d="M1 106V6H27L52 55V6H76V106H51L25 55V106Z" />
        <path d="M159 43H132V37C132 23 109 22 109 38V75C109 91 133 90 133 75V69H119V50H159V106H140L138 99Q131 108 115 108Q82 108 82 74V40Q82 4 121 4Q159 4 159 38Z" />
        <path fillRule="evenodd" d="M281 106V6H319Q351 6 351 40Q351 74 320 74H308V106ZM308 28V52H315Q325 52 325 40Q325 28 315 28Z" />
        <path d="M357 6H383V106H357Z" />
      </svg>
      <a className="press-record" href={'#kondisi/' + areas[4]!.id} aria-label={'Lihat ' + areas[4]!.name} title={areas[4]!.name}>
        <div className="vinyl"><i /></div>
        <div className="record-label">
          <img alt="" src={areas[4]!.image} srcSet={areas[4]!.small + ' 640w, ' + areas[4]!.image + ' 960w'}
            sizes="(max-width: 640px) 81vw, (max-width: 1000px) 46vw, 34vw" decoding="async" fetchPriority="low" />
        </div>
        <svg className="record-lines" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="M-4 43Q-1 17 22 4 M1 13Q7 5 16 1 M104 56Q99 85 76 97 M97 86Q90 96 81 100" />
        </svg>
      </a>
      <span className="press-script" aria-hidden="true">bareng?
        <svg viewBox="0 0 286 50" fill="none" stroke="currentColor" strokeLinecap="round">
          <path pathLength="1" d="M5 36Q80 6 277 9Q133 16 89 44"/>
        </svg>
      </span>
      <svg viewBox="0 0 384 112" className="press-stars" fill="currentColor" aria-hidden="true">
        <path d="M23 -42Q24 -26 39 -24Q25 -23 23 -7Q21 -23 8 -24Q22 -26 23 -42 M44 -53Q44 -44 52 -44Q44 -43 44 -35Q43 -43 36 -44Q43 -45 44 -53"/>
        <path d="M364 116Q366 138 384 138Q367 139 364 158Q363 139 343 138Q362 136 364 116"/>
      </svg>
    </div>
  </>
}

type ElementRef = RefObject<HTMLDivElement | null>

export default function RecordSleeve({ scene, stage, track }: { scene: ElementRef; stage: ElementRef; track: ElementRef }) {
  useLayoutEffect(() => {
    if (!scene.current || !track.current || !stage.current) return
    const finalRoom = scene.current
    const section = track.current!
    const screen = stage.current!
    const canMove = matchMedia('(prefers-reduced-motion: no-preference)')
    const style = screen.style
    let frame = 0
    let visible = false
    let last = -1
    let top = 0
    let height = 0
    let travel = 0
    let width = 0
    let diameter = 0
    function restore() {
      finalRoom.inert = false
      finalRoom.removeAttribute('data-iris')
      finalRoom.style.removeProperty('--lens')
      finalRoom.style.removeProperty('--lift')
      finalRoom.style.removeProperty('--hud')
      finalRoom.style.removeProperty('--room')
      finalRoom.style.removeProperty('--zoom')
    }
    function leave() {
      cancelAnimationFrame(frame)
      frame = 0
      screen.removeAttribute('data-shown')
      finalRoom.removeAttribute('data-sleeve')
      restore()
    }
    function paint() {
      frame = 0
      if (!travel) return
      const distance = top - section.getBoundingClientRect().top
      // Toleransi pembulatan piksel agar tombol terakhir tetap bisa ditekan.
      const t = distance >= travel + height ? 0 : Math.max(0, Math.min(1, (distance - 3) / (travel - 3)))
      if (last === t) return
      if (last < 0 || (last < .73) !== (t < .73)) screen.inert = t < .73
      last = t
      if (screen.dataset.shown !== String(t > 0)) screen.dataset.shown = String(t > 0)
      // Siapkan piringan di balik ruang terakhir sebelum gerakan pertama.
      finalRoom.toggleAttribute('data-sleeve', t < .29)
      const close = part(t, .02, .32)
      const settle = part(t, .29, .68)
      const size = Math.min(width * .86, height * .74) * (1 - settle) + diameter * settle
      const lens = size * .41
      const initial = Math.hypot(width, height) * 1.015
      const label = lens + (initial - lens) * (1 - close) ** 2
      // Pertahankan kamera aktif dalam lingkaran sampai label piringan mengambil alih.
      if (t > 0 && !finalRoom.inert) finalRoom.inert = true
      if (t === 0) restore()
      else if (t < .29) {
        // Pastikan kedua sisi kanvas menutupi lingkaran saat layar tegak maupun mendatar.
        const scale = Math.min(1, (label + 2) / Math.min(width, height))
        if (!finalRoom.hasAttribute('data-iris')) finalRoom.dataset.iris = ''
        finalRoom.style.setProperty('--lens', label / (2 * scale) + 'px')
        finalRoom.style.setProperty('--lift', distance + 'px')
        finalRoom.style.setProperty('--hud', String(1 - part(t, 0, .09)))
        finalRoom.style.setProperty('--room', String(1 - part(t, .245, .29)))
        finalRoom.style.setProperty('--zoom', String(scale))
      } else if (finalRoom.hasAttribute('data-iris')) finalRoom.removeAttribute('data-iris')
      style.setProperty('--disc', String(size / diameter))
      style.setProperty('--photo', String(part(t, .18, .24)))
      style.setProperty('--label', String(label / Math.max(width, height)))
      style.setProperty('--tilt', (part(t, .25, .98) * 360 - 360) + 'deg')
      style.setProperty('--spin', String(part(t, .17, .27) * (1 - part(t, .4, .53))))
      style.setProperty('--seat', String(settle))
      style.setProperty('--sleeve', String(part(t, .27, .67)))
      style.setProperty('--left', String(part(t, .42, .68)))
      style.setProperty('--right', String(part(t, .47, .73)))
      style.setProperty('--script', String(part(t, .62, .86)))
      style.setProperty('--flourish', String(part(t, .81, .99)))
    }
    function request() { frame ||= requestAnimationFrame(paint) }
    function measure() {
      if (!visible) return
      last = -1
      top = parseFloat(getComputedStyle(screen).top)
      height = screen.offsetHeight
      width = screen.offsetWidth
      travel = section.offsetHeight - height
      diameter = screen.querySelector<HTMLElement>('.press-record')?.offsetWidth ?? 1
      if (!height || !canMove.matches) {
        travel = 0
        leave()
        return
      }
      request()
    }
    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener('scroll', request)
      visible = !!entry?.isIntersecting
      if (visible) {
        measure()
        window.addEventListener('scroll', request, { passive: true })
      } else leave()
    })
    observer.observe(section)
    window.addEventListener('resize', measure)
    canMove.addEventListener('change', measure)
    return () => {
      leave()
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', request)
      canMove.removeEventListener('change', measure)
    }
  }, [scene, stage, track])

  return <SleeveArt />
}
