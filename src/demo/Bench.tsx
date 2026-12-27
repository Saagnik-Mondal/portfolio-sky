// ragbench for someone who has never heard of search quality. First the problem: one page out of
// 5,183 has the answer. Then why the way you search matters, with one everyday question. Then the
// real test, and what the AI learned: when to say "I don't know". The question and the two pages it
// finds are an example. The scores are real (SciFact, 300 questions): nDCG@10 of 0.669, 0.721, 0.726
// and 0.696, shown out of 100; 15.7% then 54% of questions answered, about 84% of them right.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { motionOK } from '../lib/scroll'
import { step } from './director'
import { Guide, Say, Scene } from './kit'
import type { Demo } from './types'

const GREEN = '#1f7a47', RED = '#c93a33', BLUE = '#3d6df0', AMBER = '#a55f0c', INK = '#101b3a'
const EASE = [0.22, 1, 0.36, 1] as const
const PAGES = 5183, RIGHT = 45 // about 84% of 54
const WAYS = [['Words', 67], ['Meaning', 72], ['Both together', 73], ['Both + a double-check', 70]] as const

type S = { say: string; part: number; scene: 'pages' | 'try' | 'race' | 'dots'; show: boolean; words: 0 | 1 | 2; meaning: 0 | 1 | 2; run: boolean; pick: 'none' | 'win' | 'slow'; answered: number; marked: boolean; idk: boolean }
const START: S = { say: 'You ask an AI a question.', part: 0, scene: 'pages', show: false, words: 0, meaning: 0, run: false, pick: 'none', answered: 0, marked: false, idk: false }

