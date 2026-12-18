import { useEffect, useLayoutEffect, useRef } from 'react'
import { PROFILE } from '../data'
import { gsap, prefersReducedMotion } from '../motion'
import { Arrow, SplitWords } from './ui'

export const DISPLAY_FONT = 'italic 400 100px "Playfair Display"'

// Size a single-line heading so it spans its container edge to edge.
export function useFitText(ref) {
  useLayoutEffect(() => {
    const el = ref.current
    const fit = () => {
      el.style.fontSize = '100px'
      const w = el.getBoundingClientRect().width
      const avail = el.parentElement.clientWidth
      el.style.fontSize = `${(100 * avail) / w}px`
    }
    fit()
    // A freshly loaded font is applied on the next layout pass, so refit a
    // frame later. fonts.ready can resolve before the face is even requested,
    // hence the explicit load.
    let raf = 0
    const refit = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    }
    document.fonts?.load(DISPLAY_FONT).then(refit, () => {})
    document.fonts?.addEventListener?.('loadingdone', refit)
    const ro = new ResizeObserver(refit)
    ro.observe(el.parentElement)
    return () => {
      cancelAnimationFrame(raf)
      document.fonts?.removeEventListener?.('loadingdone', refit)
      ro.disconnect()
    }
  }, [ref])
}

const NAME = PROFILE.name.split('')

// Words grouped by the line they wrapped onto: { top, height, words }.
function linesOf(copy) {
  const lines = []
  const origin = copy.getBoundingClientRect().top
  for (const mask of copy.querySelectorAll('.mask')) {
    const r = mask.getBoundingClientRect()
    const top = r.top - origin
    let line = lines[lines.length - 1]
    if (!line || Math.abs(line.top - top) > 4) lines.push((line = { top, height: r.height, words: [] }))
    line.words.push(mask.firstElementChild)
  }
  return lines
}

// Light sweeps along the copy, one line after another: each line has its own
// soft-edged mask, opened from left to right by --l0, --l1, ...
function sweep(tl, copy, at) {
  const lines = linesOf(copy)
  const mask = {
    image: lines.map((_, i) => `linear-gradient(90deg, #000 calc(var(--l${i}) - 28%), transparent var(--l${i}))`).join(','),
    size: lines.map((l) => `100% ${Math.ceil(l.height) + 2}px`).join(','),
    position: lines.map((l) => `0 ${Math.floor(l.top)}px`).join(','),
    repeat: 'no-repeat',
  }
  const on = { autoAlpha: 1 }
  const off = {}
  for (const [k, v] of Object.entries(mask)) {
    const key = k[0].toUpperCase() + k.slice(1)
    on[`mask${key}`] = on[`webkitMask${key}`] = v
    off[`mask${key}`] = off[`webkitMask${key}`] = ''
  }
  lines.forEach((_, i) => (on[`--l${i}`] = '0%'))
  tl.set(copy, on, at)
  lines.forEach((line, i) => {
    const t = at + i * 0.34
    tl.to(copy, { [`--l${i}`]: '128%', duration: 1.15, ease: 'power2.inOut' }, t)
    tl.fromTo(line.words, { color: '#fff', x: 14 }, { x: 0, duration: 1.3, ease: 'power3.out' }, t)
    // ...and the words cool from white to their own shade once it has passed.
    tl.to(line.words, { color: 'rgba(242, 240, 236, 0.88)', duration: 0.9, clearProps: 'color,transform' }, t + 0.9)
  })
  const end = at + (lines.length - 1) * 0.34
  tl.set(copy, off, end + 1.2)
  return end
}

