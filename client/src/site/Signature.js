// Harshil's signature, written live behind the portrait.
//
// A canvas under the WebGL one, so the face and its silhouette (opaque in the
// scene) cover the pen as it passes behind the head. It sweeps across the whole hero,
// from the copy at the lower left to the navigation at the upper right.
//
// Each letter is "inked" by a round nib following the real pen strokes, then
// trimmed to the exact outline, so the edges stay razor sharp at any size and
// the finished signature is the true vector one, not a trail of dots.
//
// It is the opening's moment, not a fixture: as the printed name comes into
// focus, the signature is un-written along the same path and removed.

import { SIGN_PIECES } from './signaturePaths'

// Dry ink: soft, so the header and the copy read clearly over it. Fresh ink is
// white and settles to this as the pen moves on.
const INK = '#7d7b77'
const WRITE_SECONDS = 3.8
// Starts as the last pixels settle into the face (share of the scene's intro).
const START_AT = 0.56
// A beat to take in the finished signature. Then the printed name comes in
// (Hero.jsx) while this is un-written, the two timed to cross over.
const HOLD_SECONDS = 0.5
const LEAVE_SECONDS = 1.6
// Skipped before it was finished: it just fades.
const FADE_SECONDS = 0.5
// Where the underline begins and where the l peaks, in signature units.
const TAIL = [-312, 187]
const TIP = [2388, -676]

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Where an element sits on screen, ignoring any animation running on it.
function spot(el) {
  if (!el || !el.offsetWidth) return null
  const at = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight }
  for (let n = el; n; n = n.offsetParent) {
    at.x += n.offsetLeft
    at.y += n.offsetTop
  }
  return at
}

// When the pen reaches each sample: quick on the long strokes, slower round
// the bends, easing in and out of every stroke, with a short lift in between.
function plan() {
  const strokes = []
  let at = 0
  SIGN_PIECES.forEach(({ pens }, piece) => {
    pens.forEach((p, n) => {
      const count = p.length / 3
      const time = new Float32Array(count)
      const prev = strokes[strokes.length - 1]
      if (prev) {
        const e = prev.p.length - 3
        const lift = Math.hypot(p[0] - prev.p[e], p[1] - prev.p[e + 1])
        // Joined strokes flow on; a real lift takes as long as the hand needs.
        at += lift < 60 ? 0 : 70 + lift * 0.16
      }
      for (let i = 0; i < count; i++) {
        if (i) {
          const k = i * 3
          const dx = p[k] - p[k - 3]
          const dy = p[k + 1] - p[k - 2]
          const ds = Math.hypot(dx, dy)
          let bend = 0
          if (i < count - 1) {
            bend = Math.abs(Math.atan2(p[k + 4] - p[k + 1], p[k + 3] - p[k]) - Math.atan2(dy, dx))
            if (bend > Math.PI) bend = 2 * Math.PI - bend
          }
          const edge = Math.min(i, count - 1 - i)
          const ease = 1 + 1.1 * Math.max(0, 1 - edge / 7)
          at += (ds * ease) / (1 + ds * 0.02) + Math.min(bend, 1.2) * 16
        }
        time[i] = at
      }
      strokes.push({ piece, p, time, count, last: n === pens.length - 1 })
    })
  })
  for (const s of strokes) for (let i = 0; i < s.count; i++) s.time[i] /= at
  return strokes
}

export class Signature {
  constructor(parent, before, layout) {
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'portrait__sign'
    parent.insertBefore(this.canvas, before)
    this.ctx = this.canvas.getContext('2d')
    // `ink`: letters already finished. `nib`: the nib's trail in the current one.
    this.ink = document.createElement('canvas')
    this.nib = document.createElement('canvas')
    this.inkCtx = this.ink.getContext('2d')
    this.nibCtx = this.nib.getContext('2d')
    this.outlines = SIGN_PIECES.map((p) => new Path2D(p.d))
    this.strokes = plan()
    this.erasing = false
    this.progress = 0
    this.reset()
    this.resize(layout)
    // The first strokes a browser draws can stall it while the graphics card
    // gets ready, so a few are drawn now, behind the loader, then wiped.
    this.rehearsal = 4
    this.write(0.03)
  }

