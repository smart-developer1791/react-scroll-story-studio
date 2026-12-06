import { CodeXml, FolderOpen, Redo2, Undo2 } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { clamp, LIMITS, NEUTRAL, type Chapter, type Frame, type ImageLayer, type Layer, type LayerBase, type Motion, type Pose, type Story } from './engine/story'
import { makeId, moveFrame, newChapter, newText, putFrame, useProject } from './studio/project'
import { ChapterInspector, TrackInspector, type FrameActions } from './ui/Inspector'
import { Sidebar } from './ui/Sidebar'
import { Stage, StoryScreen } from './ui/Stage'
import { Timeline } from './ui/Timeline'

const ProjectDialog = lazy(() => import('./ui/ProjectDialog'))
const MediaDialog = lazy(() => import('./ui/MediaDialog'))
const ExportDialog = lazy(() => import('./ui/ExportDialog'))
type Modal = 'project' | 'export' | { layer?: ImageLayer }

function swap<T>(items: T[], index: number, delta: -1 | 1) {
  const target = index + delta
  if (index < 0 || target < 0 || target >= items.length) return items
  const list = [...items]
  const item = list[index]
  list[index] = list[target]
  list[target] = item
  return list
}

export default function App() {
  const { story, commit, undo, redo, canUndo, canRedo, storageWarning } = useProject()
  const [chapterId, setChapter] = useState(story.chapters[0].id)
  const [trackId, setTrack] = useState('camera')
  const [panel, setPanel] = useState<'track' | 'chapter'>('track')
  const [time, setTime] = useState(220)
  const [playing, setPlaying] = useState(false)
  const [viewer, setViewer] = useState(false)
  const [modal, setModal] = useState<Modal | null>(null)
  const timeRef = useRef(time)
  const editorScroll = useRef(0)
  const chapter = story.chapters.find(item => item.id === chapterId) ?? story.chapters[0]
  const index = story.chapters.indexOf(chapter)
  const layer = chapter.layers.find(item => item.id === trackId)
  const track = layer?.id ?? 'camera'
  timeRef.current = time

  useEffect(() => {
    if (!playing) return
    let frame = 0, prior = 0, last = timeRef.current
    let position = last
    function tick(now: number) {
      position += prior ? Math.min(70, now - prior) / 5.2 : 0
      prior = now
      if (position >= 1000) {
        setTime(1000)
        setPlaying(false)
        return
      }
      if (position - last >= 5) {
        last = position
        setTime(Math.round(position))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (viewer || modal || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
      event.preventDefault()
      setPlaying(false)
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [modal, redo, undo, viewer])

  function seek(value: number) {
    setPlaying(false)
    setTime(clamp(Math.round(value), 0, 1000))
  }

  function updateChapter(edit: (item: Chapter) => Chapter) {
    setPlaying(false)
    commit(project => ({
      ...project, chapters: project.chapters.map(item => item.id === chapter.id ? edit(item) : item),
    }))
  }

  function updateLayer(edit: (value: Layer) => Layer, id = layer?.id) {
    if (id) updateChapter(item => ({ ...item, layers: item.layers.map(value => value.id === id ? edit(value) : value) }))
  }

  function editFrames(edit: <T extends Motion>(frames: Frame<T>[]) => Frame<T>[]) {
    if (layer) updateLayer(value => ({ ...value, frames: edit(value.frames) }))
    else updateChapter(item => ({ ...item, camera: edit(item.camera) }))
  }

  function pose(value: Motion | Pose) {
    if (layer) updateLayer(item => ({
      ...item, frames: putFrame(item.frames, time, { ...value, opacity: 'opacity' in value ? value.opacity : 1 }),
    }))
    else updateChapter(item => {
      const { x, y, scale, angle } = value
      return { ...item, camera: putFrame(item.camera, time, { x, y, scale, angle }) }
    })
  }
  const frames: FrameActions = {
    pose,
    ease: easing => editFrames(frames => frames.map(frame => frame.time === time ? { ...frame, easing } : frame)),
    move: destination => { editFrames(frames => moveFrame(frames, time, destination)); setTime(destination) },
    remove: () => editFrames(frames => frames.filter(frame => frame.time !== time)),
  }

  function chooseTrack(id: string) {
    setTrack(id)
    setPanel('track')
    setPlaying(false)
  }

  function chooseChapter(id: string) {
    setChapter(id)
    setTrack('camera')
    setPanel('chapter')
    seek(0)
  }

  function load(value: Story) {
    commit(() => value)
    setChapter(value.chapters[0].id)
    setTrack('camera')
    setPanel('track')
    seek(0)
    setModal(null)
  }

  function applyMedia(source: string, name: string, alt: string, editing?: ImageLayer) {
    if (editing) updateLayer(value => value.type === 'image' ? { ...value, source, name, alt } : value, editing.id)
    else if (chapter.layers.length < LIMITS.layers) {
      const item: ImageLayer = {
        id: makeId('image'), name, type: 'image', source, alt, fit: 'contain',
        rect: { x: 36, y: 23, width: 53, height: 54 }, depth: .5, hidden: false,
        frames: [{ time: 0, easing: 'smooth', pose: NEUTRAL }],
      }
      updateChapter(chapter => ({ ...chapter, layers: [...chapter.layers, item] }))
      chooseTrack(item.id)
    }
    setModal(null)
  }

  if (viewer) return <StoryScreen story={story} close={() => {
    setViewer(false)
    requestAnimationFrame(() => window.scrollTo({ top: editorScroll.current, behavior: 'instant' }))
  }} />

  return <div className="studio-shell">
    <header className="topbar">
      <a className="brand" href={location.pathname}><img width="41" height="41"
        src={import.meta.env.BASE_URL + 'story-mark.svg'} alt="" /><span>Scroll Story Studio</span></a>
      <div className="top-actions">
        <div className="history">
          <button type="button" className="icon-button" title="Undo" aria-label="Undo" disabled={!canUndo}
            onClick={() => { setPlaying(false); undo() }}><Undo2 size={18} /></button>
          <button type="button" className="icon-button" title="Redo" aria-label="Redo" disabled={!canRedo}
            onClick={() => { setPlaying(false); redo() }}><Redo2 size={18} /></button>
        </div>
        <button type="button" className="button" aria-haspopup="dialog" onClick={() => { setPlaying(false); setModal('project') }}>
          <FolderOpen size={17} /> Project
        </button>
        <button type="button" className="button primary" aria-haspopup="dialog" onClick={() => { setPlaying(false); setModal('export') }}>
          <CodeXml size={18} /> Export
        </button>
      </div>
    </header>
    {storageWarning && <p className="storage-warning" role="status">Local draft storage is unavailable. Download the project to keep a copy.</p>}

    <main className="studio-grid">
      <Sidebar story={story} chapter={chapter} selected={track} chooseChapter={chooseChapter} chooseLayer={chooseTrack}
        addChapter={() => {
          if (story.chapters.length >= LIMITS.chapters) return
          const item = newChapter('Chapter ' + (story.chapters.length + 1))
          commit(project => ({ ...project, chapters: [...project.chapters, item] }))
          chooseChapter(item.id)
        }}
        addImage={() => { setPlaying(false); setModal({}) }}
        addText={() => {
          if (chapter.layers.length >= LIMITS.layers) return
          const item = newText()
          updateChapter(value => ({ ...value, layers: [...value.layers, item] }))
          chooseTrack(item.id)
        }}
        hide={item => updateLayer(value => ({ ...value, hidden: !value.hidden }), item.id)} />

      <div className="work-area">
        <Stage story={story} chapter={chapter} time={time} selected={track} preview={() => {
          editorScroll.current = window.scrollY
          setPlaying(false)
          setViewer(true)
        }} />
        <Timeline chapter={chapter} track={track} time={time} playing={playing} seek={seek}
          toggle={() => { if (!playing && time >= 1000) setTime(0); setPlaying(!playing) }}
          choose={(id, frame) => { chooseTrack(id); seek(frame) }} />
      </div>

      <aside className="panel inspector" aria-label="Inspector">
        <div className="inspector-head">
          <div className="segments inspector-tabs" role="group" aria-label="Inspector section">
            <button type="button" aria-pressed={panel === 'track'} onClick={() => setPanel('track')}>Track</button>
            <button type="button" aria-pressed={panel === 'chapter'} onClick={() => setPanel('chapter')}>Chapter</button>
          </div>
        </div>
        {panel === 'track' ? <TrackInspector key={chapter.id + ':' + track} chapter={chapter} layer={layer}
          time={time} frames={frames} change={(patch: Partial<LayerBase>) => updateLayer(value => ({ ...value, ...patch }))}
          changeText={patch => updateLayer(value => value.type === 'text' ? { ...value, ...patch } : value)}
          changeImage={patch => updateLayer(value => value.type === 'image' ? { ...value, ...patch } : value)}
          artwork={layer => { setPlaying(false); setModal({ layer }) }}
          reorder={delta => updateChapter(value => ({ ...value, layers: swap(value.layers, value.layers.findIndex(item => item.id === layer?.id), delta) }))}
          remove={() => {
            updateChapter(value => ({ ...value, layers: value.layers.filter(item => item.id !== layer?.id) }))
            chooseTrack('camera')
          }} /> :
          <ChapterInspector key={chapter.id} chapter={chapter} index={index} count={story.chapters.length}
            change={patch => updateChapter(value => ({ ...value, ...patch }))}
            shift={delta => commit(project => ({ ...project, chapters: swap(project.chapters, index, delta) }))}
            remove={() => {
              if (story.chapters.length <= 1) return
              const next = story.chapters[index === 0 ? 1 : index - 1]
              commit(project => ({ ...project, chapters: project.chapters.filter(item => item.id !== chapter.id) }))
              chooseChapter(next.id)
            }} />}
      </aside>
    </main>

    <Suspense fallback={null}>
      {modal === 'project' && <ProjectDialog story={story} title={title => commit(project => ({ ...project, title }))}
        load={load} close={() => setModal(null)} />}
      {modal === 'export' && <ExportDialog story={story} close={() => setModal(null)} />}
      {modal && typeof modal === 'object' && <MediaDialog layer={modal.layer}
        apply={(source, name, alt) => applyMedia(source, name, alt, modal.layer)} close={() => setModal(null)} />}
    </Suspense>
  </div>
}