// The opening runs in order: the portrait forms, the signature is written,
// then (`opened`) the name takes its place, followed by the copy and the button,
// each in its own way, and last (`onSettled`) the header.
export default function Hero({ intro, opened, onSettled }) {
  const root = useRef(null)
  const name = useRef(null)
  useFitText(name)

  // Hidden until then. The letters hide through `filter`, because scrolling
  // away fades them with `opacity`.
  useLayoutEffect(() => {
    const q = gsap.utils.selector(root)
    gsap.set(q('.hero__char'), { filter: 'blur(0px) opacity(0)' })
    const rest = q('.hero__intro, .hero__cta')
    if (intro || prefersReducedMotion()) {
      gsap.set(rest, { autoAlpha: 0 })
      return
    }
    // While the loader covers the page, they wait in the effects they will
    // arrive with: drawing those for the first time can drop frames.
    const edge = 'linear-gradient(90deg, #000 40%, transparent 70%)'
    gsap.set(rest[0], { autoAlpha: 1, maskImage: edge, webkitMaskImage: edge })
    gsap.set(rest[1], { autoAlpha: 1, scale: 0.6, force3D: true })
    return () => {
      gsap.set(rest, { autoAlpha: 0, clearProps: 'maskImage,webkitMaskImage,transform' })
    }
  }, [intro])

  useEffect(() => {
    if (!intro) return
    const ctx = gsap.context(() => {
      // The hero copy is pinned to the bottom of the screen, so it has to
      // leave as the page scrolls on.
      const away = { trigger: root.current, start: 'top top', end: 'bottom top' }

      if (prefersReducedMotion()) {
        gsap.to('.hero__bottom', { autoAlpha: 0, ease: 'none', scrollTrigger: { ...away, scrub: true } })
        return
      }

      // Scrolling away: while the portrait bursts into pixels, the name sinks
      // down out of view and its letters fade from the edges inward; the copy
      // above it goes first.
      gsap
        .timeline({ scrollTrigger: { ...away, scrub: 0.6 } })
        .to('.hero__row', { y: 40, autoAlpha: 0, ease: 'none', duration: 0.3 }, 0)
        .to('.hero__name-wrap', { y: () => window.innerHeight * 0.32, ease: 'power1.in', duration: 1 }, 0)
        .to('.hero__char', { opacity: 0, ease: 'none', duration: 0.4, stagger: { each: 0.03, from: 'edges' } }, 0.12)
        .set('.hero__bottom', { visibility: 'hidden' })
    }, root)
    return () => ctx.revert()
  }, [intro])

  useEffect(() => {
    if (!intro || !opened) return
    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray('.hero__char')
      const [copy] = gsap.utils.toArray('.hero__intro')
      const [cta] = gsap.utils.toArray('.hero__cta')
      if (prefersReducedMotion()) {
        gsap.set(chars, { filter: 'none' })
        gsap.set([copy, cta], { autoAlpha: 1 })
        onSettled()
        return
      }
      const tl = gsap.timeline()

      // The name is pulled into focus, like a film title: its letters drift in
      // from wide apart and out of focus, sharpening from the centre outwards,
      // while the signature is un-written behind them (Signature.js).
      const mid = (chars.length - 1) / 2
      const em = parseFloat(getComputedStyle(name.current).fontSize)
      tl.fromTo(
        chars,
        { x: (i) => (i - mid) * em * 0.09, scale: 1.16, filter: `blur(${Math.round(em * 0.11)}px) opacity(0)`, transformOrigin: '50% 70%' },
        { x: 0, scale: 1, filter: 'blur(0px) opacity(1)', duration: 1.7, ease: 'power3.out', stagger: { each: 0.05, from: 'center' }, clearProps: 'filter,transform' },
        0.15,
      )

      const end = sweep(tl, copy, 1.35)

      // The button starts as its round arrow, then opens out to its full width.
      // (Its real width, and no layer for the label: clipping it with clip-path
      // drops frames the first time a browser draws it.)
      const at = end + 0.35
      const { width, height } = cta.getBoundingClientRect()
      tl.set(cta, { autoAlpha: 1, width: height, justifyContent: 'flex-end' }, at)
        .fromTo(cta, { scale: 0 }, { scale: 1, duration: 0.7, ease: 'back.out(1.9)' }, at)
        .to(cta, { width, duration: 0.95, ease: 'expo.inOut', clearProps: 'width,justifyContent,transform' }, at + 0.5)
        .fromTo('.hero__cta .pill__label', { x: 46, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: 'expo.out', force3D: false, clearProps: 'transform,opacity' }, at + 0.82)
        .add(onSettled, at + 1.15)
    }, root)
    return () => ctx.revert()
  }, [intro, opened, onSettled])

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__bottom">
        <div className="hero__row">
          <p className="hero__intro">
            <SplitWords text={PROFILE.intro} />
            <span className="mask">
              <a className="w u-link" href={PROFILE.company.url} target="_blank" rel="noreferrer">
                {PROFILE.company.name}
              </a>
            </span>
            <span className="mask">
              <span className="w">.</span>
            </span>{' '}
            <SplitWords text="Scroll to fly through the work." />
          </p>
          <a className="hero__cta pill" href="#flight">
            <span className="pill__label">Explore the work</span>
            <span className="pill__icon">
              <Arrow dir="down" />
            </span>
          </a>
        </div>

        <div className="hero__name-wrap">
          <h1 className="hero__name" ref={name} aria-label={PROFILE.name}>
            {NAME.map((ch, i) =>
              ch === ' ' ? (
                // A real space (it collapses inside the fixed-width box), so
                // search engines read the heading as "Harshil Barot".
                <span key={i} className="hero__space" aria-hidden="true">{' '}</span>
              ) : (
                <span key={i} className="hero__char" aria-hidden="true">
                  {ch}
                </span>
              ),
            )}
          </h1>
        </div>
      </div>
    </section>
  )
}
