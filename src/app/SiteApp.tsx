import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  IconArrowLeft, IconArrowRight, IconArrowUp, IconArrowUpRight,
  IconArmchair2, IconBox, IconBrandInstagram, IconMapPin, IconMessageCircle,
  IconMoon, IconReceipt, IconSun,
} from '@tabler/icons-react'
import { address, instagram, mapUrl } from '../content/site.ts'
import { Band, Status, useBoard } from './site/ConditionsPanel.tsx'
import { rankedAreas } from './site/conditions.ts'
import { useNear } from './site/use-near.ts'
import { useSectionReveal } from './use-section-reveal.ts'
import type { SeatFilters } from './site/seat-options.ts'
import { Contact, Copy, Dialog, external, Share } from './site/Details.tsx'
import { areas, type Area } from './site/areas.ts'
import logo from '../assets/site/ringan/logo.png'
import windowPreview from '../assets/site/ringan/jendela.webp'
import evening from '../assets/site/hd/Malam2304.webp'
import '../styles/base.css'
import '../styles/site.css'
import { Explorer } from '../features/visit/Explorer.tsx'
import { stopIds } from '../features/tour/path.ts'
import { draftHash, initialPlan, readDraft, readPlan, type Draft } from '../domain/plan.ts'
import Cover from './site/Cover.tsx'
import { Lettering, SeatTitle, WordTitle } from './site/Lettering.tsx'
import { Ink } from './site/Ink.tsx'
import Journey from './site/Journey.tsx'
import Roastery from './site/Roastery.tsx'
import MenuBook from './site/MenuBook.tsx'
import LocationMap from './site/LocationMap.tsx'

import '../styles/walk.css'
import '../styles/sela.css'
import '../styles/conditions.css'
import '../styles/studio.css'
import '../styles/roast.css'
import '../styles/scroll.css'
import '../styles/ink.css'
import '../styles/navigation.css'

const unavailable = () => ({
  default: () => <p className="sheet-content" role="alert">Belum bisa dimuat. <button className="inline-action" onClick={() => location.reload()}>Muat ulang</button></p>,
})
const PlanSheet = lazy(() => import('./site/PlanSheet.tsx').catch(unavailable))
const SeatFinder = lazy(() => import('./site/SeatFinder.tsx').catch(unavailable))
const MenuNotes = lazy(() => import('./site/MenuNotes.tsx').catch(unavailable))
const Credits = lazy(() => import('./site/Credits.tsx').catch(unavailable))
const sections = [
  ['beranda', 'Beranda'], ['tur', 'Lihat tempat'], ['area', 'Area'], ['menu', 'Buku menu'], ['tentang', 'Tentang'], ['lokasi', 'Lokasi'],
] as const
type ConditionPanel = { type: 'conditions'; filters?: SeatFilters }
type Inquiry = { area?: string; count?: number }
type Panel =
  | { type: 'model'; group?: string }
  | { type: 'contact'; area?: string; menu?: string; count?: number }
  | { type: 'plan'; invalid?: boolean; suggestion?: boolean; shared?: Draft; even?: boolean }
  | { type: 'area'; area: Area; origin?: HTMLAnchorElement; list?: ConditionPanel }
  | { type: 'credits' }
  | ConditionPanel
  | { type: 'catalog'; review?: boolean }
type Show = (panel: Panel) => void

function Brand() {
  return (
    <a className="brand" href="#beranda" aria-label="Antheng Jombang, beranda">
      <img src={logo} alt="Antheng Jombang" />
    </a>
  )
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <img src={logo} alt="" width="384" height="384" draggable={false} />
    </span>
  )
}

