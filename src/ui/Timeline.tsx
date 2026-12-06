import { Camera, Pause, Play, SkipBack } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Chapter } from '../engine/story'
import { percent } from '../studio/project'

const position = (time: number) => ({ '--at': time / 10 + '%' } as CSSProperties)

export function Timeline({ chapter, track, time, playing, seek, toggle, choose }: {
  chapter: Chapter; track: string; time: number; playing: boolean;
  seek: (time: number) => void; toggle: () => void; choose: (track: string, time: number) => void
}) {
  const tracks = [{ id: 'camera', name: 'Camera', frames: chapter.camera }, ...[...chapter.layers].reverse()]
  return <section className="panel timeline" aria-labelledby="timeline-heading">
    <header className="timeline-head">
      <h2 id="timeline-heading">Timeline</h2>
      <div className="transport">
        <button type="button" className="icon-button" aria-label="Go to start" title="Go to start" onClick={() => seek(0)}><SkipBack size={15} /></button>
        <button type="button" className="icon-button transport-play" aria-label={playing ? 'Pause timeline' : 'Play timeline'}
          title={playing ? 'Pause timeline' : 'Play timeline'} onClick={toggle}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        <output className="timeline-value">{percent(time)}</output>
      </div>
    </header>
    <div className="ruler">
      <span className="ruler-label">Scroll</span>
      <div className="ruler-main" style={position(time)}>
        <div className="ruler-times" aria-hidden="true">{[0, 25, 50, 75, 100].map(value => <span key={value}>{value}%</span>)}</div>
        <input type="range" aria-label="Timeline playhead" aria-valuetext={percent(time)}
          min={0} max={1000} step={1} value={time} onChange={event => seek(event.currentTarget.valueAsNumber)} />
      </div>
    </div>
    <div className="tracks">
      {tracks.map(item => <div className="track-row" key={item.id} data-selected={track === item.id}>
        <button type="button" className="track-name" aria-label={'Select ' + item.name + ' track'}
          onClick={() => choose(item.id, time)}>
          {item.id === 'camera' && <Camera size={13} />}<span>{item.name}</span>
        </button>
        <div className="track-line" style={position(time)}>
          <span className="playhead-line" aria-hidden="true" />
          {item.frames.map(frame => <button type="button" className="keyframe" style={position(frame.time)} key={frame.time}
            aria-label={'Select ' + percent(frame.time) + ' keyframe on ' + item.name}
            title={item.name + ' · ' + percent(frame.time)}
            aria-current={track === item.id && time === frame.time ? 'true' : undefined}
            onClick={() => choose(item.id, frame.time)}><span /></button>)}
        </div>
      </div>)}
    </div>
  </section>
}
