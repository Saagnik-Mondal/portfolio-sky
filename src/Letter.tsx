import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Owl, type Mood } from './Owl'
import { flight } from './flight'
import { motionOK } from './lib/scroll'
import { profile } from './data/portfolio'

// Messages reach the inbox through Web3Forms. The key goes in .env.local (see .env.example); it is
// made to be public. Without one, Send opens the visitor's own mail app with everything filled in.
const KEY = (import.meta.env.VITE_WEB3FORMS_KEY ?? '').trim()
const URL_ = 'https://api.web3forms.com/submit'

type Field = 'name' | 'email' | 'message'
const EMPTY: Record<Field, string> = { name: '', email: '', message: '' }
const check = (v: typeof EMPTY) => {
  const e: Partial<Record<Field, string>> = {}
  if (!v.name.trim()) e.name = 'Please add your name.'
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = v.email.trim() ? 'This email doesn’t look right.' : 'Please add your email, so I can reply.'
  if (!v.message.trim()) e.message = 'Please write a message.'
  return e
}
const mailto = (v: typeof EMPTY) =>
  `mailto:${profile.email}?subject=${encodeURIComponent(`Message from ${v.name.trim() || 'your website'}`)}&body=${encodeURIComponent(`${v.message.trim()}\n\n${v.name.trim()}\n${v.email.trim()}`)}`

/** A letter to me, written on the page. The owl on top takes it away when it is sent. */
export function Letter() {
  const [v, setV] = useState(EMPTY)
  const [bad, setBad] = useState<Partial<Record<Field, string>>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed' | 'mail'>('idle')
  const [here, setHere] = useState(false)
  const form = useRef<HTMLFormElement>(null), done = useRef<HTMLDivElement>(null)

  // the owl flies in the first time the letter is on screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setHere(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(form.current!)
    return () => io.disconnect()
  }, [])
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (state === 'sent' && motionOK ? flight(root.current!) : undefined), [state])
  useEffect(() => { if (state === 'sent') done.current!.focus({ preventScroll: true }) }, [state])
  const again = () => { setV({ ...v, message: '' }); setState('idle'); setTimeout(() => form.current!.querySelector<HTMLElement>('[name=message]')!.focus({ preventScroll: true }), 60) }

  const set = (f: Field) => (e: { target: { value: string } }) => {
    setV({ ...v, [f]: e.target.value })
    if (bad[f]) setBad({ ...bad, [f]: undefined })
  }

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (state === 'sending' || state === 'sent') return
    const wrong = check(v), first = (['name', 'message', 'email'] as const).find((f) => wrong[f])
    setBad(wrong)
    if (first) { form.current!.querySelector<HTMLElement>(`[name=${first}]`)!.focus(); return }
    if (!KEY) { setState('mail'); location.href = mailto(v); return }

    setState('sending')
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000)
    try {
      // sent as a plain form, so the browser needs no extra permission check first
      const body = new FormData()
      const all = { access_key: KEY, subject: `Portfolio message from ${v.name.trim()}`, from_name: 'Portfolio', name: v.name.trim(), email: v.email.trim(), message: v.message.trim() }
      for (const [k, x] of Object.entries(all)) body.append(k, x)
      if (form.current!.querySelector<HTMLInputElement>('[name=botcheck]')!.checked) body.append('botcheck', 'true')
      const r = await fetch(URL_, { method: 'POST', body, signal: stop.signal, headers: { Accept: 'application/json' } })
      const reply = await r.json().catch(() => null)
      setState(r.ok && reply?.success === true ? 'sent' : 'failed')
    } catch { setState('failed') } finally { clearTimeout(late) }
  }

  const field = (f: Field, more: object) => ({
    id: `w-${f}`, name: f, value: v[f], onChange: set(f), required: true, 'aria-invalid': !!bad[f], 'aria-describedby': bad[f] ? `w-${f}-bad` : undefined, ...more,
  })
  const slip = (f: Field) => bad[f] && <p className="bad" id={`w-${f}-bad`}>{bad[f]}</p>
  const sent = state === 'sent'
  const mood: Mood = sent ? 'away' : state === 'sending' ? 'busy' : Object.values(bad).some(Boolean) ? 'oops' : state === 'failed' ? 'sorry' : 'idle'

  return (
    <div className="letter" data-state={state} ref={root}>
      <Owl mood={mood} here={here} form={form} />
      <form ref={form} onSubmit={send} noValidate aria-label="Write to me" {...(sent ? { inert: '' } : {})}>
        <svg className="stamp" viewBox="0 0 54 64" aria-hidden>
          <defs><linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c4f96" /><stop offset="0.55" stopColor="#e58a8d" /><stop offset="1" stopColor="#ffc48c" /></linearGradient></defs>
          <rect x="1.5" y="1.5" width="51" height="61" fill="#fff" stroke="#8d9ac6" strokeWidth="3" strokeDasharray="0.1 4.67" strokeLinecap="round" />
          <rect x="6" y="6" width="42" height="52" fill="url(#st)" /><circle cx="27" cy="36" r="8" fill="#fff0c4" />
          <path d="M6 58V45q4-6 10-3 4-7 11-2 6-5 11 1 6-3 10 3v14Z" fill="#fff" fillOpacity="0.92" />
        </svg>
        <p className="hi display">Hi Saagnik,</p>
        <div className="line"><label htmlFor="w-name">My name is</label><input {...field('name', { placeholder: 'your name', autoComplete: 'name', maxLength: 100 })} /></div>
        {slip('name')}
        <label className="sr" htmlFor="w-message">Your message</label>
        <textarea rows={4} data-lenis-prevent {...field('message', { placeholder: 'Write your message here', maxLength: 5000 })} />
        {slip('message')}
        <div className="line"><label htmlFor="w-email">Reply to me at</label><input {...field('email', { placeholder: 'your email', type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 200 })} /></div>
        {slip('email')}
        <input type="checkbox" name="botcheck" tabIndex={-1} aria-hidden style={{ display: 'none' }} />
        <div className="go">
          <button className="pill" type="submit" aria-disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
          <p>Or email <a href={`mailto:${profile.email}`}>{profile.email}</a></p>
        </div>
      </form>
      <div className="note" role="status">
        {sent && <div className="done" ref={done} tabIndex={-1}><strong className="display">Message sent</strong><p>Thank you, {v.name.trim()}. I’ll reply to {v.email.trim()}.</p><button className="pill ghost" type="button" onClick={again}>Write another</button></div>}
        {state === 'failed' && <p className="slip">It didn’t send. Your message is still here, so please try again, or <a href={mailto(v)}>send it from your mail app</a>.</p>}
        {state === 'mail' && <p className="slip">Your mail app should open with this message ready. Press send there.</p>}
      </div>
    </div>
  )
}
