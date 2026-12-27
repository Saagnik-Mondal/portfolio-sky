// Pieces for the live windows. Each AI system is a small, real-looking app with example data,
// used by one plain pointer (director.ts) the way a person would use it: click, type, read,
// check. A caption says what is happening, in plain words. The content is an example; the
// results beside it are the real ones.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { motionOK } from '../lib/scroll'
import { director, Cancelled, type Ctl, type Step } from './director'

export const OK = '#2E9B5F'
export const BAD = '#D2483E'
export const WARN = '#C98A12'

/**
 * Plays the steps once the scene is on screen, pausing whenever it scrolls away, then calls
 * `onEnd` (the window starts the scene again from scratch). Shows the pointer and the caption.
 */
export function Scene({ steps, onEnd, parts, children, className = '' }: { steps: Step[]; onEnd: () => void; parts?: [string, string, string]; children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const pointer = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState(steps[0].label)
  const [part, setPart] = useState(0)
  const first = useRef({ steps, onEnd })

  useEffect(() => {
    const ctl: Ctl = { dead: false, visible: false, instant: !motionOK }
    const io = new IntersectionObserver(([e]) => (ctl.visible = e.isIntersecting), { threshold: 0.4 })
    io.observe(root.current!)
    const d = director(root.current!, pointer.current!, ctl)
    const { steps, onEnd } = first.current
    ;(async () => {
      try {
        await d.wait(500)
        for (const s of steps) {
          setLabel(s.label)
          setPart(s.part)
          const t = performance.now()
          await s.run(d)
          if (s.label) await d.wait(Math.max(0, 3000 - (performance.now() - t))) // long enough to read
        }
        if (ctl.instant) return
        await d.wait(2200)
        onEnd()
      } catch (e) {
        if (!(e instanceof Cancelled)) console.error(e)
      }
    })()
    return () => {
      ctl.dead = true
      io.disconnect()
    }
  }, [])

  return (
    <div ref={root} className={`relative flex h-full flex-col ${className}`}>
      {label && <Say>{label}</Say>}
      <div className="relative min-h-0 flex-1">{children}</div>
      {parts && <Guide parts={parts} at={part} />}
      <div ref={pointer} className="sc-pointer" aria-hidden>
        <svg viewBox="0 0 20 22" width="18" height="20">
          <path d="M2.5 1.8v16.4l4.4-4.1 2.9 6.4 2.9-1.3-2.9-6.3 6.1-.3z" />
        </svg>
      </div>
    </div>
  )
}

/** An app window: a quiet title bar, the app, and a line underneath about what is real. */
export function Window({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink/10 bg-[#FCFAF6] text-ink shadow-[0_30px_80px_-34px_rgba(60,30,10,0.35)]">
      <div className="flex items-center gap-3 border-b border-ink/[0.08] px-4 py-2.5">
        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-full bg-ink/[0.12]" />
          ))}
        </span>
        <span className="truncate font-mono text-[11px] tracking-[0.04em] text-ink/55">{title}</span>
        <span className="ml-auto shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/40">example data</span>
      </div>
      {/* like theirs on the home page, the replay can't be clicked: it is shown, not handed over */}
      <div className="sc-win pointer-events-none relative h-[500px] select-none overflow-hidden font-sans text-[13px] leading-relaxed text-ink/85 sm:h-[470px]" aria-hidden>
        {children}
      </div>
      <div className="border-t border-ink/[0.08] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-mute">{note}</div>
    </div>
  )
}

/** "Searching… Reading…", a word at a time with a soft shimmer, while the AI works. */
export function Thinking({ words }: { words: string[] }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!motionOK) return
    const id = setInterval(() => setI((v) => (v + 1) % words.length), 1100)
    return () => clearInterval(id)
  }, [words.length])
  return (
    <div className="flex items-center gap-2 text-[13.5px] sm:text-[16px] text-ink/50">
      <span className="sc-spark" />
      <span key={i} className="sc-shimmer sc-word-in">
        {words[i]}…
      </span>
    </div>
  )
}

export type Tool = { name: string; target?: string; state: 'running' | 'ok' | 'blocked' | 'failed'; note?: string }

