import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { prefersReducedMotion } from '../site/motion'
import { Clock, Logo } from '../site/components/ui'
import { CONTACT_BUDGETS, PROFILE } from '../site/data'
import { api } from './api'
import Icon from './icons'
import PasswordDialog from './PasswordDialog'

const FILTERS = [
  ['all', 'All'],
  ['new', 'New'],
  ['read', 'Read'],
  ['replied', 'Replied'],
  ['archived', 'Archived'],
]
const STATUS_LABEL = { new: 'New', read: 'Read', replied: 'Replied', archived: 'Archived' }
const PAGE_SIZE = 20
const REFRESH_MS = 60000
const TREND_DAYS = 14
const DAY = 86400000
const INSIGHTS_KEY = 'adm:insights'

const TZ = PROFILE.timeZone
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short' })
const todayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })

function ago(date) {
  const s = (Date.now() - new Date(date)) / 1000
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 172800) return 'Yesterday'
  return dayFmt.format(new Date(date))
}

// "8 min", "3 h", "2 days": how long something took or has waited.
function span(ms) {
  const m = Math.max(1, Math.round(ms / 60000))
  if (m < 60) return `${m} min`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h`
  return `${Math.round(h / 24)} days`
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', hour12: false }).format(new Date()))
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const firstName = (name) => String(name).trim().split(/\s+/)[0]
const initials = (name) =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
const prettyPhone = (p = '') => (p.startsWith('+91') && p.length === 13 ? `+91 ${p.slice(3, 8)} ${p.slice(8)}` : p)
const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const plural = (n, one, many = `${one}s`) => (n === 1 ? one : many)

function useDebounced(value, ms) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

// Numbers roll up to their value instead of snapping.
function useCountUp(target, ms = 1100) {
  const [v, setV] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (target == null) return
    const a = from.current
    if (prefersReducedMotion() || a === target) {
      from.current = target
      setV(target)
      return
    }
    const start = performance.now()
    let raf
    const step = (t) => {
      const p = Math.min(1, (t - start) / ms)
      setV(Math.round(a + (target - a) * (1 - Math.pow(1 - p, 4))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    from.current = target
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

// A pill that slides under the active option of a segmented control.
function useSlider(ref, dep) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const place = () => {
      const on = el.querySelector('.is-on')
      if (!on) return el.style.setProperty('--w', '0px')
      el.style.setProperty('--x', `${on.offsetLeft}px`)
      el.style.setProperty('--y', `${on.offsetTop}px`)
      el.style.setProperty('--w', `${on.offsetWidth}px`)
      el.style.setProperty('--h', `${on.offsetHeight}px`)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, dep])
}

// A light that follows the pointer across the dashboard's cards.
function onGlow(e) {
  const card = e.target.closest?.('.glow')
  if (!card) return
  const r = card.getBoundingClientRect()
  card.style.setProperty('--mx', `${e.clientX - r.left}px`)
  card.style.setProperty('--my', `${e.clientY - r.top}px`)
}

export default function Inbox({ auth, onSignOut, onSession }) {
  const [stats, setStats] = useState(null)
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim(), 300)
  const [page, setPage] = useState(1)
  const [list, setList] = useState({ items: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [toasts, setToasts] = useState([])
  const [pwOpen, setPwOpen] = useState(false)
  const [synced, setSynced] = useState(null)
  const [spin, setSpin] = useState(0)
  // Insights start open on a big screen and folded on a phone, then remember the choice.
  const [insights, setInsights] = useState(() => {
    const saved = localStorage.getItem(INSIGHTS_KEY)
    return saved ? saved === 'on' : window.matchMedia('(min-width: 761px)').matches
  })
  const [, setTick] = useState(0)
  const searchRef = useRef(null)
  const filtersRef = useRef(null)
  const reqId = useRef(0)

  useSlider(filtersRef, `${status}-${!!stats}`)

  const toast = useCallback((text, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const loadStats = useCallback(
    () =>
      api('/inquiries/stats')
        .then((s) => {
          setStats(s)
          setSynced(Date.now())
        })
        .catch(() => {}),
    [],
  )

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      const id = ++reqId.current
      if (!quiet) setLoading(true)
      try {
        const params = new URLSearchParams({ status, page: String(page), limit: String(PAGE_SIZE), ...(q && { q }) })
        const data = await api(`/inquiries?${params}`)
        if (id !== reqId.current) return
        setList(data)
        setLoadError('')
        if (page > data.pages) setPage(data.pages)
      } catch (err) {
        if (id === reqId.current && err.status !== 401) setLoadError(err.message)
      } finally {
        if (id === reqId.current) setLoading(false)
      }
    },
    [status, page, q],
  )

  useEffect(() => {
    load()
  }, [load])
  useEffect(() => {
    loadStats()
  }, [loadStats])
  useEffect(() => setPage(1), [status, q])

  // Fresh briefs arrive without a reload while the tab is open; the "ago" times keep up too.
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return
      load({ quiet: true })
      loadStats()
    }
    const id = setInterval(tick, REFRESH_MS)
    const clock = setInterval(() => setTick((n) => n + 1), 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      clearInterval(clock)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load, loadStats])

  useEffect(() => {
    const n = stats?.new || 0
    document.title = `${n ? `(${n}) ` : ''}Studio HQ · ${PROFILE.name}`
  }, [stats])

  const selected = useMemo(() => list.items.find((i) => i._id === selectedId) || null, [list.items, selectedId])
  const selectedIndex = selected ? list.items.indexOf(selected) : -1

  const patchLocal = (updated) =>
    setList((l) => ({ ...l, items: l.items.map((i) => (i._id === updated._id ? { ...i, ...updated } : i)) }))

  const update = useCallback(
    async (id, body, { silent = false } = {}) => {
      try {
        const updated = await api(`/inquiries/${id}`, { method: 'PATCH', body })
        patchLocal(updated)
        if (body.status) loadStats()
        if (!silent && body.status) toast(`Marked as ${STATUS_LABEL[body.status].toLowerCase()}`)
        return updated
      } catch (err) {
        if (err.status !== 401) toast(err.message, 'error')
        throw err
      }
    },
    [loadStats, toast],
  )

  const open = useCallback(
    (item) => {
      setSelectedId(item._id)
      if (item.status === 'new') update(item._id, { status: 'read' }, { silent: true }).catch(() => {})
    },
    [update],
  )

  const step = useCallback(
    (by) => {
      if (!list.items.length) return
      const i = selectedIndex < 0 ? (by > 0 ? 0 : list.items.length - 1) : selectedIndex + by
      const item = list.items[Math.max(0, Math.min(list.items.length - 1, i))]
      if (item && item._id !== selectedId) {
        open(item)
        requestAnimationFrame(() => document.querySelector(`[data-row="${item._id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
      }
    },
    [list.items, selectedIndex, selectedId, open],
  )

  // "/" searches, J / K (or the arrows) move through briefs, Escape closes one.
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
      if (pwOpen || typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault()
        step(1)
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault()
        step(-1)
      } else if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pwOpen, step])

  const remove = async (item) => {
    try {
      await api(`/inquiries/${item._id}`, { method: 'DELETE' })
      const idx = list.items.findIndex((i) => i._id === item._id)
      const rest = list.items.filter((i) => i._id !== item._id)
      setList((l) => ({ ...l, items: rest, total: Math.max(0, l.total - 1) }))
      setSelectedId(rest[idx]?._id || rest[idx - 1]?._id || null)
      loadStats()
      toast(`Deleted ${firstName(item.name)}’s brief`)
      if (!rest.length) load({ quiet: true })
    } catch (err) {
      if (err.status !== 401) toast(err.message, 'error')
    }
  }

  const refresh = () => {
    setSpin((n) => n + 1)
    load()
    loadStats()
  }

  const toggleInsights = () => {
    setInsights((on) => {
      localStorage.setItem(INSIGHTS_KEY, on ? 'off' : 'on')
      return !on
    })
  }

  const from = list.total ? (page - 1) * PAGE_SIZE + 1 : 0
  const to = Math.min(page * PAGE_SIZE, list.total)
  const user = capitalize(auth.admin?.username || 'there')

  return (
    <div className={`ibx ${selected ? 'has-selection' : ''}`} onPointerMove={onGlow}>
      <header className="ibx__top">
        <Link to="/" className="ibx__logo" aria-label={`${PROFILE.name}, back to the site`}>
          <Logo />
        </Link>
        <div className="ibx__where">
          <span className="ibx__crumb">
            Studio HQ <i>/</i> <b>Inbox</b>
          </span>
          <span className="ibx__live">
            <i aria-hidden="true" />
            Live{synced ? `, synced ${ago(synced).toLowerCase()}` : ''}
          </span>
        </div>
        <div className="ibx__tools">
          <span className="ibx__clock">
            Vadodara <Clock />
          </span>
          <div className="ibx__group">
            <button className="ibtn ibtn--ghost" onClick={refresh} aria-label="Refresh" title="Refresh">
              <Icon name="refresh" className={spin ? 'is-spin' : ''} key={spin} />
            </button>
            <button className="ibtn ibtn--ghost" onClick={() => setPwOpen(true)} aria-label="Change password" title="Change password">
              <Icon name="key" />
            </button>
            <span className="ibx__me" title={`Signed in as ${auth.admin?.username}`}>
              <span className="avatar avatar--sm">{initials(user)}</span>
              <span className="ibx__me-name">{user}</span>
            </span>
            <button className="ibtn ibtn--ghost" onClick={onSignOut} aria-label="Sign out" title="Sign out">
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </header>

      <Hero stats={stats} user={user} />

      <Kpis stats={stats} />

      <section className={`insights ${insights ? 'is-open' : ''}`} aria-label="Insights">
        <button className="insights__toggle" onClick={toggleInsights} aria-expanded={insights}>
          <Icon name="chart" />
          <span>What clients are asking for</span>
          <Icon name="down" className="insights__chev" />
        </button>
        <div className="insights__body">
          <div className="insights__grid">
            <Bars
              title="Most requested"
              note="Services picked in briefs"
              rows={(stats?.needs || []).slice(0, 5).map((n) => ({ label: n.label, n: n.n }))}
              empty="No services picked yet."
            />
            <Bars
              title="Budget mix"
              note="Every brief, by budget band"
              rows={stats ? [...CONTACT_BUDGETS.map((b) => ({ label: b, n: stats.budgets?.[b] || 0 })), { label: 'Not given', n: stats.budgets?.[''] || 0 }] : []}
              empty="No budgets yet."
            />
          </div>
        </div>
      </section>

      <div className="ibx__bar">
        <label className="ibx__search">
          <Icon name="search" />
          <span className="sr">Search</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search names, emails, companies, messages"
            autoComplete="off"
          />
          {!query && <kbd>/</kbd>}
        </label>
        <div className="seg ibx__filters" role="tablist" aria-label="Filter by status" ref={filtersRef}>
          <span className="seg__pill" aria-hidden="true" />
          {FILTERS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={status === key} className={status === key ? 'is-on' : ''} onClick={() => setStatus(key)}>
              {label}
              {stats && <span className="seg__n">{key === 'all' ? stats.total : stats[key]}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="ibx__main">
        <section className="ibx__list" aria-label="Briefs" aria-busy={loading}>
          <div className="ibx__list-head">
            <span>{status === 'all' ? 'All briefs' : STATUS_LABEL[status]}</span>
            <span className="ibx__keys">
              <kbd>J</kbd> <kbd>K</kbd> to move
            </span>
          </div>
          {loadError ? (
            <div className="ibx__empty">
              <Icon name="alert" />
              <p>{loadError}</p>
              <button className="ibtn ibtn--text" onClick={refresh}>
                <Icon name="refresh" /> <span>Try again</span>
              </button>
            </div>
          ) : loading && !list.items.length ? (
            <ul className="ilist">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="irow irow--ghost" style={{ '--i': i }} />
              ))}
            </ul>
          ) : !list.items.length ? (
            <div className="ibx__empty">
              <span className="ibx__empty-ico">
                <Icon name="inbox" />
              </span>
              <p>{q ? `Nothing matches “${q}”.` : status === 'all' ? 'No briefs yet. They’ll appear here the moment someone writes.' : `Nothing marked ${STATUS_LABEL[status].toLowerCase()}.`}</p>
            </div>
          ) : (
            <>
              <ul className={`ilist ${loading ? 'is-loading' : ''}`}>
                {list.items.map((item, i) => (
                  <li key={item._id} style={{ '--i': Math.min(i, 12) }}>
                    <button
                      data-row={item._id}
                      className={`irow ${item._id === selectedId ? 'is-on' : ''} is-${item.status}`}
                      onClick={() => open(item)}
                      aria-current={item._id === selectedId}
                    >
                      <span className="avatar">{initials(item.name)}</span>
                      <span className="irow__body">
                        <span className="irow__top">
                          <span className="irow__name">{item.name}</span>
                          <time className="irow__time" dateTime={item.createdAt}>
                            {ago(item.createdAt)}
                          </time>
                        </span>
                        <span className="irow__meta">
                          {item.status === 'new' && <span className="irow__new">New</span>}
                          {item.budget && <span className="irow__tag">{item.budget}</span>}
                          <span className="irow__needs">{item.services?.join(', ') || item.company || item.email}</span>
                        </span>
                        <span className="irow__msg">{item.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {list.pages > 1 && (
                <nav className="ibx__pager" aria-label="Pages">
                  <span>
                    {from}–{to} of {list.total}
                  </span>
                  <span>
                    <button className="ibtn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Newer">
                      <Icon name="back" />
                    </button>
                    <button className="ibtn ibtn--flip" disabled={page >= list.pages} onClick={() => setPage((p) => p + 1)} aria-label="Older">
                      <Icon name="back" />
                    </button>
                  </span>
                </nav>
              )}
            </>
          )}
        </section>

        <section className="ibx__detail glow" aria-label="Brief">
          {selected ? (
            <Detail
              key={selected._id}
              item={selected}
              position={`${selectedIndex + 1} of ${list.items.length}`}
              onPrev={selectedIndex > 0 ? () => step(-1) : null}
              onNext={selectedIndex < list.items.length - 1 ? () => step(1) : null}
              onUpdate={update}
              onDelete={remove}
              onClose={() => setSelectedId(null)}
              toast={toast}
            />
          ) : (
            <div className="ibx__empty ibx__empty--detail">
              <span className="ibx__pick-mark" aria-hidden="true">
                <Icon name="mail" />
              </span>
              <p className="ibx__pick">Pick a brief to read it.</p>
              <p className="lbl">
                <kbd>J</kbd> / <kbd>K</kbd> to move through briefs, <kbd>/</kbd> to search.
              </p>
            </div>
          )}
        </section>
      </div>

      {pwOpen && (
        <PasswordDialog
          onClose={() => setPwOpen(false)}
          onDone={(s) => {
            onSession(s)
            setPwOpen(false)
            toast('Password changed. Other sessions are signed out.')
          }}
        />
      )}

      <div className="itoasts" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`itoast is-${t.tone}`}>
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} />
            {t.text}
          </p>
        ))}
      </div>
    </div>
  )
}

