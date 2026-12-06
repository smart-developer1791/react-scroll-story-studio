import { Download, FilePlus2, Mountain, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { LIMITS, readStory, type Story } from '../engine/story'
import { portableStory, saveFile } from '../studio/export'
import { example, newStory } from '../studio/project'
import { Dialog, TextField } from './Controls'

export default function ProjectDialog({ story, title, load, close }: {
  story: Story; title: (value: string) => void; load: (value: Story) => void; close: () => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef(0)

  async function open(file?: File) {
    if (!file) return
    const id = ++request.current
    setBusy(false)
    if (file.size > LIMITS.projectBytes) { setError('Use a project file up to 16 MB.'); return }
    try {
      const value = readStory(JSON.parse(await file.text()))
      if (id === request.current) load(value)
    } catch (error) {
      if (id === request.current) setError(error instanceof SyntaxError ? 'Choose a valid JSON project file.'
        : error instanceof Error ? error.message : 'The project could not load.')
    }
  }

  async function download() {
    const id = ++request.current
    setBusy(true)
    setError('')
    try {
      const value = await portableStory(story)
      if (id === request.current) saveFile('scroll-story.json', JSON.stringify(value, null, 2), 'application/json')
    } catch (error) {
      if (id === request.current) setError(error instanceof Error ? error.message : 'The project could not be downloaded.')
    } finally {
      if (id === request.current) setBusy(false)
    }
  }

  function replace(value: Story) {
    request.current++
    load(value)
  }

  return <Dialog title="Project" close={() => { request.current++; close() }}>
    <TextField label="Story title" value={story.title} change={title} maxLength={80} />
    <div className="project-buttons">
      <button type="button" className="button" onClick={() => replace(newStory())}><FilePlus2 size={17} /> New blank story</button>
      <button type="button" className="button" onClick={() => replace(example())}><Mountain size={17} /> Load The Far North</button>
      <label className="button upload"><Upload size={17} /> Import project
        <input type="file" accept=".json,application/json" aria-label="Import project"
          onChange={event => { void open(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></label>
      <button type="button" className="button" disabled={busy} onClick={() => void download()}>
        <Download size={17} />{busy ? 'Preparing project…' : 'Download project'}
      </button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </Dialog>
}
