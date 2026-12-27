// ISL Call as a real conversation. Arjun signs, the app reads his hands and suggests the words, he
// taps the right one, and Riya hears it. She answers by speaking, and he sees it in sign language.
import { useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { motionOK } from '../lib/scroll'
import { step } from './director'
import { Btn, Guide, Say, Scene } from './kit'
import { DAY, DUSK, NIGHT, Person } from './Person'
import type { Demo } from './types'

type S = { say: string; part: number; signing: boolean; read: boolean; ask: boolean; sent: boolean; talking: boolean; heard: string; clip: boolean }
const START: S = { say: 'Arjun is Deaf. Riya can hear. This app translates their call.', part: 0, signing: false, read: false, ask: false, sent: false, talking: false, heard: '', clip: false }

function Speech({ children, sound = false }: { children: ReactNode; sound?: boolean }) {
  return (
    <div className="absolute inset-x-2 bottom-3 z-10 flex justify-center sm:bottom-4">
      <p className="sc-appear flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-[15px] font-medium leading-tight text-ink shadow-[0_10px_30px_-10px_rgba(10,14,40,0.6)] sm:px-4 sm:text-[19px]">
        {sound && (
          <span className="flex h-4 items-center gap-[3px]">
            {[0, 1, 2, 3].map((i) => (
              <motion.i key={i} className="w-[3px] rounded-full bg-[#3d6df0]" animate={motionOK ? { height: [5, 15, 7, 12, 5] } : { height: [6, 14, 10, 7][i] }} transition={{ duration: 0.8, repeat: motionOK ? Infinity : 0, delay: i * 0.12 }} />
            ))}
          </span>
        )}
        {children}
      </p>
    </div>
  )
}
const Name = ({ children }: { children: ReactNode }) => <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-[#0c1230]/60 px-2.5 py-1 text-[11.5px] text-white sm:left-3 sm:top-3 sm:text-[13px]">{children}</span>

function App({ onEnd }: { onEnd: () => void }) {
  const [s, setS] = useState(START)
  const set = (p: Partial<S>) => setS((o) => ({ ...o, ...p }))
  const steps = [
    step('', async (d) => {
      await d.wait(3000)
      await d.act(() => set({ say: 'Arjun signs, and the app reads his hands.', signing: true }))
      await d.wait(700)
      await d.act(() => set({ read: true }))
      await d.wait(2300)
      await d.act(() => set({ say: 'The app suggests words. He taps the right one.', ask: true }))
      await d.wait(1300)
      await d.click('yes')
      await d.act(() => set({ part: 1, say: 'Riya hears his words out loud.', ask: false, sent: true, signing: false, read: false }))
      await d.point('rest')
      await d.wait(2300)
      await d.act(() => set({ part: 2, say: 'Riya answers by speaking.', sent: false, talking: true, heard: 'Good' }))
      await d.wait(420)
      await d.act(() => set({ heard: 'Good night!' }))
      await d.wait(2000)
      await d.act(() => set({ say: 'Arjun sees her answer in sign language.', talking: false, clip: true }))
      await d.wait(4800)
    }),
  ]
  return (
    <Scene steps={steps} onEnd={onEnd}>
      <div className="flex h-full flex-col">
        <Say>{s.say}</Say>
        <span data-sc="rest" className="absolute right-4 top-1.5 h-4 w-4" />
        <div className="grid min-h-0 flex-1 grid-rows-2 gap-2 p-3 sm:grid-cols-2 sm:grid-rows-1 sm:gap-3 sm:p-4">
          <div className="relative overflow-hidden rounded-xl">
            <Person clip="thankyou" light={NIGHT} on={s.signing} points={s.read} />
            <Name>Arjun</Name>
            {s.ask && (
              <div className="sc-appear absolute inset-x-2 bottom-3 z-10 mx-auto flex w-fit items-center gap-2 rounded-xl bg-white p-2.5 shadow-[0_10px_30px_-10px_rgba(10,14,40,0.6)] sm:bottom-4 sm:px-3">
                <Btn sc="yes" primary onClick={() => {}} className="h-9 px-3.5 text-[14px] font-medium">Thank you</Btn>
                <Btn sc="no" onClick={() => {}} className="h-9 px-3.5 text-[14px]">Pleased</Btn>
              </div>
            )}
            {s.clip && (
              <motion.div className="absolute inset-0 z-20 overflow-hidden" initial={motionOK ? { clipPath: 'inset(100% 0 0 0)' } : false} animate={{ clipPath: 'inset(0% 0 0 0)' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                <Person clip="goodnight" light={DAY} on />
                <Name>On Arjun’s screen</Name>
                <Speech>Good night!</Speech>
              </motion.div>
            )}
          </div>
          <div className="relative overflow-hidden rounded-xl">
            <Person clip="listening" light={DUSK} talking={s.talking} />
            <Name>Riya</Name>
            {s.sent && <Speech sound>“Thank you”</Speech>}
            {s.heard && <Speech sound={s.talking}>“{s.heard}”</Speech>}
          </div>
        </div>
        <Guide parts={['Arjun signs', 'Riya hears his words', 'He sees her reply in signs']} at={s.part} />
      </div>
    </Scene>
  )
}

export const islCall: Demo = { title: 'ISL Call', note: 'Example call', App }
