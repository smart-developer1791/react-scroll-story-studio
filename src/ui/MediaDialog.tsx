import { ImagePlus, Upload } from 'lucide-react'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { imageSource, type ImageLayer } from '../engine/story'
import { prepareMedia, svgSource } from '../studio/media'
import { Dialog } from './Controls'

type Mode = 'file' | 'url' | 'svg'
const labels = { file: 'Image file', url: 'Image URL', svg: 'SVG source' }

function unescapeSVG(source: string) {
  try { return decodeURIComponent(source.slice(source.indexOf(',') + 1)) }
  catch { return '' }
}

export default function MediaDialog({ layer, apply, close }: {
  layer?: ImageLayer; apply: (source: string, name: string, alt: string) => void; close: () => void
}) {
  const isVector = layer?.source.startsWith('data:image/svg+xml;charset=utf-8,') ?? false
  const [mode, setMode] = useState<Mode>(isVector ? 'svg' : 'file')
  const [name, setName] = useState(layer?.name ?? '')
  const [alt, setAlt] = useState(layer?.alt ?? '')
  const [picture, setPicture] = useState(layer?.source ?? '')
  const [url, setURL] = useState(layer && /^https?:/i.test(layer.source) ? layer.source : '')
  const [svg, setSVG] = useState(() => isVector && layer ? unescapeSVG(layer.source) : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef(0)
  const deferredSVG = useDeferredValue(svg)
  const vectorPreview = useMemo(() => {
    if (!deferredSVG.trim()) return ''
    try { return svgSource(deferredSVG) } catch { return '' }
  }, [deferredSVG])
  const preview = mode === 'svg' ? vectorPreview : picture

  async function upload(file?: File) {
    if (!file) return
    const id = ++request.current
    setError('')
    setBusy(true)
    try {
      const source = await prepareMedia(file)
      if (id !== request.current) return
      setPicture(source)
      if (!layer) setName(file.name.replace(/\.[^.]+$/, '').slice(0, 80))
    } catch (error) {
      if (id === request.current) setError(error instanceof Error ? error.message : 'The image could not be loaded.')
    } finally {
      if (id === request.current) setBusy(false)
    }
  }

  function useMedia() {
    try {
      let source = ''
      if (mode === 'url') {
        const address = new URL(url.trim())
        if (!['https:', 'http:'].includes(address.protocol)) throw new Error('Choose an HTTP or HTTPS image URL.')
        source = imageSource(address.href)
      } else source = mode === 'svg' ? svgSource(svg) : imageSource(picture)
      apply(source, name.trim() || 'Image', alt.trim())
    } catch (error) {
      setError(mode === 'url' ? 'Enter a complete HTTP or HTTPS image URL.'
        : error instanceof Error ? error.message : 'Choose a valid image.')
    }
  }

  function switchMode(next: Mode) {
    request.current++
    setBusy(false)
    setError('')
    setMode(next)
  }

  return <Dialog title={layer ? 'Edit image layer' : 'Add image layer'} close={() => { request.current++; close() }} wide>
    <div className="segments format-list" role="group" aria-label="Image source">
      {(Object.keys(labels) as Mode[]).map(item => <button type="button" key={item} aria-pressed={mode === item}
        onClick={() => switchMode(item)}>{labels[item]}</button>)}
    </div>
    <div className="media-grid">
      <div className="media-form">
        {mode === 'file' && <label className="button upload"><Upload size={17} /> Upload image
          <input type="file" aria-label="Upload image" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,.svg"
            onChange={event => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
        </label>}
        {mode === 'url' && <label className="field"><span>Image address</span>
          <input type="url" placeholder="https://example.com/panorama.webp" value={url}
            onChange={event => { setError(''); setURL(event.currentTarget.value) }} /></label>}
        {mode === 'svg' && <label className="field"><span>SVG markup</span>
          <textarea className="code" rows={9} maxLength={96001} spellCheck={false} value={svg} placeholder="Paste an SVG document"
            onChange={event => { setError(''); setSVG(event.currentTarget.value) }} /></label>}
        <label className="field"><span>Layer name</span><input type="text" value={name} maxLength={80}
          onChange={event => setName(event.currentTarget.value)} /></label>
        <label className="field"><span>Image description</span><input type="text" value={alt} maxLength={300}
          onChange={event => setAlt(event.currentTarget.value)} /></label>
      </div>
      <div className="media-preview">
        {preview ? <img src={preview} alt="Image preview" /> : <ImagePlus size={32} strokeWidth={1.2} aria-hidden="true" />}
      </div>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <footer className="dialog-footer">
      <button type="button" className="button primary" disabled={busy || (mode === 'file' ? !picture : mode === 'url' ? !url.trim() : !svg.trim())}
        onClick={useMedia}>{busy ? 'Preparing image…' : layer ? 'Apply image' : 'Add image'}</button>
    </footer>
  </Dialog>
}