/** Every page in the test, drawn for real: 5,183 of them. One is the page with the answer. */
function Pages({ show }: { show: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [spot, setSpot] = useState<[number, number]>([0.7, 0.62])
  useEffect(() => {
    const el = ref.current!
    const draw = () => {
      const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2)
      if (!w || !h) return
      el.width = w * dpr; el.height = h * dpr
      const g = el.getContext('2d')!; g.scale(dpr, dpr)
      let cols = Math.floor(Math.sqrt((PAGES * w) / (h * 0.78)))
      while (Math.ceil(PAGES / cols) * ((w / cols) * 1.28) > h) cols++
      const cw = w / cols, ch = Math.min(h / Math.ceil(PAGES / cols), cw * 1.5), rows = Math.ceil(PAGES / cols), top = (h - rows * ch) / 2
      g.fillStyle = '#aebfe6'
      for (let i = 0; i < PAGES; i++) g.fillRect((i % cols) * cw + cw * 0.18, top + Math.floor(i / cols) * ch + ch * 0.16, cw * 0.64, ch * 0.68)
      const c = Math.floor(cols * 0.7), r = Math.floor(rows * 0.66)
      setSpot([((c + 0.5) * cw) / w, (top + (r + 0.5) * ch) / h])
    }
    draw()
    const ro = new ResizeObserver(draw); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <>
      <canvas ref={ref} className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] sm:inset-4 sm:h-[calc(100%-2rem)] sm:w-[calc(100%-2rem)]" />
      <div className="absolute inset-3 sm:inset-4">
        <div className="absolute transition-all duration-700" style={{ left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%`, opacity: show ? 1 : 0, transform: `translate(-50%, -50%) scale(${show ? 1 : 0.2})` }}>
          <Page color={GREEN} className="h-14 w-11 sm:h-[4.5rem] sm:w-14" />
          <span className="absolute left-1/2 top-[calc(100%+0.5rem)] w-max -translate-x-1/2 rounded-full px-3 py-1.5 text-[13px] font-medium leading-none text-white sm:text-[15px]" style={{ background: GREEN }}>The answer</span>
        </div>
      </div>
    </>
  )
}
function Page({ color, className }: { color: string; className: string }) {
  return (
    <svg viewBox="0 0 28 36" className={`drop-shadow-[0_8px_12px_rgba(16,27,58,0.35)] ${className}`} aria-hidden>
      <rect x="1.500" y="1.500" width="25" height="33" rx="3.500" fill="#fff" stroke={color} strokeWidth="2.400" />
      <path d="M7 10.500h14M7 16h10.500M7 21.500h14M7 27h7" stroke={color} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
const Mark = ({ children }: { children: ReactNode }) => <mark className="rounded bg-[#ffe08a] px-1 text-ink">{children}</mark>
const Question = ({ lit = false }: { lit?: boolean }) => (
  <p className="w-max max-w-full rounded-2xl bg-ink px-5 py-3 text-[17px] font-medium leading-tight text-white shadow-[0_18px_40px_-16px_rgba(16,27,58,0.7)] sm:px-7 sm:py-4 sm:text-[24px]" style={{ background: INK }}>
    How do I {lit ? <Mark>treat</Mark> : 'treat'} a {lit ? <Mark>cold</Mark> : 'cold'}?
  </p>
)

/** One way of searching: what it looks for, the page it finds, and whether that is any use. */
function Way({ name, how, state, good, verdict, children }: { name: string; how: string; state: 0 | 1 | 2; good: boolean; verdict: string; children: ReactNode }) {
  const c = good ? GREEN : RED
  return (
    <div className="flex min-h-0 flex-col items-center justify-center gap-2 rounded-2xl bg-[#eaf0fc] px-3 py-3 text-center transition-opacity duration-500 sm:gap-4 sm:px-6" style={{ opacity: state ? 1 : 0.4 }}>
      <p className="text-[15px] font-medium leading-tight text-ink sm:text-[19px]">{name}<span className="block text-[13px] font-normal text-ink/70 sm:mt-1 sm:text-[15px]">{how}</span></p>
      <div className="grid min-h-[3.4rem] w-full max-w-[20rem] place-items-center rounded-xl px-4 py-2.5 text-[15.5px] font-medium leading-snug text-ink transition-all duration-500 sm:min-h-[5.500rem] sm:text-[20px]" style={{ background: state ? '#fff' : 'transparent', boxShadow: state === 2 ? `0 0 0 2.5px ${c}` : state ? '0 14px 28px -18px rgba(16,27,58,0.6)' : 'inset 0 0 0 1.5px rgb(16 27 58 / 0.15)' }}>
        {state > 0 && <span className="sc-appear">{children}</span>}
      </div>
      <span className="rounded-full px-3.5 py-2 text-[13.5px] font-medium leading-none text-white transition-all duration-300 sm:text-[16px]" style={{ background: c, opacity: state === 2 ? 1 : 0, transform: state === 2 ? 'none' : 'translateY(6px)' }}>{verdict}</span>
    </div>
  )
}
const Key = ({ color, children }: { color: string; children: ReactNode }) => <span className="flex items-center gap-2 whitespace-nowrap text-[13.5px] leading-none text-ink sm:text-[16px]"><i className="h-3 w-3 rounded-full sm:h-3.5 sm:w-3.5" style={{ background: color }} />{children}</span>

function App({ onEnd }: { onEnd: () => void }) {
  const [s, setS] = useState(START)
  const steps = [
    step('', async (d) => {
      const set = (p: Partial<S>) => d.act(() => setS((o) => ({ ...o, ...p })))
      await d.wait(1500)
      await set({ say: 'The AI has 5,183 pages to look through.' }); await d.wait(2700)
      await set({ say: 'It must find the one page with the answer.', show: true }); await d.wait(2900)

      await set({ part: 1, scene: 'try', say: 'The AI can search in two ways.' }); await d.wait(2700)
      await set({ words: 1, say: 'Searching by words finds pages with the same words.' }); await d.wait(2700)
      await set({ words: 2, say: 'But the same words can be about something else.' }); await d.wait(2700)
      await set({ meaning: 1, say: 'Searching by meaning finds pages with the same idea.' }); await d.wait(2700)
      await set({ meaning: 2, say: 'It works even when the words are different.' }); await d.wait(2500)
      await set({ scene: 'race', say: 'I tested each way of searching on 300 questions.' }); await d.wait(700)
      await set({ run: true }); await d.wait(2700)
      await set({ pick: 'win', say: 'Using both together worked best.' }); await d.wait(2500)
      await set({ pick: 'slow', say: 'An extra double-check was 50 times slower, and no better.' }); await d.wait(3300)

      await set({ part: 2, scene: 'dots', say: 'But an AI must also know when it could be wrong.' }); await d.wait(2700)
      await set({ answered: 16, say: 'At first, my AI could answer only 16 of 100 questions.' }); await d.wait(2900)
      await set({ answered: 54, say: 'I taught it when to trust itself. Now it answers 54.' }); await d.wait(3000)
      await set({ marked: true, say: 'About 84% of those answers are right.' }); await d.wait(2900)
      await set({ idk: true, say: 'For the rest, it says “I don’t know” instead of guessing.' }); await d.wait(3000)
    }),
  ]
  const dot = (i: number) => (i >= s.answered ? (s.idk ? '#7f8cb0' : 'rgb(var(--ink) / 0.14)') : !s.marked ? BLUE : i < RIGHT ? GREEN : RED)
  const fade = { initial: motionOK ? { opacity: 0 } : (false as const), animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.28 } }

  return (
    <Scene steps={steps} onEnd={onEnd}>
      <div className="flex h-full flex-col">
        <Say>{s.say}</Say>
        <div className="relative min-h-0 flex-1 px-3 py-2 sm:px-6 sm:py-3">
          <AnimatePresence mode="wait" initial={false}>
            {s.scene === 'pages' ? (
              <motion.div key="pages" className="relative h-full overflow-hidden rounded-2xl bg-[#eaf0fc]" {...fade}>
                <Pages show={s.show} />
                <div className="absolute inset-x-3 top-[13%] flex justify-center"><Question /></div>
              </motion.div>
            ) : s.scene === 'try' ? (
              <motion.div key="try" className="flex h-full flex-col items-center gap-2.5 sm:gap-4" {...fade}>
                <Question lit={s.words > 0 && s.meaning === 0} />
                <div className="grid min-h-0 w-full flex-1 grid-rows-2 gap-2.5 sm:grid-cols-2 sm:grid-rows-1 sm:gap-4">
                  <Way name="Search by words" how="Looks for the same words" state={s.words} good={false} verdict="Wrong topic"><Mark>Treat</Mark> your <Mark>cold</Mark> feet to warm socks</Way>
                  <Way name="Search by meaning" how="Looks for the same idea" state={s.meaning} good verdict="Right topic">Rest and fluids for a runny nose</Way>
                </div>
              </motion.div>
            ) : s.scene === 'race' ? (
              <motion.ol key="race" className="flex h-full flex-col justify-evenly rounded-2xl bg-[#eaf0fc] px-4 py-2 sm:px-8" {...fade}>
                {WAYS.map(([name, score], i) => {
                  const win = s.pick !== 'none' && i === 2, slow = s.pick === 'slow' && i === 3, c = win ? GREEN : slow ? AMBER : INK
                  return (
                    <li key={name} className="grid items-center gap-x-6 gap-y-2 transition-opacity duration-500 sm:grid-cols-[12.500rem_minmax(0,1fr)]" style={{ opacity: s.pick !== 'none' && !win && !slow ? 0.42 : 1 }}>
                      <span className="flex items-baseline justify-between text-[15px] font-medium leading-tight text-ink sm:block sm:text-[18px]">{name}<span className="text-[13px] font-medium transition-opacity duration-300 sm:block sm:pt-1 sm:text-[15px]" style={{ color: c, opacity: win || slow ? 1 : 0 }}>{slow ? '50× slower' : 'Best'}</span></span>
                      {/* the closer it gets to the page, the better the search */}
                      <span className="relative block h-10 pr-12 sm:h-12 sm:pr-14">
                        <span className="relative block h-full">
                          <i className="absolute inset-x-0 top-1/2 border-t-[3px] border-dotted border-ink/20" />
                          <motion.i className="absolute left-0 top-1/2 -mt-[1.5px] h-[3px] rounded-full transition-colors duration-500" style={{ background: c }} initial={false} animate={{ width: s.run ? `${score}%` : '0%' }} transition={{ duration: motionOK ? 1.9 : 0, ease: EASE, delay: motionOK ? i * 0.12 : 0 }} />
                          <motion.span className="absolute top-1/2 -ml-5 -mt-5 grid h-10 w-10 place-items-center rounded-full text-[16px] font-medium leading-none tabular-nums text-white transition-colors duration-500 sm:-ml-6 sm:-mt-6 sm:h-12 sm:w-12 sm:text-[19px]" style={{ background: c }} initial={false} animate={{ left: s.run ? `${score}%` : '6%' }} transition={{ duration: motionOK ? 1.9 : 0, ease: EASE, delay: motionOK ? i * 0.12 : 0 }}><span className="transition-opacity duration-300" style={{ opacity: s.run ? 1 : 0, transitionDelay: '0.9s' }}>{score}</span></motion.span>
                        </span>
                        <Page color={GREEN} className="absolute right-0 top-1/2 h-9 w-7 -translate-y-1/2 sm:h-11 sm:w-[2.1rem]" />
                      </span>
                    </li>
                  )
                })}
                <li className="text-right text-[13px] leading-tight text-ink/70 sm:text-[15px]">Closer to the page is better. Scores are out of 100.</li>
              </motion.ol>
            ) : (
              <motion.div key="dots" className="grid h-full grid-rows-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-[#eaf0fc] p-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-1 sm:gap-10 sm:p-8" {...fade}>
                <p className="flex items-baseline gap-3 leading-none text-ink transition-opacity duration-500 sm:block" style={{ opacity: s.answered ? 1 : 0 }}>
                  <span className="text-[52px] font-medium tabular-nums tracking-[-0.03em] sm:text-[104px]">{s.answered}</span>
                  <span className="text-[15px] leading-tight sm:mt-3 sm:block sm:text-[19px]">of 100 questions answered</span>
                </p>
                <div className="flex h-full min-h-0 flex-col items-center justify-center gap-4 sm:gap-6">
                  <ul className="grid w-full max-w-[15.500rem] grid-cols-10 gap-[0.42rem] sm:max-w-none sm:grid-cols-[repeat(20,minmax(0,1fr))] sm:gap-2.5">
                    {Array.from({ length: 100 }, (_, i) => (
                      <li key={i} className="aspect-square rounded-full" style={{ background: dot(i), transform: i < s.answered ? 'scale(1.06)' : 'scale(0.82)', transition: motionOK ? 'background-color .45s, transform .5s cubic-bezier(.22,1,.36,1)' : 'none', transitionDelay: motionOK ? `${(s.idk ? 0 : s.marked ? i : Math.max(0, s.answered > 16 ? i - 16 : i)) * 14}ms` : '0ms' }} />
                    ))}
                  </ul>
                  <p className="flex flex-wrap justify-center gap-x-5 gap-y-2.5 sm:gap-x-8">
                    {!s.answered ? <Key color="rgb(var(--ink) / 0.2)">100 questions</Key> : s.marked ? <><Key color={GREEN}>Right</Key><Key color={RED}>Wrong</Key></> : <Key color={BLUE}>Answered</Key>}
                    {s.idk && <Key color="#7f8cb0">“I don’t know”</Key>}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <Guide parts={['Find the right page', 'Find the best way to search', 'Know when it’s unsure']} at={s.part} />
      </div>
    </Scene>
  )
}

export const bench: Demo = { title: 'ragbench', note: 'Results on SciFact', tag: 'Example question, real scores', App }
