// ML Sentinel as one picture: a payment travels from the sender, past an AI guard, to the bank.
// You see it get through or get stopped. The AI blocks a stolen card, a new trick fools it, the
// system notices, trains a new AI, tests both, and the better one stops the same trick.
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { motionOK } from '../lib/scroll'
import { step } from './director'
import { Guide, Say, Scene } from './kit'
import type { Demo } from './types'

const GREEN = '#1f7a47', RED = '#c93a33', INK = '#101b3a', BLUE = '#3d6df0', AMBER = '#a55f0c'
type Tone = 'calm' | 'good' | 'bad' | 'warn' | 'learn'
const TONE: Record<Tone, string> = { calm: INK, good: GREEN, bad: RED, warn: AMBER, learn: BLUE }
type Card = { id: number; what: string; sum: string; at: '14%' | '32%' | '86%'; stop?: boolean; in?: boolean }
type S = { say: string; part: number; scene: 'road' | 'learn' | 'test'; thief: boolean; card: Card | null; guard: string; tone: Tone; bank: string; bankTone: Tone; won: boolean; fresh: boolean }
const START: S = { say: 'You pay with your card. An AI checks it first.', part: 0, scene: 'road', thief: false, card: null, guard: 'AI guard', tone: 'calm', bank: 'Your bank', bankTone: 'calm', won: false, fresh: false }

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const BAG = 'M5 8h14l1 12H4zM8.5 8V7a3.5 3.5 0 0 1 7 0v1'
const MASK = 'M2.500 9.200c3-1.700 6-1.700 9.500-.4 3.500-1.300 6.500-1.300 9.500.4 0 4.600-1.800 7.300-4.800 7.300-2.200 0-3.200-2-4.700-2s-2.500 2-4.700 2c-3 0-4.800-2.700-4.800-7.300zM6.500 11.800c1-.7 2.100-.7 3.100.2M17.500 11.800c-1-.7-2.100-.7-3.100.2'
const BANK = 'M3 9.500 12 4l9 5.500zM5.500 10v7M10 10v7M14 10v7M18.500 10v7M3.500 20h17'
const SHIELD = 'M12 2.800 20 5.800v5.400c0 5-3.200 8.400-8 10.200-4.800-1.800-8-5.200-8-10.200V5.800z'
const MARK: Record<Tone, string> = { calm: '', good: 'M8.5 11.8l2.500 2.500 4.600-5', bad: 'M9.300 9l5.400 5.400m0-5.400-5.400 5.400', warn: 'M12 8v4.500M12 15.800v.1', learn: '' }

function Shield({ tone, learning = false, size }: { tone: Tone; learning?: boolean; size: string }) {
  return (
    <span className={`relative grid place-items-center rounded-full text-white transition-colors duration-300 ${size}`} style={{ background: TONE[tone], boxShadow: `0 18px 36px -16px ${TONE[tone]}` }}>
      <Icon d={SHIELD + MARK[tone]} />
      {learning && (
        <svg viewBox="0 0 100 100" className="absolute -inset-[11%] h-[122%] w-[122%] -rotate-90">
          <circle cx="50" cy="50" r="47" fill="none" stroke={BLUE} strokeOpacity="0.2" strokeWidth="4" />
          <circle cx="50" cy="50" r="47" fill="none" stroke={BLUE} strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray="1" className="sc-ring" />
        </svg>
      )}
    </span>
  )
}
const Label = ({ children, tone = 'calm' }: { children: string; tone?: Tone }) => (
  <span className="fl-label text-[15px] font-medium leading-tight transition-colors duration-300 sm:text-[20px]" style={{ color: TONE[tone] }}>{children}</span>
)

