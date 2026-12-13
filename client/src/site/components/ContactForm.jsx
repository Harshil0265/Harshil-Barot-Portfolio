import { useEffect, useRef, useState } from 'react'
import { CONTACT_BUDGETS, CONTACT_LIMITS as L, CONTACT_NEEDS, PROFILE } from '../data'
import { isFinePointer } from '../motion'
import { Arrow } from './ui'

const EMPTY = { name: '', email: '', phone: '', company: '', services: [], budget: '', message: '', website: '' }

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const line = (v) => v.replace(/\s+/g, ' ').trim()
const firstName = (f) => line(f.name).split(' ')[0] || 'there'
const pad = (n) => String(n).padStart(2, '0')
const KEYS = 'ABCDEFGHIJ'
const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

function phoneDigits(raw) {
  const s = line(raw)
  if (!/^\+?[\d\s().-]+$/.test(s)) return -1
  let d = s.replace(/\D/g, '')
  if (!s.startsWith('+') && d.startsWith('00')) d = d.slice(2)
  else if (!s.startsWith('+') && d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (!s.startsWith('+') && d.length === 10) d = `91${d}`
  return d.length
}

// The same rules and messages as the API (server/src/lib/validateInquiry.js),
// so mistakes show up before anything is sent.
const RULES = {
  name: (f) => {
    const v = line(f.name)
    if (!v) return 'Your name, please'
    if (v.length < L.nameMin || v.length > L.nameMax) return `${L.nameMin} to ${L.nameMax} characters`
    if (!NAME_RE.test(v)) return 'Letters, spaces, hyphens and apostrophes only'
  },
  email: (f) => {
    const v = line(f.email)
    if (!v) return 'An email so I can reply'
    if (v.length > L.emailMax || !EMAIL_RE.test(v)) return 'That email looks off'
  },
  phone: (f) => {
    if (!line(f.phone)) return 'A number to reach you on'
    const n = phoneDigits(f.phone)
    if (n < L.phoneDigitsMin || n > L.phoneDigitsMax) return 'Check the number (add the country code outside India)'
  },
  company: (f) => (line(f.company).length > L.companyMax ? `Up to ${L.companyMax} characters` : undefined),
  services: (f) => (f.services.length ? undefined : 'Pick at least one'),
  message: (f) => {
    const v = f.message.trim()
    if (!v) return 'A few lines about it'
    if (v.length < L.messageMin) return `A little more, at least ${L.messageMin} characters`
    if (v.length > L.messageMax) return `Up to ${L.messageMax} characters`
  },
}

function validate(form, keys = Object.keys(RULES)) {
  const errors = {}
  for (const k of keys) {
    const msg = RULES[k]?.(form)
    if (msg) errors[k] = msg
  }
  return errors
}

// One question at a time. `q` can greet the person by name once it is known.
const STEPS = [
  { key: 'name', kind: 'text', label: 'Name', q: () => 'First things first, what’s your name?', ph: 'Type your full name', auto: 'name', max: L.nameMax + 10 },
  {
    key: 'email',
    kind: 'text',
    type: 'email',
    label: 'Email',
    q: (f) => `Nice to meet you, ${firstName(f)}. Where should I reply?`,
    ph: 'you@company.com',
    auto: 'email',
    max: L.emailMax,
  },
  {
    key: 'phone',
    kind: 'text',
    type: 'tel',
    label: 'Phone',
    q: () => 'And a number for a quick call or WhatsApp?',
    note: 'Add the country code if you are outside India.',
    ph: '+91 98765 43210',
    auto: 'tel',
    max: 24,
  },
  {
    key: 'company',
    kind: 'text',
    optional: true,
    label: 'Business',
    q: () => 'Which business is this for?',
    ph: 'Company name or website',
    auto: 'organization',
    max: L.companyMax,
  },
  { key: 'services', kind: 'multi', label: 'Needs', q: () => 'What can I help you with?', note: 'Pick as many as you like.', options: CONTACT_NEEDS },
  {
    key: 'budget',
    kind: 'single',
    optional: true,
    label: 'Budget',
    q: () => 'Do you have a budget in mind?',
    note: 'A rough range helps me suggest the right plan.',
    options: CONTACT_BUDGETS,
  },
  {
    key: 'message',
    kind: 'long',
    label: 'Project',
    q: (f) => `Last one, ${firstName(f)}. Tell me about the project.`,
    ph: 'What the business does, what you need and by when.',
  },
]
const LAST = STEPS.length - 1

const filled = (v) => (Array.isArray(v) ? v.length > 0 : !!line(v))
const shown = (v) => (Array.isArray(v) ? v.join(', ') : line(v))

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// "Start a project": a short brief, asked as a conversation, that lands in the inbox and by email.
export default function ContactForm({ onClose, active }) {
  const stage = useRef(null)
  const timer = useRef(0)
  const moved = useRef(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [shake, setShake] = useState(0)
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [notice, setNotice] = useState('')
  const [sent, setSent] = useState({ name: '', email: '', confirmed: false })

  const s = STEPS[step]
  const question = s.q(form)
  // Each sentence on its own line, each word rising in turn.
  let n = 0
  const sentences = question.split(/(?<=[.?]) /).map((t) => t.split(' ').map((w) => ({ w, i: n++ })))

  const focusField = (delay = 0) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => stage.current?.querySelector('[data-field]')?.focus({ preventScroll: true }), delay)
  }

  // Put the cursor in the first answer as the box opens (not on touch, where it would pop the keyboard).
  useEffect(() => {
    if (active && status !== 'sent' && isFinePointer()) focusField(550)
  }, [active])

  // Each new question takes the focus once the person is under way.
  useEffect(() => {
    if (moved.current) focusField(60)
  }, [step])

  useEffect(() => () => clearTimeout(timer.current), [])

  const go = (i) => {
    moved.current = true
    setDir(i >= step ? 1 : -1)
    setStep(Math.max(0, Math.min(LAST, i)))
  }

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const fail = (key, msg) => {
    setErrors((e) => ({ ...e, [key]: msg }))
    setShake((n) => n + 1)
    focusField()
  }

  const next = () => {
    const msg = RULES[s.key]?.(form)
    if (msg) return fail(s.key, msg)
    if (step === LAST) return send()
    go(step + 1)
  }

  const toggleService = (opt) => {
    const list = form.services.includes(opt) ? form.services.filter((x) => x !== opt) : [...form.services, opt]
    set('services', list)
  }

  // A budget answers the question: pick one and the next question follows.
  const pickBudget = (opt) => {
    const value = form.budget === opt ? '' : opt
    set('budget', value)
    if (value) {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => go(step + 1), 420)
    }
  }

  const choose = (opt) => (s.kind === 'multi' ? toggleService(opt) : pickBudget(opt))

  // Typeform-style keys on the choice questions: A, B, C… pick, Enter moves on.
  const onKeyDown = (e) => {
    if (e.target.tagName === 'TEXTAREA') {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        next()
      }
      return
    }
    if (!s.options || e.metaKey || e.ctrlKey || e.altKey) return
    const i = KEYS.indexOf(e.key.toUpperCase())
    if (e.key.length === 1 && i > -1 && i < s.options.length) {
      e.preventDefault()
      choose(s.options[i])
    } else if (e.key === 'Enter') {
      e.preventDefault()
      next()
    }
  }

  const send = async () => {
    if (status === 'sending') return
    const errs = validate(form)
    const firstBad = STEPS.findIndex((x) => errs[x.key])
    if (firstBad > -1) {
      setErrors(errs)
      setShake((n) => n + 1)
      return go(firstBad)
    }
    setStatus('sending')
    setNotice('')
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: line(form.name),
          email: line(form.email),
          phone: line(form.phone),
          company: line(form.company),
          services: form.services,
          budget: form.budget,
          message: form.message.trim(),
          website: form.website,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 422 && data.errors) {
        setErrors(data.errors)
        setStatus('idle')
        const bad = STEPS.findIndex((x) => data.errors[x.key])
        return go(bad > -1 ? bad : LAST)
      }
      if (!res.ok) {
        setNotice(res.status === 429 ? data.message : '')
        throw new Error(data.message || 'Request failed')
      }
      setSent({ name: firstName(form), email: line(form.email), confirmed: !!data.confirmationSent })
      setStatus('sent')
      setForm(EMPTY)
      setErrors({})
      setStep(0)
      moved.current = false
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="cform__done" role="status">
        <span className="cform__tick" aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" />
            <path d="m16 27 7 7 13-15" />
          </svg>
        </span>
        <h2 className="view__title">Thank you, {sent.name}.</h2>
        <p className="view__lead">
          Your brief is in. I read every one myself and will reply within a day.
          {sent.confirmed && (
            <>
              {' '}
              A confirmation is on its way to <strong className="cform__em">{sent.email}</strong>.
            </>
          )}
        </p>
        <div className="cform__foot">
          <button type="button" className="studio-cta__btn" onClick={onClose}>
            Back to the work
          </button>
          <button
            type="button"
            className="studio-cta__alt"
            onClick={() => {
              setStatus('idle')
              moved.current = true
              focusField(80)
            }}
          >
            Send another
          </button>
        </div>
      </div>
    )
  }

  const err = errors[s.key]
  const value = form[s.key]
  const sending = status === 'sending'
  const left = L.messageMax - form.message.trim().length
  const answered = STEPS.map((x, i) => ({ ...x, i })).filter((x) => x.i !== step && filled(form[x.key]))

  let action = 'OK'
  if (step === LAST) action = sending ? 'Sending…' : 'Send the brief'
  else if (s.optional && !filled(value)) action = 'Skip'
  else if (s.kind === 'multi') action = 'Continue'

  return (
    <form
      className={`cform ${moved.current || step > 0 ? 'is-started' : ''}`}
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
      onKeyDown={onKeyDown}
      noValidate
    >
      <header className="cform__intro">
        <h2 className="view__title">Tell me what you’re building.</h2>
        <div className="cform__lead">
          <p className="view__lead">
            Seven quick questions, about a minute. I read every brief myself and reply within a day.
          </p>
        </div>
      </header>

      <div className="cform__progress" aria-hidden="true">
        <span className="cform__count">
          <b>{pad(step + 1)}</b> / {pad(STEPS.length)}
        </span>
        <span className="cform__bar">
          {STEPS.map((x, i) => (
            <i key={x.key} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} />
          ))}
        </span>
      </div>

      <div className="qs" key={step} data-dir={dir} ref={stage}>
        <div className="qs__n">
          <span>{pad(step + 1)}</span>
          <Arrow dir="right" />
          {s.optional && <em>Optional</em>}
        </div>
        <h3 className="qs__q" id={`q-${s.key}`} aria-label={question}>
          {sentences.map((words, si) => (
            <span className="qs__s" key={si} aria-hidden="true">
              {words.map(({ w, i }) => (
                <span key={i}>
                  <span className="qs__w" style={{ '--i': i }}>
                    {w}
                  </span>{' '}
                </span>
              ))}
            </span>
          ))}
        </h3>
        {s.note && <p className="qs__note">{s.note}</p>}

        <div className={`qs__answer ${err ? 'has-error' : ''}`} data-shake={shake % 2}>
          {s.kind === 'text' && (
            <span className="qs__line">
              <input
                data-field={s.key}
                type={s.type || 'text'}
                inputMode={s.type === 'tel' ? 'tel' : undefined}
                value={value}
                onChange={(e) => set(s.key, e.target.value)}
                placeholder={s.ph}
                autoComplete={s.auto}
                maxLength={s.max}
                aria-labelledby={`q-${s.key}`}
                aria-invalid={!!err}
                aria-describedby={err ? `e-${s.key}` : undefined}
              />
            </span>
          )}

          {s.kind === 'long' && (
            <span className="qs__line qs__line--long">
              <textarea
                data-field={s.key}
                rows={4}
                value={value}
                maxLength={L.messageMax}
                onChange={(e) => set(s.key, e.target.value)}
                placeholder={s.ph}
                aria-labelledby={`q-${s.key}`}
                aria-invalid={!!err}
                aria-describedby={err ? `e-${s.key}` : undefined}
              />
            </span>
          )}

          {s.options && (
            <div
              className="opts"
              role={s.kind === 'multi' ? 'group' : 'radiogroup'}
              aria-labelledby={`q-${s.key}`}
              aria-describedby={err ? `e-${s.key}` : undefined}
            >
              {s.options.map((opt, i) => {
                const on = s.kind === 'multi' ? form.services.includes(opt) : form.budget === opt
                return (
                  <label className={`opt ${on ? 'is-on' : ''}`} key={opt} style={{ '--i': i }}>
                    <input
                      type={s.kind === 'multi' ? 'checkbox' : 'radio'}
                      name={s.key}
                      data-field={i === 0 ? s.key : undefined}
                      checked={on}
                      onChange={() => choose(opt)}
                      onClick={(e) => {
                        // A radio that is already on only fires click: let it switch off.
                        if (s.kind === 'single' && on) {
                          e.preventDefault()
                          pickBudget(opt)
                        }
                      }}
                    />
                    <span className="opt__k">{KEYS[i]}</span>
                    <span className="opt__t">{opt}</span>
                    <span className="opt__c">
                      <Check />
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          <p className="qs__err" id={`e-${s.key}`} role="alert">
            {err}
          </p>
        </div>

        <div className="qs__foot">
          <button type="submit" className={`qs__ok ${step === LAST ? 'is-send' : ''}`} disabled={sending} aria-busy={sending}>
            <span>{action}</span>
            {step === LAST ? <Arrow /> : <Check />}
          </button>
          <span className="qs__hint">
            {s.kind === 'long' ? (
              <>
                or press <kbd>{MOD}</kbd> + <kbd>Enter</kbd>
              </>
            ) : s.options ? (
              <>
                press a letter, then <kbd>Enter ↵</kbd>
              </>
            ) : (
              <>
                or press <kbd>Enter ↵</kbd>
              </>
            )}
          </span>
          {s.kind === 'long' && value && left < 300 && <span className="qs__left">{Math.max(left, 0)} left</span>}
          {step > 0 && (
            <button type="button" className="qs__back" onClick={() => go(step - 1)}>
              <Arrow dir="up" /> Back
            </button>
          )}
        </div>

        {step === LAST && (
          <p className="cform__note" role="status" aria-live="polite">
            {status === 'error' ? (
              <span className="cform__fail">
                {notice || 'Couldn’t send right now.'} Email me at <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              </span>
            ) : (
              <>
                Prefer email? Write to <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              </>
            )}
          </p>
        )}
      </div>

      {answered.length > 0 && (
        <div className="trail">
          <span className="trail__k">Your brief so far</span>
          <ul className="trail__list">
            {answered.map((x) => (
              <li key={x.key}>
                <button type="button" onClick={() => go(x.i)} title={`Edit ${x.label.toLowerCase()}`}>
                  <span className="trail__l">{x.label}</span>
                  <span className="trail__v">{shown(form[x.key])}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hidden from people; bots that fill every field give themselves away. */}
      <div className="cform__trap" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} />
        </label>
      </div>
    </form>
  )
}
