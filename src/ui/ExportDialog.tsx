import { Clipboard, Download } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Story } from '../engine/story'
import { embedCode, loadRuntime, portableStory, runtimeURL, savePage } from '../studio/export'
import { Dialog } from './Controls'

export default function ExportDialog({ story, close }: { story: Story; close: () => void }) {
  const [format, setFormat] = useState<'file' | 'inline'>('file')
  const [path, setPath] = useState('/assets/scroll-story.js')
  const [prepared, setPrepared] = useState<Story>()
  const [program, setProgram] = useState('')
  const [assetError, setAssetError] = useState('')
  const [runtimeError, setRuntimeError] = useState('')
  const [status, setStatus] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const code = useMemo(() => !prepared || (format === 'inline' && !program) ? ''
    : embedCode(prepared, path, format === 'inline' ? program : undefined), [format, path, prepared, program])

  useEffect(() => {
    let alive = true
    void portableStory(story).then(value => { if (alive) setPrepared(value) }, error => {
      if (alive) setAssetError(error instanceof Error ? error.message : 'Could not prepare the story.')
    })
    return () => { alive = false }
  }, [story])

  useEffect(() => {
    if (format !== 'inline') return
    let alive = true
    void loadRuntime().then(text => { if (alive) { setProgram(text); setRuntimeError('') } },
      () => { if (alive) setRuntimeError('Could not load the widget script. Reopen the dialog to retry.') })
    return () => { alive = false }
  }, [format])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('Copied to clipboard.')
    } catch {
      field.current?.focus()
      field.current?.select()
      setStatus('The code is selected. Copy it with your keyboard.')
    }
  }

  const problem = assetError || (format === 'inline' ? runtimeError : '')
  return <Dialog title="Export story" close={close} wide>
    <div className="segments format-list" role="group" aria-label="Export format">
      <button type="button" aria-pressed={format === 'file'} onClick={() => { setStatus(''); setFormat('file') }}>Script file</button>
      <button type="button" aria-pressed={format === 'inline'} onClick={() => { setStatus(''); setFormat('inline') }}>Single HTML snippet</button>
    </div>
    {format === 'file' && <label className="field"><span>Script path on your site</span>
      <input type="text" value={path} maxLength={600} spellCheck={false}
        onChange={event => { setStatus(''); setPath(event.currentTarget.value) }} /></label>}
    <label className="field"><span>Embed code</span>
      <textarea ref={field} className="code" value={code} readOnly wrap="off" rows={10}
        placeholder={problem ? '' : 'Preparing the story and its images…'} spellCheck={false} /></label>
    {problem && <p className="error" role="alert">{problem}</p>}
    <div className="export-status"><span role="status">{status}</span>
      <a href={import.meta.env.BASE_URL + 'embed-demo.html'} target="_blank" rel="noreferrer">Open HTML demo</a>
    </div>
    <footer className="dialog-footer">
      {format === 'file'
        ? <a className="button" href={runtimeURL} download="scroll-story.js"><Download size={16} /> Download JS</a>
        : <button type="button" className="button" disabled={!code || !prepared} onClick={() => prepared && savePage(prepared, code)}>
          <Download size={16} /> Download HTML
        </button>}
      <button type="button" className="button primary" disabled={!code} onClick={() => void copy()}><Clipboard size={16} /> Copy code</button>
    </footer>
  </Dialog>
}