  // Desktop: as wide as from "young" in the hero copy, lower left, to "About" in
  // the navigation, upper right. Phones: the full width, resting on the
  // shoulders. Always centred on the screen.
  resize({ vw, vh, dispH, portraitY }) {
    if (this.gone) return
    if (this.leftAt != null) return this.destroy()
    const mobile = vw < 760
    const from = spot(document.querySelectorAll('.hero__intro .w')[1]) || { x: vw * 0.04, y: vh * 0.65, h: 22 }
    const to = spot(document.querySelector('.hdr a[href="#about"]')) || { x: vw * 0.86, y: 46, w: 0, h: 20 }
    const name = spot(document.querySelector('.hero__name')) || { y: vh * 0.8 }

    // The tail of the underline starts it and the tip of the l ends it; the
    // line between those two sets the slant, kept to a natural range.
    const x0 = from.x
    const x1 = to.x + to.w * 0.6
    const rise = from.y + from.h * 0.6 - (to.y + to.h + 6)
    const natural = Math.atan2(TAIL[1] - TIP[1], TIP[0] - TAIL[0])
    const angle = mobile ? 0.42 : Math.min(0.2, Math.max(0.085, Math.atan2(rise, x1 - x0) - natural))
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const turn = (x, y) => [x * cos + y * sin, y * cos - x * sin]

    let l = Infinity
    let t = Infinity
    let r = -Infinity
    let b = -Infinity
    let wl = Infinity // the letters alone, without the underline
    let wr = -Infinity
    SIGN_PIECES.forEach(({ pens }, piece) => {
      const letter = piece < SIGN_PIECES.length - 1
      for (const p of pens)
        for (let i = 0; i < p.length; i += 3) {
          const [x, y] = turn(p[i], p[i + 1])
          if (letter) {
            wl = Math.min(wl, x)
            wr = Math.max(wr, x)
          }
          l = Math.min(l, x - p[i + 2])
          r = Math.max(r, x + p[i + 2])
          t = Math.min(t, y - p[i + 2])
          b = Math.max(b, y + p[i + 2])
        }
    })

    // `s`: px per signature unit; y: the top of its bounds.
    let s
    let y
    if (mobile) {
      const floor = vh / 2 - portraitY * dispH + dispH * 0.135
      s = Math.min((vw * 0.95) / (r - l), (floor - 84) / (b - t))
      y = floor - (b - t) * s
    } else {
      // The tip of the l stays just under the navigation; on short screens the
      // underline may run down behind the copy, as far as the name.
      const span = turn(...TIP)[0] - turn(...TAIL)[0]
      const tip = turn(...TIP)[1]
      const top = to.y + to.h + 6
      s = Math.min((x1 - x0) / span, (name.y + vh * 0.02 - top) / (b - tip))
      y = top - (tip - t) * s
    }
    // The underline reaches further left than the letters do: centre on the
    // middle of the two, so neither side looks heavier.
    const left = vw / 2 - ((l + r + wl + wr) / 4 - l) * s
    const w = (r - l) * s
    const h = (b - t) * s

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pad = 48 // room for the nib's glow
    const cw = Math.ceil(w + pad * 2)
    const ch = Math.ceil(h + pad * 2)
    for (const c of [this.canvas, this.ink, this.nib]) {
      c.width = Math.round(cw * dpr)
      c.height = Math.round(ch * dpr)
    }
    Object.assign(this.canvas.style, { width: `${cw}px`, height: `${ch}px`, left: `${left - pad}px`, top: `${y - pad}px` })
    // Signature units -> canvas px.
    const k = s * dpr
    this.matrix = [k * cos, -k * sin, k * sin, k * cos, (pad - l * s) * dpr, (pad - t * s) * dpr]
    this.scale = s
    this.dpr = dpr
    this.vw = vw
    this.width = w

    // Redraw to where the pen had got to.
    const { progress } = this
    this.reset()
    this.write(progress)
  }

