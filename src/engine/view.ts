import displayFont from './instrument-serif.woff2?inline'
import { atTime } from './sampler'
import { NEUTRAL, NEUTRAL_CAMERA, type Chapter, type Layer, type Story } from './story'

const style = `
<style>
  :host { display: block; inline-size: 100%; min-inline-size: 0; color: #f6fbf3; }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .visually-hidden { position: absolute; inline-size: 1px; block-size: 1px; clip-path: inset(50%); overflow: hidden; margin: -1px; }
  .region { position: relative; }
  .region:not(.editing) { min-block-size: calc(var(--stage-height) + var(--travel, 0px)); }
  .sticky { position: sticky; inset-block-start: var(--scroll-story-top, 0px); block-size: var(--stage-height); }
  .region { --stage-height: var(--scroll-story-height, max(180px, calc(var(--port-height, 100svh) - var(--scroll-story-top, 0px)))); }
  .editing .sticky { position: relative; inset-block-start: 0; block-size: auto; aspect-ratio: 16 / 9; }
  .stage { position: absolute; inset: 0; isolation: isolate; overflow: hidden; container-type: size; background: #0b1720; border-radius: var(--scroll-story-radius, 0px); }
  .art, .chapter, .plane { position: absolute; inset: 0; }
  .art { pointer-events: none; }
  .art img { display: block; inline-size: 100%; block-size: 100%; }
  .layer { position: absolute; transform-origin: center; }
  .copy { margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; color: var(--ink); font-weight: 400; }
  .heading {
    font: 400 clamp(1.85rem, min(var(--type-size), 21cqh), 12rem)/.91 'Scroll Story Display', Georgia, serif;
    letter-spacing: -.027em; text-wrap: balance; text-shadow: 0 2px 25px #07111662;
  }
  .body {
    font: 400 clamp(.875rem, var(--type-size), 1.8rem)/1.53 system-ui, sans-serif;
    max-inline-size: 32em; text-shadow: 0 1px 11px #000b;
  }
  .label {
    font: 650 clamp(.63rem, var(--type-size), 1.05rem)/1.25 system-ui, sans-serif;
    text-transform: uppercase; letter-spacing: .15em; text-shadow: 0 1px 11px #000;
  }
  .navigation {
    position: absolute; display: flex; gap: clamp(4px, 1.8cqw, 23px); inset: auto 6cqw clamp(13px, 5cqh, 36px);
    z-index: 2; font: 500 .85rem/1.2 system-ui, sans-serif;
  }
  .navigation button {
    flex: 1; min-width: 0; min-height: 37px; padding: 6px 0; overflow: hidden; border: 0;
    border-bottom: 2px solid #e7f1ec69; background: transparent; color: #f4f7f2; font: inherit;
    text-align: start; text-overflow: ellipsis; white-space: nowrap; text-shadow: 0 2px 12px #000; cursor: pointer;
  }
  .navigation button:hover, .navigation button[aria-current=step] { border-color: #c5efb6; }
  .navigation button[aria-current=step] { color: #defdcd; font-weight: 700; }
  .navigation button:focus-visible { outline: 2px solid #d7facd; outline-offset: 4px; }
  .editing .navigation { display: none; }
  @container (max-width: 560px) {
    .navigation { gap: .65rem; font-size: .75rem; }
    .navigation button { min-height: 30px; }
  }
  @container (max-height: 330px) {
    .body { font-size: clamp(.76rem, var(--type-size), .96rem); line-height: 1.36; }
    .heading { font-size: clamp(1.6rem, min(var(--type-size), 21cqh), 4rem); }
  }
  @container (max-aspect-ratio: 4 / 5) {
    .heading { font-size: clamp(2.2rem, calc(var(--type-size) * 1.46), 7rem); }
    .body { font-size: clamp(.97rem, var(--type-size), 1.3rem); }
  }
</style>
<div class="region" hidden>
  <article class="visually-hidden"></article>
  <div class="sticky">
    <div class="stage">
      <div class="art" aria-hidden="true"></div>
      <nav class="navigation" aria-label="Story chapters"></nav>
    </div>
  </div>
</div>
<slot></slot>
`

type LayerView = { plane: HTMLElement; item: HTMLElement }
type ChapterView = { root: HTMLElement; layers: LayerView[] }
const unit = (n: number) => Math.round(n * 10000) / 10000
let hasTypeface = false

function registerTypeface() {
  if (hasTypeface) return
  hasTypeface = true
  const face = new FontFace('Scroll Story Display', 'url("' + displayFont + '") format("woff2")', { display: 'swap' })
  document.fonts.add(face)
}

export class StoryView {
  region: HTMLDivElement
  sticky: HTMLDivElement
  #art: HTMLDivElement
  #reading: HTMLElement
  #navigation: HTMLElement
  #slot: HTMLSlotElement
  #views = new Map<number, ChapterView>()
  #warmed = new Map<string, HTMLImageElement>()
  #story?: Story
  #jump: (index: number) => void
  #selected = -1

  constructor(root: ShadowRoot, jump: (index: number) => void) {
    registerTypeface()
    root.innerHTML = style
    this.#jump = jump
    this.region = root.querySelector('.region')!
    this.sticky = root.querySelector('.sticky')!
    this.#art = root.querySelector('.art')!
    this.#reading = root.querySelector('article')!
    this.#navigation = root.querySelector('nav')!
    this.#slot = root.querySelector('slot')!
  }

