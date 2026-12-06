import { Clapperboard, Film, MonitorPlay } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { ScrollStoryElement } from '../engine/element'
import type { Chapter, Story } from '../engine/story'
import { percent } from '../studio/project'

export function Stage({ story, chapter, time, selected, preview }: {
  story: Story; chapter: Chapter; time: number; selected: string; preview: () => void
}) {
  const player = useRef<ScrollStoryElement>(null)
  const index = story.chapters.indexOf(chapter)
  useLayoutEffect(() => { if (player.current) player.current.story = story }, [story])
  useLayoutEffect(() => player.current?.preview(index, time, selected), [index, time, selected])
  const crossfading = index + 1 < story.chapters.length && chapter.blend > 0 && time > (100 - chapter.blend) * 10
  return <section className="panel stage-panel" aria-labelledby="stage-heading">
    <div className="stage-head">
      <div className="stage-title"><h1 id="stage-heading">{story.title}</h1><span>{chapter.name}</span></div>
      <button className="button stage-button" type="button" onClick={preview}><MonitorPlay size={17} /><span>View story</span></button>
    </div>
    <div className="stage-frame"><scroll-story ref={player} data-mode="preview" /></div>
    <div className="stage-foot">
      <span><Clapperboard size={15} /> Chapter preview</span>
      {crossfading && <span><Film size={14} /> Crossfade to {story.chapters[index + 1].name}</span>}
      <output aria-label="Chapter position">{percent(time)}</output>
    </div>
  </section>
}

export function StoryScreen({ story, close }: { story: Story; close: () => void }) {
  const player = useRef<ScrollStoryElement>(null)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (player.current) player.current.story = story
  }, [story])
  return <main className="story-screen">
    <header className="viewer-head">
      <div><img src={import.meta.env.BASE_URL + 'story-mark.svg'} width="32" height="32" alt="" /><strong>{story.title}</strong></div>
      <button className="button" type="button" onClick={close}>Back to editor</button>
    </header>
    <scroll-story ref={player} />
    <footer className="viewer-footer"><p>End of {story.title}</p>
      <button className="button primary" type="button" onClick={close}>Back to editor</button>
    </footer>
  </main>
}