// The greeting, the headline count and what needs doing first.
function Hero({ stats, user }) {
  const n = useCountUp(stats?.new ?? null)
  let words
  if (!stats) words = ['Opening', 'your', 'studio…']
  else if (stats.new) words = [null, 'new', plural(stats.new, 'brief'), 'waiting.']
  else words = ['All', 'caught', 'up.']

  let sub = 'Every brief has an answer. Nice work.'
  if (stats?.oldestOpenAt) sub = `The oldest open brief has waited ${span(Date.now() - new Date(stats.oldestOpenAt))}. Fast replies win clients.`
  else if (stats && !stats.total) sub = 'Briefs from the site land here the moment someone writes.'

  return (
    <section className="ibx__hero">
      <p className="ibx__hello">
        <span>{todayFmt.format(new Date())}</span>
        <i aria-hidden="true" />
        <span>
          {greeting()}, {user}.
        </span>
      </p>
      <h1 className="ibx__title" key={words.join(' ')}>
        {words.map((w, i) => (
          <span key={i} className="ibx__w" style={{ '--i': i }}>
            {w === null ? <em>{n}</em> : w}{' '}
          </span>
        ))}
      </h1>
      {stats && <p className="ibx__sub">{sub}</p>}
    </section>
  )
}

function Kpis({ stats }) {
  const waiting = useCountUp(stats ? stats.new : null)
  const open = useCountUp(stats ? stats.read : null)
  const week = useCountUp(stats ? stats.week : null)
  const total = useCountUp(stats ? stats.total : null)
  const handled = stats && stats.total ? Math.round(((stats.replied + stats.archived) / stats.total) * 100) : 0
  const rate = useCountUp(stats ? handled : null)
  const dash = (v) => (stats ? v : '–')

  return (
    <section className="kpis" aria-label="At a glance">
      <article className="kpi glow" style={{ '--i': 0 }}>
        <header className="kpi__head">
          <span>Waiting for you</span>
          {stats?.new > 0 && <i className="kpi__pulse" aria-label="Needs attention" />}
        </header>
        <p className="kpi__num">{dash(waiting)}</p>
        <p className="kpi__foot">
          {stats ? (
            <>
              New, unopened. <b>{open}</b> more opened but not replied.
            </>
          ) : (
            'Loading…'
          )}
        </p>
      </article>

      <article className="kpi glow" style={{ '--i': 1 }}>
        <header className="kpi__head">
          <span>This week</span>
          <span className="kpi__aside">Last {TREND_DAYS} days</span>
        </header>
        <p className="kpi__num">{dash(week)}</p>
        <Trend daily={stats?.daily} />
      </article>

      <article className="kpi kpi--ring glow" style={{ '--i': 2 }}>
        <header className="kpi__head">
          <span>Response rate</span>
        </header>
        <div className="kpi__ring">
          <Ring pct={stats ? handled : 0} />
          <p className="kpi__num">
            {dash(rate)}
            <small>%</small>
          </p>
        </div>
        <p className="kpi__foot">
          {stats?.avgReplyMs != null ? (
            <>
              Average reply in <b>{span(stats.avgReplyMs)}</b>.
            </>
          ) : (
            'Replied or archived, out of every brief.'
          )}
        </p>
      </article>

      <article className="kpi glow" style={{ '--i': 3 }}>
        <header className="kpi__head">
          <span>Pipeline</span>
          <span className="kpi__aside">All time</span>
        </header>
        <p className="kpi__num">{dash(total)}</p>
        <Pipeline stats={stats} />
      </article>
    </section>
  )
}

