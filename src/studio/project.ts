import { useCallback, useEffect, useState, type DetailedHTMLProps, type HTMLAttributes } from 'react'
import type { ScrollStoryElement } from '../engine/element'
import { LIMITS, NEUTRAL, NEUTRAL_CAMERA, readStory, type Chapter, type Frame, type Motion, type Story, type TextLayer } from '../engine/story'
import { expedition } from '../examples/expedition'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'scroll-story': DetailedHTMLProps<HTMLAttributes<ScrollStoryElement>, ScrollStoryElement>
    }
  }
}

const storageKey = 'scroll-story-studio.project.v1'
export const makeId = (kind: string) => kind + '-' +
  [...crypto.getRandomValues(new Uint32Array(2))].map(value => value.toString(16).padStart(8, '0')).join('')
export const example = () => expedition(import.meta.env.BASE_URL)

export function newText(content = 'Your heading'): TextLayer {
  return {
    id: makeId('text'), name: 'Heading', type: 'text', text: content, align: 'left', style: 'heading',
    ink: '#f5f8ee', size: 10, rect: { x: 8, y: 30, width: 78, height: 30 }, depth: 0, hidden: false,
    frames: [{ time: 0, easing: 'smooth', pose: NEUTRAL }],
  }
}

export function newChapter(name: string): Chapter {
  return { id: makeId('chapter'), name, length: 110, blend: 15, background: '#102029',
    camera: [{ time: 0, easing: 'smooth', pose: NEUTRAL_CAMERA }], layers: [newText(name)] }
}

export const newStory = (): Story => ({ version: 1, title: 'Untitled story', chapters: [newChapter('Opening chapter')] })

function readDraft() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) return readStory(JSON.parse(raw))
  } catch { /* The sample remains available if a draft cannot be opened. */ }
  return example()
}

type History = { current: Story; past: Story[]; future: Story[] }

export function useProject() {
  const [history, setHistory] = useState<History>(() => ({ current: readDraft(), past: [], future: [] }))
  const [storageWarning, setStorageWarning] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(history.current))
      setStorageWarning(false)
    } catch { setStorageWarning(true) }
  }, [history.current])

  const commit = useCallback((edit: (current: Story) => Story) => setHistory(previous => {
    const current = edit(previous.current)
    return current === previous.current ? previous : {
      current, past: [...previous.past.slice(-23), previous.current], future: [],
    }
  }), [])
  const undo = useCallback(() => setHistory(previous => {
    const current = previous.past.at(-1)
    return current ? { current, past: previous.past.slice(0, -1), future: [previous.current, ...previous.future] } : previous
  }), [])
  const redo = useCallback(() => setHistory(previous => {
    const [current, ...future] = previous.future
    return current ? { current, past: [...previous.past, previous.current], future } : previous
  }), [])
  return { story: history.current, commit, undo, redo, canUndo: !!history.past.length, canRedo: !!history.future.length, storageWarning }
}

export function putFrame<T extends Motion>(frames: Frame<T>[], time: number, pose: T) {
  const old = frames.find(frame => frame.time === time)
  if (!old && frames.length >= LIMITS.keys) return frames
  return [...frames.filter(frame => frame.time !== time), { time, pose, easing: old?.easing ?? 'smooth' as const }]
    .sort((a, b) => a.time - b.time)
}

export function moveFrame<T extends Motion>(frames: Frame<T>[], from: number, to: number) {
  const old = frames.find(frame => frame.time === from)
  if (!old) return frames
  return [...frames.filter(frame => frame.time !== from && frame.time !== to), { ...old, time: to }].sort((a, b) => a.time - b.time)
}

export const percent = (time: number) => (time / 10).toFixed(1).replace(/\.0$/, '') + '%'
