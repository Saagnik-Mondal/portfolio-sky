import type { ComponentType } from 'react'

/** A live window: a small app, used by the pointer, that starts over when its scene ends. */
export type Demo = {
  title: string
  note: string
  /** what in the window is real, when it is not all example data */
  tag?: string
  App: ComponentType<{ onEnd: () => void }>
}