// Briefs per day for the last two weeks; today is the brightest bar.
function Trend({ daily }) {
  const [hover, setHover] = useState(null)
  const days = useMemo(() => {
    const now = Date.now()
    return Array.from({ length: TREND_DAYS }, (_, i) => {
      const d = new Date(now - (TREND_DAYS - 1 - i) * DAY)
      return { label: dayFmt.format(d), n: daily?.[keyFmt.format(d)] || 0 }
    })
  }, [daily])
  const max = Math.max(1, ...days.map((d) => d.n))
  const sum = days.reduce((s, d) => s + d.n, 0)
  const shown = hover ?? null

  return (
    <div className="trend" role="img" aria-label={`${sum} ${plural(sum, 'brief')} in the last ${TREND_DAYS} days, ${days[TREND_DAYS - 1].n} today.`} onPointerLeave={() => setHover(null)}>
      <div className="trend__plot">
        {days.map((d, i) => (
          <span
            key={i}
            className={`trend__col ${i === TREND_DAYS - 1 ? 'is-today' : ''} ${shown === i ? 'is-hover' : ''}`}
            onPointerEnter={() => setHover(i)}
          >
            <i style={{ '--h': d.n / max, '--i': i }} />
          </span>
        ))}
        {shown !== null && (
          <span className="trend__tip" style={{ '--x': (shown + 0.5) / TREND_DAYS }}>
            <b>{days[shown].n}</b> {plural(days[shown].n, 'brief')} · {days[shown].label}
          </span>
        )}
      </div>
      <div className="trend__axis" aria-hidden="true">
        <span>{days[0].label}</span>
        <span>Today</span>
      </div>
    </div>
  )
}

