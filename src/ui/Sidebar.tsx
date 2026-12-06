import { Camera, Eye, EyeOff, Image, Layers3, Plus, ScrollText, Type } from 'lucide-react'
import { LIMITS, type Chapter, type Layer, type Story } from '../engine/story'

export function Sidebar({ story, chapter, selected, chooseChapter, chooseLayer, addChapter, addText, addImage, hide }: {
  story: Story; chapter: Chapter; selected: string;
  chooseChapter: (id: string) => void; chooseLayer: (id: string) => void; addChapter: () => void;
  addText: () => void; addImage: () => void; hide: (layer: Layer) => void
}) {
  return <aside className="sidebar" aria-label="Chapters and layers">
    <section className="panel" aria-labelledby="chapters-heading">
      <header className="panel-head">
        <h2 id="chapters-heading"><ScrollText size={16} /> Chapters</h2>
        <button type="button" className="icon-button" aria-label="Add chapter" title="Add chapter"
          onClick={addChapter} disabled={story.chapters.length >= LIMITS.chapters}><Plus size={17} /></button>
      </header>
      <div className="chapter-list">
        {story.chapters.map(item => {
          const image = item.layers.find(layer => layer.type === 'image' && !layer.hidden)
          return <button className="chapter-item" type="button" key={item.id} aria-pressed={item.id === chapter.id}
            onClick={() => chooseChapter(item.id)}>
            <span className="chapter-image">{image?.type === 'image' ? <img src={image.source} alt="" /> : <ScrollText size={17} />}</span>
            <span className="chapter-copy"><strong>{item.name}</strong><small>{item.length} vh</small></span>
          </button>
        })}
      </div>
    </section>

    <section className="panel" aria-labelledby="layers-heading">
      <header className="panel-head"><h2 id="layers-heading"><Layers3 size={17} /> Layers</h2>
        <div className="button-row">
          <button type="button" className="icon-button" aria-label="Add image layer" title="Add image layer" onClick={addImage}
            disabled={chapter.layers.length >= LIMITS.layers}><Image size={16} /><Plus size={10} className="add-symbol" /></button>
          <button type="button" className="icon-button" aria-label="Add text layer" title="Add text layer" onClick={addText}
            disabled={chapter.layers.length >= LIMITS.layers}><Type size={16} /><Plus size={10} className="add-symbol" /></button>
        </div>
      </header>
      <div className="layer-list">
        <button type="button" className="camera-item" aria-pressed={selected === 'camera'} onClick={() => chooseLayer('camera')}>
          <span className="layer-symbol"><Camera size={16} /></span> Camera
        </button>
        {[...chapter.layers].reverse().map(item => <div className="layer-item" key={item.id} data-selected={selected === item.id}>
          <button type="button" className="layer-select" aria-pressed={selected === item.id} onClick={() => chooseLayer(item.id)}>
            <span className="layer-symbol">{item.type === 'text' ? <Type size={15} /> : <Image size={15} />}</span>
            <span>{item.name}</span>
          </button>
          <button type="button" className="visibility" aria-label={(item.hidden ? 'Show ' : 'Hide ') + item.name}
            onClick={() => hide(item)} title={(item.hidden ? 'Show ' : 'Hide ') + item.name}>
            {item.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>)}
      </div>
    </section>
  </aside>
}