function Header({ show }: { show: Show }) {
  const [expanded, setExpanded] = useState(false)
  const [active, setActive] = useState<string>('beranda')
  const toggle = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  const open = (type: 'conditions' | 'catalog' | 'plan') => {
    if (expanded) {
      // Kembalikan fokus ke pemicu yang tetap terlihat setelah panel ditutup.
      toggle.current?.focus({ preventScroll: true })
      setExpanded(false)
    }
    show({ type })
  }
  useEffect(() => {
    const blocks = sections.map(([id]) => document.getElementById(id)!)
    let frame = 0
    let last = ''
    const update = () => {
      frame = 0
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
      const current = blocks.findLast(block => block.getBoundingClientRect().top <= innerHeight * 0.36)
      const section = end ? 'lokasi' : current?.id ?? 'beranda'
      header.current?.classList.toggle('scrolled', scrollY > 24)
      if (last !== section) {
        last = section
        setActive(section)
      }
    }
    const schedule = () => { frame ||= requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
  useEffect(() => {
    if (!expanded) return
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setExpanded(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false)
        toggle.current?.focus()
      }
    }
    const desktop = matchMedia('(min-width: 851px)')
    const collapse = () => setExpanded(false)
    desktop.addEventListener('change', collapse)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      desktop.removeEventListener('change', collapse)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [expanded])

  return (
    <header className="topbar" ref={header} onClick={e => {
      if ((e.target as Element).closest('a')) setExpanded(false)
    }}>
      <Band top />
      {expanded && <button className="nav-curtain" aria-label="Tutup panel navigasi" tabIndex={-1}
        onClick={() => { setExpanded(false); toggle.current?.focus() }} />}
      <div className="frame bar-inner">
        <button className="menu-toggle" aria-controls="main-links" aria-expanded={expanded}
          aria-label={expanded ? 'Tutup navigasi' : 'Buka navigasi'} ref={toggle} onClick={() => setExpanded(!expanded)}>
          <span aria-hidden="true" />
        </button>
        <nav id="main-links" aria-label="Utama" className={expanded ? 'expanded' : ''}>
          <div className="nav-sections">
            {sections.map(([id, name]) => <a key={id} href={'#' + id} aria-current={id === active ? 'location' : undefined}>
              {id === 'tur' && <IconBox aria-hidden="true" />}
              <span>{name}<Ink name="sweep" /></span>
            </a>)}
          </div>
          {expanded && <>
            <BrandMark />
            <div className="nav-tools">
              <button onClick={() => open('conditions')} aria-haspopup="dialog"><IconArmchair2 aria-hidden="true" /> Kondisi tempat</button>
              <button onClick={() => open('plan')} aria-haspopup="dialog"><IconReceipt aria-hidden="true" /> Patungan</button>
            </div>
          </>}
        </nav>
        <Brand />
        <div className="bar-actions">
          <button className="nav-condition" onClick={() => open('conditions')} aria-haspopup="dialog">
            <IconArmchair2 aria-hidden="true" /> Kondisi<span> tempat</span>
          </button>
          <button className="ask" onClick={() => open('catalog')} aria-haspopup="dialog">
            Lihat menu <IconArrowUpRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}

function Gallery({ show }: { show: Show }) {
  const rail = useRef<HTMLDivElement>(null)
  const nearby = useNear(rail, 220, { delay: 55 })
  const move = (way: number) => {
    const list = rail.current!
    const first = list.children[0] as HTMLElement
    const next = list.children[1] as HTMLElement
    const step = next.offsetLeft - first.offsetLeft
    const last = list.scrollWidth - list.clientWidth
    const target = way < 0 && list.scrollLeft < 2 ? last
      : way > 0 && list.scrollLeft >= last - 2 ? 0
      : list.scrollLeft + way * step
    list.scrollTo({ left: target })
  }
  return (
    <section className="frame block" id="area" aria-labelledby="area-title">
      <div className="gallery-head">
        <SeatTitle />
        <div className="arrows" data-appear="links">
          <button className="round" onClick={() => move(-1)} aria-label="Area sebelumnya"><IconArrowLeft /></button>
          <button className="round" onClick={() => move(1)} aria-label="Area berikutnya"><IconArrowRight /></button>
        </div>
      </div>
      <div className="gallery" ref={rail}>
        {[areas[4]!, ...areas.slice(0, 4)].map(a => <button key={a.name} className="place" data-appear="place" aria-label={a.name} onPointerMove={e => {
          if (e.pointerType !== 'mouse') return
          const box = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--lean', ((e.clientX - box.left) / box.width - .5) * 6 + 'deg')
        }} onClick={() => show({ type: 'area', area: a })}>
          <div className="place-image"><img src={nearby ? a.image : undefined}
            srcSet={nearby ? a.small + ' 640w, ' + a.image + ' 960w' : undefined}
            sizes="(max-width: 640px) 81vw, (max-width: 1000px) 46vw, 34vw" width="960" height="720" alt="" loading="lazy" decoding="async" /><Status id={a.id} /></div>
          <span>{a.name}<IconArrowUpRight /></span>
        </button>)}
      </div>
      <div className="tour-options" data-appear="links">
        <button onClick={() => show({ type: 'conditions' })} aria-haspopup="dialog"><IconArmchair2 aria-hidden="true" /> Cek kondisi</button>
        <a href="#jelajah/denah">Jelajahi sendiri <IconArrowUpRight /></a>
      </div>
    </section>
  )
}

function About() {
  const photo = useRef<HTMLDivElement>(null)
  const visible = useNear(photo, 60, { delay: 55 })
  return (
    <section className="frame block about" id="tentang" aria-labelledby="about-title">
      <div className="about-photo" ref={photo} data-appear="image">
        <img src={visible ? windowPreview : undefined} width="1152" height="864" loading="lazy" decoding="async"
          alt="Ilustrasi bangku kayu dekat jendela di Antheng Jombang" />
      </div>
      <div>
        <h2 id="about-title" data-appear="type"><Lettering>Tentang Antheng</Lettering>{' '}
          <em className="hand">Jombang<Ink name="sweep" /></em>
        </h2>
        <h3 data-appear>Visi</h3>
        <p data-appear>Menjadi tempat ngopi pilihan dengan sajian yang enak dan suasana <span className="marked">sehangat kampung halaman.</span></p>
        <h3 data-appear>Misi</h3>
        <p data-appear>Menjaga cita rasa setiap sajian dan melayani tamu dengan ramah dan cepat. Warung juga perlu bersih dan nyaman agar warga sekitar <span className="marked">betah duduk dan mengobrol.</span></p>
        <p className="about-source" data-appear>Dirangkum dari <a href="https://anthengwarkop.vercel.app/bantuan.html" {...external}>profil Antheng Tambak Beras <IconArrowUpRight /></a></p>
      </div>
    </section>
  )
}

function Location() {
  return (
    <section className="frame block split visit" id="lokasi" aria-labelledby="visit-title">
      <div>
        <WordTitle id="visit-title" mark="route">Lokasi</WordTitle>
        <address data-appear><IconMapPin />{address}</address>
        <p data-appear>Posisi pintu masuk di peta masih perkiraan.</p>
        <div className="button-row" data-appear="links">
          <a className="pill" href={mapUrl} {...external} aria-label="Buka Google Maps">
            <span><span className="map-prefix">Buka </span>Google Maps</span> <IconArrowUpRight />
          </a>
          <Copy value={address} label="Salin alamat" />
        </div>
      </div>
      <LocationMap />
    </section>
  )
}

function Footer({ show }: { show: Show }) {
  return (
    <footer className="foot">
      <div className="foot-inner">
        <div className="foot-top">
          <p className="sign-off" data-appear="type"><span className="hand">Sampai ketemu!</span><Ink name="heart" /></p>
          <nav aria-label="Pintasan" data-appear="links">
            <button onClick={() => show({ type: 'conditions' })} aria-haspopup="dialog">Kondisi tempat</button>
            <button onClick={() => show({ type: 'plan' })} aria-haspopup="dialog">Patungan</button>
            <a href="#menu">Buku menu</a>
            <a href={instagram} {...external} aria-label="Instagram @warkopantheng.jbg">
              <IconBrandInstagram aria-hidden="true" /> <span>Instagram</span><IconArrowUpRight aria-hidden="true" />
            </a>
          </nav>
          <a className="foot-up" href="#beranda" aria-label="Kembali ke atas"><IconArrowUp aria-hidden="true" /></a>
        </div>
        <div className="foot-art" data-appear="mark" aria-hidden="true">
          <svg className="foot-name" viewBox="0 0 980 274" focusable="false">
            <text x="-5" y="199" textLength="977" lengthAdjust="spacingAndGlyphs">antheng.</text>
          </svg>
          <BrandMark />
        </div>
        <div className="foot-bottom" data-appear="links">
          <small>© {new Date().getFullYear()} Antheng Jombang</small>
          <a href={mapUrl} {...external}><IconMapPin aria-hidden="true" /> {address} <IconArrowUpRight aria-hidden="true" /></a>
          <button onClick={() => show({ type: 'credits' })} aria-haspopup="dialog">Kredit gambar dan 3D</button>
        </div>
      </div>
    </footer>
  )
}

function AreaDetails({ area, list, show, plan, ask, count }: {
  area: Area; list?: ConditionPanel; count?: number; show: Show; plan: () => void; ask: (area?: string) => void
}) {
  const [night, setNight] = useState(false)
  const [side, setSide] = useState(false)
  const { reports } = useBoard()
  const status = reports[area.id]?.status
  const blocked = status === 'full' || status === 'closed'
  const alternative = status !== 'open' && rankedAreas(areas, reports).find(a => reports[a.id]?.status === 'open')
  return (
    <>
      <div className="place-photo">
        <img key={String(night || side)} src={side ? area.other : night ? evening : area.large}
          srcSet={side || night ? undefined : area.small + ' 640w, ' + area.image + ' 960w, ' + area.large + ' 2304w'}
          sizes="(max-width: 708px) calc(100vw - 28px), 680px"
          alt={side ? (area.id === 'selasar' ? 'Meja roster dan bangku logam di sisi halaman' : 'Deretan bangku kayu di dekat jendela') : night ? 'Suasana halaman pada malam hari' : area.alt} />
        {area.other && <button className="pill" onClick={() => setSide(!side)}>
          {area.id === 'selasar' ? (side ? 'Lihat selasar' : 'Lihat meja di tepi halaman') : (side ? 'Lihat rak album' : 'Lihat sisi jendela')} <IconArrowRight />
        </button>}
        {area.group === 'area-a' && <button className="pill" onClick={() => setNight(!night)}>
          {night ? <><IconSun /> Lihat saat siang</> : <><IconMoon /> Lihat saat malam</>}
        </button>}
      </div>
      <div className="sheet-content">
        <button type="button" className="area-conditions" onClick={() => show(list ?? { type: 'conditions' })}>
          <Status id={area.id} time /> <span>Lihat area lain</span>
        </button>
        <p>{area.text}</p>
        <div className="button-row">
          {alternative && <button className="pill" onClick={() => show({ type: 'area', area: alternative, list })}>
            {alternative.name} longgar <IconArrowRight aria-hidden="true" />
          </button>}
          <button className={alternative || blocked ? 'inline-action' : 'pill'} onClick={plan}>{count ? 'Lanjut patungan' : 'Hitung patungan'} <IconArrowUpRight aria-hidden="true" /></button>
          <a className="inline-action" href={'#jelajah/' + area.id}><IconBox /> Lihat dalam 3D</a>
          <button className="inline-action" onClick={() => ask(blocked ? undefined : area.name)}>
            <IconMessageCircle aria-hidden="true" /> {blocked ? 'Tanya area lain' : 'Tanya tempat'}
          </button>
          <Share link={new URL('#kondisi/' + area.id, location.href).href} text={'Cek ' + area.name.toLowerCase() + ' di Antheng Jombang'} />
        </div>
      </div>
    </>
  )
}

const hash = () => window.location.hash.slice(1)
const ids = areas.map(a => a.id)
const draftKey = 'antheng-patungan-v2'
function restoreDraft(): Draft {
  try {
    const saved = readDraft(sessionStorage.getItem(draftKey) ?? '', ids)
    if (saved) return saved
  } catch { /* Mode privat tetap bisa memakai catatan di memori. */ }
  return { plan: { ...initialPlan, people: 1 }, notes: new Map() }
}

function invitation(): { panel: Panel | null; plan: Draft['plan'] } {
  if (hash() === 'kondisi' || hash().startsWith('kondisi/')) {
    const area = areas.find(a => hash() === 'kondisi/' + a.id)
    return { panel: area ? { type: 'area', area } : { type: 'conditions' }, plan: initialPlan }
  }
  if (!location.hash.startsWith('#ngopi/')) return { panel: null, plan: initialPlan }
  const shared = readDraft(location.hash, ids)
  if (shared) return { panel: { type: 'plan', shared }, plan: shared.plan }
  const plan = readPlan(location.hash, ids)
  return { panel: { type: 'plan', suggestion: true, invalid: !plan }, plan: plan ?? initialPlan }
}

export default function SiteApp() {
  const { ribbon } = useBoard()
  const [draft, setDraft] = useState(restoreDraft)
  const [start] = useState(invitation)
  const [plan, changePlan] = useState(start.plan)
  const [panel, show] = useState<Panel | null>(start.panel)
  // Tanya tempat adalah satu langkah dalam panel. Jangan bongkar daftar, foto atau patungan di bawahnya.
  const [question, setQuestion] = useState<Inquiry>()
  const ask = (area?: string, count = draft.notes.size ? draft.plan.people : undefined) => {
    history.pushState({ ...history.state, anthengQuestion: true }, '')
    setQuestion({ area, count })
  }
  const previousPanel = useRef<Panel | null>(null)
  const returnToAlbum = useRef<{ route: string; y: number; link: HTMLAnchorElement } | null>(null)
  const hasNotes = draft.notes.size > 0
  const reviewing = hasNotes && panel?.type === 'plan' && !panel.shared && !panel.suggestion
  const activePlan = reviewing ? draft.plan : plan
  const editPlan = (next: Draft['plan']) => {
    if (reviewing) setDraft({ ...draft, plan: next })
    else changePlan(next)
  }
  useEffect(() => {
    try {
      if (draft.notes.size) sessionStorage.setItem(draftKey, draftHash(draft))
      else sessionStorage.removeItem(draftKey)
    } catch { /* Penyimpanan peramban bersifat opsional. */ }
  }, [draft])
  const [route, setRoute] = useState(hash)
  const root = useSectionReveal()
  const exploring = route.startsWith('jelajah/')
  // Tautan lama tetap menuju area yang sama dengan laporan staf saat ini.
  const destination = route.replace(/^jelajah\/(?:suasana\/)?/, '')
  useEffect(() => {
    const sync = () => {
      setQuestion(undefined)
      if (previousPanel.current && !hash().startsWith('jelajah/')) show(previousPanel.current)
      else {
        const next = invitation()
        if (next.panel) changePlan(next.plan)
        show(next.panel)
      }
      previousPanel.current = null
      setRoute(hash())
    }
    const dismiss = () => setQuestion(undefined)
    window.addEventListener('popstate', dismiss)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', dismiss)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  useLayoutEffect(() => {
    if (exploring) return
    const album = returnToAlbum.current
    if (album && route === album.route) {
      returnToAlbum.current = null
      window.scrollTo({ top: album.y, behavior: 'instant' })
      album.link.focus({ preventScroll: true })
      return
    }
    if (route === 'album' && !document.getElementById('album')?.offsetHeight) {
      document.getElementById('area')?.scrollIntoView({ behavior: 'instant' })
    } else if (!scrollY || route === 'tur' || route === 'beranda') {
      document.getElementById(route || 'beranda')?.scrollIntoView({ behavior: 'instant' })
    }
  }, [route, exploring])

  const clearInvite = () => {
    if (!route.startsWith('ngopi/') && route !== 'kondisi' && !route.startsWith('kondisi/')) return
    returnToAlbum.current = null
    history.replaceState(null, '', location.pathname + location.search)
    setRoute('')
  }

  const exitWalk = () => {
    if (history.state?.anthengWalk) return history.back()
    history.replaceState(null, '', '#beranda')
    setRoute('beranda')
  }
  const title = panel?.type === 'plan' ? 'Patungan' : panel?.type === 'conditions' ? 'Kondisi tempat' : panel?.type === 'area' ? panel.area.name : panel?.type === 'catalog' ? (panel.review ? 'Hitung patungan' : 'Semua menu')
    : panel?.type === 'credits' ? 'Kredit gambar dan 3D' : panel?.type === 'contact' && panel.menu ? 'Tanya menu' : 'Tanya tempat'
  return (
    <div ref={root} className={ribbon ? 'has-ribbon' : undefined} onClick={e => {
      // Simpan posisi baca untuk tombol kembali dan tombol Esc di ruang 3D.
      if (e.defaultPrevented || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#jelajah/"], .record-stage a')
      if (!a) return
      if (a.hash.startsWith('#kondisi/')) {
        const area = areas.find(item => '#kondisi/' + item.id === a.hash)
        if (!area) return
        e.preventDefault()
        returnToAlbum.current = { route: hash(), y: scrollY, link: a }
        history.pushState({ anthengPhoto: true }, '', a.hash)
        show({ type: 'area', area, origin: a })
        setRoute(hash())
        return
      }
      e.preventDefault()
      previousPanel.current = panel?.type === 'plan' || panel?.type === 'conditions' || panel?.type === 'area' ? panel : null
      if (panel?.type === 'plan') editPlan({ ...activePlan, area: a.hash.slice('#jelajah/'.length) })
      history.pushState({ anthengWalk: true }, '', a.hash)
      show(null)
      setRoute(hash())
    }}>
      <a href="#konten" className="skip">Ke konten utama</a>
      <Header show={show} />
      <main id="konten">
        <Roastery exploring={exploring} plan={() => show({ type: 'plan' })} hasNotes={hasNotes}
          ask={() => show({ type: 'contact', count: hasNotes ? draft.plan.people : undefined })} conditions={() => show({ type: 'conditions' })} />
        <div id="tur">
          <Journey exploring={exploring} expanded={panel?.type === 'model'} initial={panel?.type === 'model' ? panel.group : undefined}
            expand={group => show({ type: 'model', group })} close={() => show(null)}
            conditions={() => show({ type: 'conditions' })} ask={area => show({ type: 'contact', area })} />
        </div>
        <Gallery show={show} />
        <Cover />
        <MenuBook browse={() => show({ type: 'catalog' })} ask={menu => show({ type: 'contact', menu })} />
        <About />
        <Location />
      </main>
      <Footer show={show} />
      {exploring && <Explorer key={route} initial={stopIds.find(id => id === destination) ?? 'pintu'}
        mapFirst={destination === 'denah'} onExit={exitWalk} />}
      {panel && panel.type !== 'model' && <Dialog key={panel.type === 'area' ? panel.area.id : panel.type}
        origin={panel.type === 'area' ? panel.origin : undefined} type={panel.type} title={title}
        question={question} close={() => {
        if (question) return history.state?.anthengQuestion ? history.back() : setQuestion(undefined)
        if (panel.type === 'area' && panel.list) return show(panel.list)
        if (history.state?.anthengPhoto && returnToAlbum.current) return history.back()
        clearInvite()
        show(null)
      }}>
        <Suspense fallback={<p className="sheet-content" role="status">Sebentar…</p>}>
          {panel.type === 'plan' &&
            <PlanSheet even={!!panel.even} switchSplit={() => show({ ...panel, even: !panel.even })}
              plan={activePlan} change={editPlan} invalid={!!panel.invalid && plan === initialPlan}
              items={reviewing ? draft : panel.shared} saved={hasNotes ? draft : undefined} reviewing={reviewing}
              toggle={() => {
                if (reviewing) changePlan(draft.plan)
                clearInvite()
                show({ type: 'plan', suggestion: reviewing })
              }}
              ask={area => ask(area, activePlan.people)}
              edit={next => {
                clearInvite()
                setDraft(next)
                show({ type: 'catalog', review: true })
              }} />}
          {panel.type === 'conditions' && <SeatFinder key={route} initial={panel.filters} ask={ask}
            choose={(area, filters) => show({ type: 'area', area, list: { type: 'conditions', filters } })} />}
          {panel.type === 'area' && <AreaDetails area={panel.area} list={panel.list} ask={ask} show={show} count={hasNotes ? draft.plan.people : undefined} plan={() => {
            if (hasNotes) setDraft({ ...draft, plan: { ...draft.plan, area: panel.area.id } })
            else changePlan(current => ({ ...current, area: panel.area.id }))
            show({ type: 'plan' })
          }} />}
          {panel.type === 'contact' && <Contact area={panel.area} menu={panel.menu} count={panel.count} />}
          {panel.type === 'catalog' && <MenuNotes draft={draft} update={setDraft}
            plan={suggestion => {
              if (hasNotes && suggestion) changePlan(draft.plan)
              show({ type: 'plan', suggestion })
            }} review={!!panel.review} setReview={review => show({ type: 'catalog', review })} />}
          {panel.type === 'credits' && <Credits />}
        </Suspense>
      </Dialog>}
    </div>
  )
}