  reset() {
    this.stroke = 0
    this.sample = 0
    this.progress = 0
    this.wipe(this.ctx)
    this.wipe(this.inkCtx)
    this.wipe(this.nibCtx)
  }

  wipe(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }

  // Letter `piece` as its exact outline.
  fill(ctx, piece) {
    ctx.setTransform(...this.matrix)
    ctx.fillStyle = INK
    ctx.fill(this.outlines[piece])
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  // Move the pen on to `progress` (0..1) along its strokes, leaving its trail
  // on `nib`. `done(piece)` runs as each letter is completed. Returns the tip.
  trace(progress, done) {
    const { nibCtx, strokes } = this
    this.progress = progress
    nibCtx.setTransform(...this.matrix)
    nibCtx.fillStyle = nibCtx.strokeStyle = '#fff'
    nibCtx.lineCap = 'round'
    while (this.stroke < strokes.length) {
      const st = strokes[this.stroke]
      const { p, time } = st
      if (time[0] > progress) break
      while (this.sample < st.count - 1 && time[this.sample + 1] <= progress) {
        this.dab(p, this.sample, 1)
        this.sample++
      }
      if (this.sample < st.count - 1) {
        // Part-way to the next sample, so the nib glides rather than steps.
        const i = this.sample
        return this.dab(p, i, clamp01((progress - time[i]) / (time[i + 1] - time[i] || 1)))
      }
      this.stroke++
      this.sample = 0
      if (st.last) {
        done(st.piece)
        this.wipe(nibCtx)
        nibCtx.setTransform(...this.matrix)
      }
    }
    return null
  }

  write(progress) {
    if (progress <= this.progress) return
    const tip = this.trace(progress, (piece) => this.fill(this.inkCtx, piece))
    const c = this.ctx
    this.wipe(c)
    const st = this.strokes[this.stroke]
    if (st) {
      // The current letter: its outline, only where the nib has been.
      c.drawImage(this.nib, 0, 0)
      c.globalCompositeOperation = 'source-in'
      this.fill(c, st.piece)
      c.globalCompositeOperation = 'source-over'
    }
    c.drawImage(this.ink, 0, 0)
    if (tip) this.shine(tip, 420)
  }

  // The same path again, taking the ink away.
  unwrite(progress) {
    if (progress <= this.progress) return
    const left = (after) => {
      this.wipe(this.inkCtx)
      for (let i = after + 1; i < this.outlines.length; i++) this.fill(this.inkCtx, i)
    }
    if (!this.progress) left(0)
    const tip = this.trace(progress, (piece) => left(piece + 1))
    const c = this.ctx
    this.wipe(c)
    const st = this.strokes[this.stroke]
    if (st) {
      this.fill(c, st.piece)
      c.globalCompositeOperation = 'destination-out'
      c.drawImage(this.nib, 0, 0)
      c.globalCompositeOperation = 'source-over'
    }
    c.drawImage(this.ink, 0, 0)
    if (tip) this.shine(tip, 300)
  }

  // The nib's trail from sample i towards the next one; returns where it ends.
  dab(p, i, t) {
    const a = i * 3
    const b = a + 3
    const x = p[a] + (p[b] - p[a]) * t
    const y = p[a + 1] + (p[b + 1] - p[a + 1]) * t
    // The eraser is wider than the nib, most of all where a stroke ends (the
    // hook at the foot of the H), so it leaves no slivers.
    const spare = this.erasing ? (b + 12 >= p.length ? 38 : 12) : 0
    const r0 = p[a + 2] + spare
    const r = r0 + (p[b + 2] - p[a + 2]) * t
    const c = this.nibCtx
    c.lineWidth = 2 * Math.min(r0, r)
    c.beginPath()
    c.moveTo(p[a], p[a + 1])
    c.lineTo(x, y)
    c.stroke()
    c.beginPath()
    c.arc(x, y, r, 0, 6.2832)
    c.fill()
    return { x, y }
  }

  shine(tip, reach) {
    const c = this.ctx
    // Wet ink: the freshest part of the line catches the light, with a faint
    // glow round the nib.
    const [a, b, cc, d, e, f] = this.matrix
    const x = a * tip.x + cc * tip.y + e
    const y = b * tip.x + d * tip.y + f
    const light = (r, stops) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      stops.forEach(([at, col]) => g.addColorStop(at, col))
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    c.globalCompositeOperation = 'source-atop'
    light(reach * this.scale * this.dpr, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']])
    c.globalCompositeOperation = 'lighter'
    light(26 * this.dpr, [[0, 'rgba(255,250,240,0.42)'], [0.2, 'rgba(255,250,240,0.1)'], [0.5, 'rgba(255,250,240,0.025)'], [1, 'rgba(255,250,240,0)']])
    c.globalCompositeOperation = 'source-over'
  }

  signed() {
    this.onSigned?.()
    this.onSigned = null
  }

  // The rest of the page was asked for before the signature was finished.
  leave() {
    if (this.leftAt == null) this.skipped = true
  }

  // Every frame, from the scene. It slides with the portrait when the box
  // opens, and goes for good if the visitor scrolls on before it has left.
  update(now, { intro, scatter, shift }) {
    if (this.skipped && this.fadeAt == null) this.fadeAt = now
    const faded = this.fadeAt == null ? 0 : clamp01((now - this.fadeAt) / (FADE_SECONDS * 1000))
    const alpha = (1 - smooth(0.02, 0.26, scatter)) * (1 - faded)
    if (alpha <= 0.001) {
      this.signed()
      this.destroy()
      return
    }

    if (this.rehearsal) {
      if (--this.rehearsal) this.unwrite(this.progress + 0.005)
      else this.reset()
    } else if (this.writtenAt == null) {
      if (intro >= START_AT) {
        if (this.startedAt == null) this.startedAt = now
        this.write(clamp01((now - this.startedAt) / (WRITE_SECONDS * 1000)))
        if (this.progress === 1) this.writtenAt = now
      }
    } else if (this.leftAt != null || now - this.writtenAt >= HOLD_SECONDS * 1000) {
      if (this.leftAt == null) {
        this.leftAt = now
        this.stroke = this.sample = this.progress = 0
        this.erasing = true
        this.wipe(this.nibCtx)
        this.signed()
      }
      const t = clamp01((now - this.leftAt) / (LEAVE_SECONDS * 1000))
      this.unwrite(t * t * (3 - 2 * t))
      if (t === 1) {
        this.destroy()
        return
      }
    }

    const fit = shift > 1 ? Math.min(1, ((this.vw - 2 * shift) * 0.96) / this.width) : 1
    const scale = (1 + (fit - 1) * smooth(0, 1, shift / 120)) * (1 + scatter * 0.5)
    const look = `${shift.toFixed(1)} ${scale.toFixed(4)} ${alpha.toFixed(3)}`
    if (look === this.look) return
    this.look = look
    this.canvas.style.transform = `translate3d(${shift.toFixed(1)}px,0,0) scale(${scale.toFixed(4)})`
    this.canvas.style.opacity = alpha.toFixed(3)
  }

  destroy() {
    this.gone = true
    this.canvas.remove()
    // Hand the memory back now rather than whenever it is collected.
    for (const c of [this.canvas, this.ink, this.nib]) c.width = c.height = 0
  }
}