  mode(editing: boolean) {
    this.region.classList.toggle('editing', editing)
    this.#reading.hidden = editing
  }

  setStory(story: Story) {
    this.#story = story
    this.#views.clear()
    this.#art.replaceChildren()
    this.#reading.setAttribute('aria-label', story.title)
    this.#reading.replaceChildren()
    this.#navigation.replaceChildren()
    this.#selected = -1
    story.chapters.forEach((chapter, index) => {
      const heading = document.createElement('h2')
      heading.textContent = chapter.name
      this.#reading.append(heading)
      for (const layer of chapter.layers) {
        if (layer.hidden) continue
        const content = layer.type === 'text' ? layer.text : layer.alt
        if (!content) continue
        const text = document.createElement('p')
        text.textContent = content
        this.#reading.append(text)
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = chapter.name
      button.title = chapter.name
      button.addEventListener('click', () => this.#jump(index))
      this.#navigation.append(button)
    })
    this.#navigation.hidden = story.chapters.length <= 1
    this.region.hidden = false
    this.#slot.hidden = true
  }

  scale(height: number, distance: number) {
    this.region.style.setProperty('--port-height', height + 'px')
    this.region.style.setProperty('--travel', distance + 'px')
  }

  paint(index: number, time: number, blend: number, outline = '') {
    const story = this.#story
    if (!story) return
    for (const [other, view] of this.#views) {
      if (other === index || (other === index + 1 && blend > 0)) continue
      view.root.remove()
      this.#views.delete(other)
    }
    this.#drawChapter(index, time, 1, outline)
    if (blend > 0) this.#drawChapter(index + 1, 0, blend)
    if (this.#selected !== index) {
      this.#selected = index
      Array.from(this.#navigation.children).forEach((node, i) => {
        if (i === index) node.setAttribute('aria-current', 'step')
        else node.removeAttribute('aria-current')
      })
      this.#warm(index)
    }
  }

  #warm(index: number) {
    const sources = new Set<string>()
    for (const i of [index - 1, index + 1]) {
      for (const layer of this.#story?.chapters[i]?.layers ?? []) {
        if (layer.type !== 'image' || layer.hidden) continue
        sources.add(layer.source)
        if (this.#warmed.has(layer.source)) continue
        const image = new Image()
        image.decoding = 'async'
        image.src = layer.source
        this.#warmed.set(layer.source, image)
      }
    }
    for (const source of this.#warmed.keys()) if (!sources.has(source)) this.#warmed.delete(source)
  }

  #makeLayer(layer: Layer): LayerView {
    const plane = document.createElement('div')
    plane.className = 'plane'
    const item = document.createElement('div')
    item.className = 'layer'
    item.dataset.layer = layer.id
    Object.assign(item.style, {
      left: layer.rect.x + '%', top: layer.rect.y + '%',
      width: layer.rect.width + '%', height: layer.rect.height + '%',
    })
    if (layer.type === 'image') {
      const image = document.createElement('img')
      image.alt = ''
      image.decoding = 'async'
      image.src = layer.source
      image.style.objectFit = layer.fit === 'stretch' ? 'fill' : layer.fit
      item.append(image)
    } else {
      const text = document.createElement('p')
      text.className = 'copy ' + layer.style
      text.textContent = layer.text
      text.style.textAlign = layer.align
      text.style.setProperty('--type-size', layer.size + 'cqw')
      text.style.setProperty('--ink', layer.ink)
      item.append(text)
    }
    plane.append(item)
    return { plane, item }
  }

  #chapter(index: number, chapter: Chapter) {
    const existing = this.#views.get(index)
    if (existing) return existing
    const root = document.createElement('div')
    root.className = 'chapter'
    root.dataset.index = String(index)
    root.style.background = chapter.background
    const layers = chapter.layers.map(layer => this.#makeLayer(layer))
    root.append(...layers.map(layer => layer.plane))
    this.#art.append(root)
    const view = { root, layers }
    this.#views.set(index, view)
    return view
  }

  #drawChapter(index: number, time: number, opacity: number, outline = '') {
    const chapter = this.#story?.chapters[index]
    if (!chapter) return
    const view = this.#chapter(index, chapter)
    view.root.style.zIndex = String(index)
    view.root.style.opacity = String(unit(opacity))
    const camera = atTime(chapter.camera, time, NEUTRAL_CAMERA)
    chapter.layers.forEach((layer, i) => {
      const { plane, item } = view.layers[i]
      plane.hidden = layer.hidden
      if (layer.hidden) return
      const depth = layer.depth
      plane.style.transform = depth ? 'translate(' + unit(-camera.x * depth) + '%, ' + unit(-camera.y * depth) +
        '%) rotate(' + unit(-camera.angle * depth) + 'deg) scale(' + unit(camera.scale ** depth) + ')' : ''
      const pose = atTime(layer.frames, time, NEUTRAL)
      item.style.transform = 'translate(' + unit(pose.x) + 'cqw, ' + unit(pose.y) +
        'cqh) rotate(' + unit(pose.angle) + 'deg) scale(' + unit(pose.scale) + ')'
      item.style.opacity = String(unit(pose.opacity))
      item.style.outline = outline === layer.id ? '1px dashed #d0f5bfa0' : ''
    })
  }
}