function Ring({ pct }) {
  const r = 34
  const c = 2 * Math.PI * r
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])
  return (
    <svg className="ring" viewBox="0 0 80 80" aria-hidden="true">
      <circle className="ring__track" cx="40" cy="40" r={r} />
      <circle className="ring__val" cx="40" cy="40" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} />
    </svg>
  )
}

// Where every brief stands: one bar split by status, with a labelled legend.
function Pipeline({ stats }) {
  const parts = ['new', 'read', 'replied', 'archived'].map((k) => ({ k, n: stats?.[k] || 0 }))
  const total = parts.reduce((s, p) => s + p.n, 0)
  return (
    <div className="pipe">
      <div className="pipe__bar" role="img" aria-label={parts.map((p) => `${p.n} ${STATUS_LABEL[p.k].toLowerCase()}`).join(', ')}>
        {total ? (
          parts.map((p) => p.n > 0 && <i key={p.k} className={`pipe__seg is-${p.k}`} style={{ flexGrow: p.n }} title={`${STATUS_LABEL[p.k]}: ${p.n}`} />)
        ) : (
          <i className="pipe__seg is-empty" />
        )}
      </div>
      <ul className="pipe__legend">
        {parts.map((p) => (
          <li key={p.k}>
            <i className={`pipe__sw is-${p.k}`} aria-hidden="true" />
            {STATUS_LABEL[p.k]} <b>{p.n}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

// A short ranked list with bars, for the insights row.
function Bars({ title, note, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.n))
  const any = rows.some((r) => r.n > 0)
  return (
    <article className="bars glow">
      <header className="kpi__head">
        <span>{title}</span>
        <span className="kpi__aside">{note}</span>
      </header>
      {any ? (
        <ul className="bars__list">
          {rows.map((r, i) => (
            <li key={r.label} style={{ '--i': i }}>
              <span className="bars__label">{r.label}</span>
              <span className="bars__track">
                <i style={{ '--w': r.n / max }} />
              </span>
              <b className="bars__n">{r.n}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="bars__empty">{empty}</p>
      )}
    </article>
  )
}

function Detail({ item, position, onPrev, onNext, onUpdate, onDelete, onClose, toast }) {
  const [notes, setNotes] = useState(item.notes || '')
  const [saved, setSaved] = useState('idle') // idle | saving | saved
  const [confirming, setConfirming] = useState(false)
  const first = firstName(item.name)
  const savedNotes = useRef(item.notes || '')
  const segRef = useRef(null)
  useSlider(segRef, item.status)

  // Notes save themselves a moment after typing stops.
  useEffect(() => {
    if (notes === savedNotes.current) return
    setSaved('saving')
    const id = setTimeout(() => {
      onUpdate(item._id, { notes }, { silent: true })
        .then(() => {
          savedNotes.current = notes
          setSaved('saved')
        })
        .catch(() => setSaved('idle'))
    }, 800)
    return () => clearTimeout(id)
  }, [notes, item._id, onUpdate])

  useEffect(() => {
    if (!confirming) return
    const id = setTimeout(() => setConfirming(false), 4000)
    return () => clearTimeout(id)
  }, [confirming])

  const quoted = item.message
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n')
  const about = item.services?.length ? ` about ${item.services.join(', ').toLowerCase()}` : ''
  const replyHref = `mailto:${item.email}?subject=${encodeURIComponent('Re: your project brief')}&body=${encodeURIComponent(
    `Hi ${first},\n\nThanks for your brief${about}.\n\n\n\n${PROFILE.name}\n\n${quoted}`,
  )}`
  const waHref = `https://wa.me/${item.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${first}, this is ${PROFILE.name}. Thanks for your brief${about}.`)}`

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text)
      toast(`${what} copied`)
    } catch {
      window.prompt(`Copy the ${what.toLowerCase()}`, text)
    }
  }

  const created = new Date(item.createdAt)
  let clock = null
  if (item.status === 'new' || item.status === 'read') clock = { tone: 'wait', text: `Waiting ${span(Date.now() - created)}` }
  else if (item.repliedAt) clock = { tone: 'done', text: `Replied in ${span(new Date(item.repliedAt) - created)}` }

  const journey = [
    { label: 'Received', at: item.createdAt, done: true },
    { label: 'Opened', at: item.readAt, done: item.status !== 'new' },
    { label: 'Replied', at: item.repliedAt, done: item.status === 'replied' || !!item.repliedAt },
  ]

  const mail = item.mail || {}
  return (
    <article className="idetail">
      <div className="idetail__bar">
        <button className="ibtn ibtn--text idetail__back" onClick={onClose}>
          <Icon name="back" /> <span>All briefs</span>
        </button>
        <span className={`istatus is-${item.status}`}>{STATUS_LABEL[item.status]}</span>
        {clock && (
          <span className={`iclock is-${clock.tone}`}>
            <Icon name="clock" /> {clock.text}
          </span>
        )}
        <span className="idetail__nav">
          <span className="idetail__pos">{position}</span>
          <button className="ibtn ibtn--ghost" onClick={onPrev} disabled={!onPrev} aria-label="Newer brief" title="Newer (K)">
            <Icon name="up" />
          </button>
          <button className="ibtn ibtn--ghost" onClick={onNext} disabled={!onNext} aria-label="Older brief" title="Older (J)">
            <Icon name="down" />
          </button>
        </span>
      </div>

      <header className="idetail__who">
        <span className="avatar avatar--lg">{initials(item.name)}</span>
        <div>
          <h2 className="idetail__name">{item.name}</h2>
          <p className="idetail__sub">
            {[item.company, `Received ${dateFmt.format(created)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </header>

      <div className="idetail__actions">
        <a className="pill pill--solid pill--sm" href={replyHref} onClick={() => item.status !== 'replied' && toast('Once you’ve sent it, mark the brief as Replied below.')}>
          <span>Reply to {first}</span>
          <span className="pill__icon">
            <Icon name="mail" />
          </span>
        </a>
        <a className="pill pill--sm" href={waHref} target="_blank" rel="noreferrer">
          <span>WhatsApp</span>
          <span className="pill__icon">
            <Icon name="whatsapp" />
          </span>
        </a>
        <a className="pill pill--sm" href={`tel:${item.phone}`}>
          <span>Call</span>
          <span className="pill__icon">
            <Icon name="phone" />
          </span>
        </a>
      </div>

      <dl className="idetail__facts">
        <div className="ifact">
          <dt>Needs</dt>
          <dd className="idetail__chips">{item.services?.length ? item.services.map((s) => <span key={s}>{s}</span>) : '–'}</dd>
        </div>
        <div className="ifact">
          <dt>Budget</dt>
          <dd className="ifact__big">{item.budget || 'Not given'}</dd>
        </div>
        <div className="ifact">
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${item.email}`}>{item.email}</a>
            <button className="ibtn ibtn--xs" onClick={() => copy(item.email, 'Email')} aria-label="Copy email">
              <Icon name="copy" />
            </button>
          </dd>
        </div>
        <div className="ifact">
          <dt>Phone</dt>
          <dd>
            <a href={`tel:${item.phone}`}>{prettyPhone(item.phone)}</a>
            <button className="ibtn ibtn--xs" onClick={() => copy(item.phone, 'Phone number')} aria-label="Copy phone number">
              <Icon name="copy" />
            </button>
          </dd>
        </div>
      </dl>

      <div className="idetail__block">
        <h3 className="lbl">About the project</h3>
        <blockquote className="idetail__msg">{item.message}</blockquote>
      </div>

      <div className="idetail__block">
        <h3 className="lbl">Journey</h3>
        <ol className="journey">
          {journey.map((s, i) => (
            <li key={s.label} className={s.done ? 'is-done' : ''} style={{ '--i': i }}>
              <i aria-hidden="true">{s.done && <Icon name="check" />}</i>
              <span className="journey__label">{s.label}</span>
              <span className="journey__at">{s.done ? (s.at ? timeFmt.format(new Date(s.at)) : 'Done') : 'Not yet'}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="idetail__block">
        <h3 className="lbl idetail__notes-head">
          Private notes
          <span className="idetail__saved" aria-live="polite">
            {saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'Saved' : ''}
          </span>
        </h3>
        <textarea
          className="idetail__notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={5000}
          rows={3}
          placeholder="Call notes, quotes, follow-ups. Only you can see these."
        />
      </div>

      <div className="idetail__foot">
        <div className="seg iseg" role="radiogroup" aria-label="Status" ref={segRef}>
          <span className="seg__pill" aria-hidden="true" />
          {Object.entries(STATUS_LABEL).map(([key, label]) => (
            <button
              key={key}
              role="radio"
              aria-checked={item.status === key}
              className={item.status === key ? 'is-on' : ''}
              onClick={() => item.status !== key && onUpdate(item._id, { status: key }).catch(() => {})}
            >
              {label}
            </button>
          ))}
        </div>
        {confirming ? (
          <span className="idetail__confirm">
            Delete for good?
            <button className="ibtn ibtn--text ibtn--danger" onClick={() => onDelete(item)}>
              Delete
            </button>
            <button className="ibtn ibtn--text" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </span>
        ) : (
          <button className="ibtn ibtn--text ibtn--danger" onClick={() => setConfirming(true)}>
            <Icon name="trash" /> <span>Delete</span>
          </button>
        )}
      </div>

      <p className={`idetail__mail ${mail.error ? 'is-warn' : ''}`}>
        {mail.error ? (
          <>
            <Icon name="alert" /> Email didn’t go out: {mail.error}
          </>
        ) : (
          <>
            <Icon name="check" /> {mail.notified ? 'Emailed to you' : 'Saved to the inbox'}
            {mail.confirmed ? ` · Confirmation sent to ${first}` : ''}
          </>
        )}
      </p>
    </article>
  )
}
