import { BringToFront, Camera, Diamond, Image, SendToBack, Trash2, Type } from 'lucide-react'
import { atTime } from '../engine/sampler'
import { EASINGS, LIMITS, NEUTRAL, NEUTRAL_CAMERA, type Chapter, type Easing, type Frame, type ImageLayer, type Layer, type Motion, type Pose, type TextLayer } from '../engine/story'
import { percent } from '../studio/project'
import { NumberField, Select, TextField } from './Controls'

function Ink({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  return <label className="ink-field"><span>{label}</span><input type="color" value={value}
    onChange={event => change(event.currentTarget.value)} /></label>
}

export type FrameActions = { pose: (value: Motion | Pose) => void; ease: (value: Easing) => void; move: (value: number) => void; remove: () => void }

function MotionFields({ frames, time, actions, isCamera }: {
  frames: Frame<Motion>[]; time: number; actions: FrameActions; isCamera: boolean
}) {
  const item = frames.find(frame => frame.time === time)
  const value = atTime(frames, time, isCamera ? NEUTRAL_CAMERA : NEUTRAL)
  const opacity = 'opacity' in value ? Number(value.opacity) : 1
  const edit = !!item || frames.length < LIMITS.keys
  const patch = (change: Partial<Pose>) => actions.pose({ ...value, opacity, ...change })
  return <section className="property-section" aria-label="Keyframe transform">
    <div className="property-head">
      <div><h3>Transform</h3><small>{item ? 'Keyframe' : 'Sampled'} at {percent(time)}</small></div>
      <button type="button" className="icon-button diamond" aria-label="Add keyframe" title="Add keyframe"
        disabled={!!item || !edit} onClick={() => patch({})}><Diamond size={17} /></button>
      {item && <button type="button" className="icon-button danger" aria-label="Delete keyframe" title="Delete keyframe"
        onClick={actions.remove}><Trash2 size={15} /></button>}
    </div>
    <fieldset disabled={!edit} className="fields">
      <NumberField label={isCamera ? 'Pan X' : 'Offset X'} value={value.x} min={-120} max={120} step={.1}
        suffix="%" change={x => patch({ x })} />
      <NumberField label={isCamera ? 'Pan Y' : 'Offset Y'} value={value.y} min={-120} max={120} step={.1}
        suffix="%" change={y => patch({ y })} />
      <NumberField label={isCamera ? 'Zoom' : 'Scale'} value={value.scale} min={.05} max={isCamera ? 4 : 6} step={.01}
        suffix="×" change={scale => patch({ scale })} />
      <NumberField label="Rotation" value={value.angle} min={-1080} max={1080} step={.1} suffix="°" change={angle => patch({ angle })} />
      {!isCamera && <NumberField label="Opacity" value={opacity * 100} min={0} max={100} step={.1}
        suffix="%" change={amount => patch({ opacity: amount / 100 })} />}
      {item && <NumberField label="Key position" value={time / 10} min={0} max={100} step={.1}
        suffix="%" change={value => actions.move(Math.round(value * 10))} />}
    </fieldset>
    {item && <Select label="Easing" value={item.easing} onChange={value => actions.ease(value as Easing)}>
      {Object.entries(EASINGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </Select>}
  </section>
}

export function TrackInspector({ chapter, layer, time, frames, change, changeText, changeImage, artwork, reorder, remove }: {
  chapter: Chapter; layer?: Layer; time: number; frames: FrameActions;
  change: (patch: Partial<Layer>) => void; changeText: (patch: Partial<TextLayer>) => void;
  changeImage: (patch: Partial<ImageLayer>) => void; artwork: (layer: ImageLayer) => void;
  reorder: (delta: -1 | 1) => void; remove: () => void
}) {
  const type = layer?.type
  const index = layer ? chapter.layers.indexOf(layer) : -1
  return <div className="inspector-content">
    <div className="summary">
      <span>{type === 'image' ? <Image size={21} /> : type === 'text' ? <Type size={21} /> : <Camera size={21} />}</span>
      <div><h3>{layer?.name ?? 'Camera'}</h3><small>{type === 'image' ? 'Image layer' : type === 'text' ? 'Text layer' : 'Chapter camera'}</small></div>
      {layer?.type === 'image' && <button type="button" className="button compact" onClick={() => artwork(layer)}>Media</button>}
    </div>

    <MotionFields frames={layer?.frames ?? chapter.camera} time={time} actions={frames} isCamera={!layer} />

    {layer?.type === 'text' && <details className="property-details">
      <summary>Text and typography</summary>
      <div>
        <TextField label="Text" value={layer.text} maxLength={1200} multiline change={text => changeText({ text })} />
        <div className="fields">
          <Select label="Text style" value={layer.style} onChange={style => changeText({ style: style as TextLayer['style'] })}>
            <option value="heading">Heading</option><option value="body">Body</option><option value="label">Label</option>
          </Select>
          <Select label="Alignment" value={layer.align} onChange={align => changeText({ align: align as TextLayer['align'] })}>
            <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
          </Select>
          <NumberField label="Type size" value={layer.size} min={.8} max={24} step={.1} suffix="%" change={size => changeText({ size })} />
          <Ink label="Text color" value={layer.ink} change={ink => changeText({ ink })} />
        </div>
      </div>
    </details>}

    {layer && <details className="property-details">
      <summary>Layer setup</summary>
      <div>
        <TextField label="Layer name" value={layer.name} maxLength={80} change={name => change({ name })} />
        {layer.type === 'image' && <Select label="Image fit" value={layer.fit} onChange={fit => changeImage({ fit: fit as ImageLayer['fit'] })}>
          <option value="cover">Cover</option><option value="contain">Contain</option><option value="stretch">Stretch</option>
        </Select>}
        <div className="fields">
          {(['x', 'y', 'width', 'height'] as const).map(property => <NumberField key={property}
            label={property === 'x' ? 'Frame X' : property === 'y' ? 'Frame Y' : property === 'width' ? 'Frame width' : 'Frame height'}
            value={layer.rect[property]} min={property === 'x' || property === 'y' ? -150 : 1}
            max={property === 'x' || property === 'y' ? 150 : 240} step={.1} suffix="%"
            change={value => change({ rect: { ...layer.rect, [property]: value } })} />)}
          <NumberField label="Camera depth" value={layer.depth} min={0} max={1.75} step={.05} suffix="×" change={depth => change({ depth })} />
        </div>
        <div className="button-row">
          <button className="icon-button" type="button" disabled={index >= chapter.layers.length - 1}
            aria-label="Bring layer forward" title="Bring layer forward" onClick={() => reorder(1)}><BringToFront size={17} /></button>
          <button className="icon-button" type="button" disabled={index <= 0}
            aria-label="Send layer backward" title="Send layer backward" onClick={() => reorder(-1)}><SendToBack size={17} /></button>
          <button className="button danger" type="button" onClick={remove}><Trash2 size={15} /> Remove layer</button>
        </div>
      </div>
    </details>}
    {!layer && <p className="field-note">Layers follow the camera according to their depth. Set depth to zero for text fixed to the stage.</p>}
  </div>
}

export function ChapterInspector({ chapter, index, count, change, shift, remove }: {
  chapter: Chapter; index: number; count: number; change: (patch: Partial<Chapter>) => void;
  shift: (delta: -1 | 1) => void; remove: () => void
}) {
  return <div className="inspector-content">
    <h3>Chapter settings</h3>
    <TextField label="Chapter name" value={chapter.name} maxLength={80} change={name => change({ name })} />
    <NumberField label="Scroll length" value={chapter.length} min={30} max={450} suffix="vh" integer change={length => change({ length })} />
    {index < count - 1 && <NumberField label="Crossfade tail" value={chapter.blend} min={0} max={45} suffix="%" integer
      change={blend => change({ blend })} />}
    <Ink label="Background" value={chapter.background} change={background => change({ background })} />
    <div className="button-row">
      <button type="button" className="button" disabled={!index} onClick={() => shift(-1)}>Move earlier</button>
      <button type="button" className="button" disabled={index >= count - 1} onClick={() => shift(1)}>Move later</button>
    </div>
    <button type="button" className="button danger align-start" disabled={count <= 1} onClick={remove}><Trash2 size={15} /> Remove chapter</button>
  </div>
}
