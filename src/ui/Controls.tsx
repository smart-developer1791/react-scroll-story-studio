import { ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { clamp } from '../engine/story'

export function Select({ label, value, onChange, children }: {
  label: string; value: string; onChange: (value: string) => void; children: ReactNode
}) {
  return <label className="field">
    <span>{label}</span>
    <span className="select-wrap">
      <select value={value} onChange={event => onChange(event.currentTarget.value)}>{children}</select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  </label>
}

export function NumberField({ label, value, min, max, step = 1, change, suffix, integer = false }: {
  label: string; value: number; min: number; max: number; step?: number; change: (value: number) => void;
  suffix?: string; integer?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return <label className="field">
    <span>{label}</span>
    <span className="number-wrap">
      <input type="number" min={min} max={max} step={step} value={draft ?? Math.round(value * 1000) / 1000}
        onChange={event => setDraft(event.currentTarget.value)}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
        onBlur={() => {
          const parsed = Number(draft)
          const next = clamp(integer ? Math.round(parsed) : parsed, min, max)
          if (draft?.trim() && Number.isFinite(parsed) && next !== value) change(next)
          setDraft(null)
        }} />
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  </label>
}

export function TextField({ label, value, change, maxLength = 72, multiline = false, pattern }: {
  label: string; value: string; change: (value: string) => void; maxLength?: number; multiline?: boolean; pattern?: RegExp
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    const next = draft?.trim()
    if (next && next !== value && (!pattern || pattern.test(next))) change(next)
    setDraft(null)
  }
  return <label className="field">
    <span>{label}</span>
    {multiline ? <textarea rows={3} value={draft ?? value} maxLength={maxLength}
      onChange={event => setDraft(event.currentTarget.value)} onBlur={commit} />
      : <input type="text" value={draft ?? value} maxLength={maxLength}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
        onChange={event => setDraft(event.currentTarget.value)} onBlur={commit} />}
  </label>
}

export function Dialog({ title, close, children, wide = false }: {
  title: string; close: () => void; children: ReactNode; wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} className={wide ? 'dialog dialog-wide' : 'dialog'} aria-labelledby={id}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="dialog-inner">
      <div className="dialog-head">
        <h2 id={id}>{title}</h2>
        <button className="icon-button" type="button" onClick={close} aria-label="Close dialog"><X size={17} /></button>
      </div>
      {children}
    </div>
  </dialog>
}