/** The AI's tool calls, on a rail: a pulsing dot while running, then green, amber or red. */
export function Tools({ list }: { list: Tool[] }) {
  if (!list.length) return null
  return (
    <ul className="sc-tools">
      {list.map((t, i) => (
        <li key={i} className="sc-tool" data-state={t.state} data-last={i === list.length - 1 ? '' : undefined}>
          <span className="sc-rail">
            <i className="sc-dot" />
            <i className="sc-line" />
          </span>
          <span className="flex min-w-0 items-baseline gap-2 pb-1.5">
            <b className="shrink-0 text-[12.5px] sm:text-[14.500px] font-medium text-ink">{t.name}</b>
            {t.target && <span className="min-w-0 truncate text-[12.5px] sm:text-[14.500px] text-ink/70">{t.target}</span>}
            <span
              className="ml-auto shrink-0 font-medium text-[11.5px] sm:text-[13px]"
              style={{ color: t.state === 'ok' ? '#1f7a47' : t.state === 'blocked' ? '#a55f0c' : t.state === 'failed' ? '#c93a33' : 'rgb(var(--ink) / 0.62)' }}
            >
              {t.note ?? (t.state === 'running' ? 'running' : t.state === 'ok' ? 'done' : t.state)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Marks the running tool as finished. */
export const finish = (list: Tool[], state: Tool['state'] = 'ok', note?: string): Tool[] =>
  list.map((t) => (t.state === 'running' ? { ...t, state, note } : t))

/** A small app button. */
export function Btn({ sc, onClick, children, primary = false, className = '' }: { sc: string; onClick: () => void; children: ReactNode; primary?: boolean; className?: string }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-sc={sc}
      onClick={onClick}
      className={`sc-btn inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-[13.5px] sm:text-[16px] ${
        primary ? 'bg-ink text-paper' : 'border border-ink/10 bg-white text-ink/80'
      } ${className}`}
    >
      {children}
    </button>
  )
}

/** A text field the pointer types into. The real input is invisible; the text and a blinking
 *  caret are drawn over it, so typing never takes focus away from the page. */
export function Field({ sc, value, onChange, placeholder, className = '' }: { sc: string; value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <span className={`sc-field relative block min-w-0 flex-1 ${className}`}>
      <input data-sc={sc} tabIndex={-1} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full opacity-0" />
      <span className="sc-shown block truncate text-[14px] sm:text-[16px]">
        {value ? <span className="sc-val text-ink">{value}</span> : <span className="text-ink/35">{placeholder}</span>}
        <span className="sc-caret" />
      </span>
    </span>
  )
}

/** A chat box: a text field and a Send button. */
export function Composer({ value, onChange, onSend, placeholder, sc = 'chat' }: { value: string; onChange: (v: string) => void; onSend: () => void; placeholder: string; sc?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-ink/10 bg-white p-1.5 pl-3 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
      <Field sc={`${sc}:input`} value={value} onChange={onChange} placeholder={placeholder} />
      <Btn sc={`${sc}:send`} primary onClick={onSend} className="h-7 px-2.5">
        Send
      </Btn>
    </div>
  )
}

/** Keeps a list scrolled to its newest item, smoothly. */
export function useFollow(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: motionOK ? 'smooth' : 'instant' })
  }, [dep])
  return ref
}

/** What is happening, in one large plain sentence at the top of the window. */
export function Say({ children }: { children: string }) {
  return (
    <div className="grid min-h-[3.6rem] shrink-0 items-center px-5 pt-3 sm:min-h-[4rem] sm:px-6" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={children} className="text-[17px] font-medium leading-snug tracking-[-0.01em] text-ink sm:text-[22px]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }} transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
          {children}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/** The whole story in three short lines, always on screen, so a visitor who looks up at any
 *  moment knows what this is about and how far it has got. */
export function Guide({ parts, at }: { parts: [string, string, string]; at: number }) {
  return (
    <ol className="grid shrink-0 grid-cols-3 gap-2 px-3 pb-3 pt-1 sm:gap-4 sm:px-6 sm:pb-5">
      {parts.map((p, i) => (
        <li key={p} className="flex flex-col gap-1.5 sm:gap-2.5">
          <span className="h-1 rounded-full transition-colors duration-500" style={{ background: i <= at ? '#3d6df0' : 'rgb(var(--ink) / 0.12)' }} />
          <span className="text-[12px] font-medium leading-[1.25] transition-colors duration-500 sm:text-[15px]" style={{ color: i === at ? 'rgb(var(--ink))' : 'rgb(var(--ink) / 0.62)' }}>{p}</span>
        </li>
      ))}
    </ol>
  )
}