function App({ onEnd }: { onEnd: () => void }) {
  const [s, setS] = useState(START)
  const steps = [
    step('', async (d) => {
      const set = (p: Partial<S>) => d.act(() => setS((o) => ({ ...o, ...p })))
      const move = (p: Partial<Card>, q: Partial<S> = {}) => d.act(() => setS((o) => ({ ...o, ...q, card: o.card && { ...o.card, ...p } })))
      let id = 0
      // a payment sets off and waits in front of the guard
      const send = async (what: string, sum: string, p: Partial<S>) => {
        await set({ card: { id: ++id, what, sum, at: '14%' }, guard: 'AI guard', tone: 'calm', bank: 'Your bank', bankTone: 'calm', ...p })
        await d.wait(750); await move({ at: '32%' }); await d.wait(1500)
      }
      await d.wait(700)
      await send('Groceries', '₹640', {})
      await move({ at: '86%' }, { tone: 'good', guard: 'Looks fine', say: 'It looks normal, so it goes through.' }); await d.wait(800)
      await move({ in: true }, { bank: '₹640 paid', bankTone: 'good' }); await d.wait(1700)
      await send('Stolen card', '₹92,000', { thief: true, say: 'A thief tries to pay with a stolen card.' })
      await move({ stop: true }, { tone: 'good', guard: 'Blocked!', bank: 'Money safe', bankTone: 'good', say: 'The AI knows this trick, so it blocks it.' }); await d.wait(3000)

      await send('Fake refund', '₹8,999', { part: 1, say: 'Now the thief tries a new trick: a fake refund.' })
      await move({ at: '86%' }, { tone: 'bad', guard: 'Fooled', say: 'The AI has never seen it, so it gets through.' }); await d.wait(800)
      await move({ in: true }, { bank: '₹8,999 stolen', bankTone: 'bad' }); await d.wait(2800)

      await set({ part: 2, card: null, tone: 'warn', guard: 'Something changed', bank: 'Your bank', bankTone: 'calm', say: 'My system notices that payments have changed.' }); await d.wait(2900)
      await set({ scene: 'learn', say: 'So it trains a new AI on the newest payments.' }); await d.wait(3100)
      await set({ scene: 'test', say: 'The old AI and the new AI take the same test.' }); await d.wait(3200)
      await set({ won: true, say: 'The new one is better, so it takes over.' }); await d.wait(2700)
      await set({ scene: 'road', card: null, fresh: true, tone: 'calm', guard: 'New AI guard', say: 'The thief tries the fake refund again.' }); await d.wait(300)
      await send('Fake refund', '₹9,400', { guard: 'New AI guard' })
      await move({ stop: true }, { tone: 'good', guard: 'Blocked!', bank: 'Money safe', bankTone: 'good', say: 'This time, it gets blocked.' }); await d.wait(2600)
    }),
  ]
  const c = s.card, quiet = s.part === 2 && !s.fresh

  return (
    <Scene steps={steps} onEnd={onEnd}>
      <div className="flex h-full flex-col">
        <Say>{s.say}</Say>
        <div className="min-h-0 flex-1 px-3 py-2 sm:px-6 sm:py-3">
          <div className="relative h-full overflow-hidden rounded-2xl bg-[#eaf0fc]">
            <AnimatePresence initial={false} mode="wait">
              {s.scene === 'road' ? (
                <motion.div key="road" className="absolute inset-0" initial={motionOK ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <span className="fl-road" />
                  <div className="fl-at transition-opacity duration-500" style={{ ['--p' as string]: '14%', opacity: quiet ? 0.35 : 1 }}>
                    <span className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-[0_10px_24px_-14px_rgba(16,27,58,0.5)] transition-colors duration-300 sm:h-[6.5rem] sm:w-[6.5rem]" style={{ color: s.thief ? RED : INK }}><Icon d={s.thief ? MASK : BAG} /></span>
                    <Label tone={s.thief ? 'bad' : 'calm'}>{s.thief ? 'Thief' : 'You'}</Label>
                  </div>
                  <div className="fl-at" style={{ ['--p' as string]: '50%' }}>
                    <Shield tone={s.tone} size="h-20 w-20 sm:h-36 sm:w-36" />
                    <Label tone={s.tone}>{s.guard}</Label>
                  </div>
                  <div className="fl-at transition-opacity duration-500" style={{ ['--p' as string]: '86%', opacity: quiet ? 0.35 : 1 }}>
                    <span className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-[0_10px_24px_-14px_rgba(16,27,58,0.5)] transition-colors duration-300 sm:h-[6.5rem] sm:w-[6.5rem]" style={{ color: TONE[s.bankTone] }}><Icon d={BANK} /></span>
                    <Label tone={s.bankTone}>{s.bank}</Label>
                  </div>
                  {c && (
                    <div key={c.id} className="fl-at fl-move z-10" style={{ ['--p' as string]: c.at, opacity: c.in ? 0 : 1, scale: c.in ? '0.4' : '1' }}>
                      <div className="sc-appear w-max rounded-xl bg-white px-3.5 py-2 text-center leading-tight shadow-[0_0_0_1.5px_rgba(16,27,58,0.1),0_16px_30px_-14px_rgba(16,27,58,0.55)] sm:px-5 sm:py-3" style={c.stop ? { boxShadow: `0 0 0 2.5px ${RED}, 0 16px 30px -14px ${RED}` } : undefined}>
                        <span className="block text-[13.5px] font-medium text-ink sm:text-[17px]">{c.what}</span>
                        <span className={`text-[13px] tabular-nums sm:text-[16px] ${c.stop ? 'line-through' : ''}`} style={{ color: c.stop ? RED : 'rgb(var(--ink) / 0.72)' }}>{c.sum}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : s.scene === 'learn' ? (
                <motion.div key="learn" className="absolute inset-0 flex flex-col items-center justify-center gap-7 sm:gap-10" initial={motionOK ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Shield tone="learn" learning size="h-28 w-28 sm:h-40 sm:w-40" />
                  <span className="text-[17px] font-medium leading-none sm:text-[22px]" style={{ color: BLUE }}>New AI, learning the new trick</span>
                </motion.div>
              ) : (
                <motion.div key="test" className="absolute inset-0 grid grid-cols-2 items-center" initial={motionOK ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  {([['Old AI', 'bad', 'Misses the fake refund'], ['New AI', 'good', 'Catches the fake refund']] as const).map(([n, tone, r], i) => (
                    <div key={n} className="flex flex-col items-center gap-3 px-2 text-center transition-all duration-500 sm:gap-5" style={{ opacity: s.won && i === 0 ? 0.35 : 1, transform: s.won && i === 1 ? 'scale(1.08)' : 'none' }}>
                      <span className="text-[17px] font-medium leading-none text-ink sm:text-[22px]">{n}</span>
                      <Shield tone={tone} size="h-20 w-20 sm:h-32 sm:w-32" />
                      <span className="max-w-[9.500rem] text-[15px] font-medium leading-tight sm:max-w-none sm:text-[20px]" style={{ color: TONE[tone] }}>{r}</span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <Guide parts={['An AI blocks fraud', 'Thieves find a new trick', 'The AI updates itself']} at={s.part} />
      </div>
    </Scene>
  )
}

export const sentinel: Demo = { title: 'ML Sentinel', note: 'Example payments', App }
