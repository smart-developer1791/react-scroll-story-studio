import { blendAt, locate, measureStory, scrollProgress, type Span } from './sampler'
import { clamp, readStory, type Story } from './story'
import { StoryView } from './view'

type ChapterEvent = { index: number; id: string; name: string; progress: number }

function findScrollPort(node: Element) {
  let element: Element | null = node
  while (element) {
    const root = element.getRootNode()
    element = element.assignedSlot ?? element.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
    if (!element || element === document.body || element === document.documentElement) break
    if (element instanceof HTMLElement && /^(auto|scroll|overlay|hidden)$/.test(getComputedStyle(element).overflowY)) return element
  }
  return null
}

export class ScrollStoryElement extends HTMLElement {
  static observedAttributes = ['data-story', 'data-mode']
  #view: StoryView
  #data?: Story
  #spans: Span[] = []
  #total = 0
  #port: HTMLElement | null = null
  #target?: HTMLElement | Window
  #resize?: ResizeObserver
  #observer?: IntersectionObserver
  #frame = 0
  #progress = 0
  #preview = { index: 0, time: 0, selected: '' }
  #lastKey = ''
  #lastIndex = -1
  #reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    this.#view = new StoryView(this.attachShadow({ mode: 'open' }), index => this.goToChapter(index))
  }

  get editing() { return this.getAttribute('data-mode') === 'preview' }
  get progress() { return this.#progress }
  get chapterIndex() { return this.#lastIndex }

  connectedCallback() {
    this.#view.mode(this.editing)
    if (!this.editing) this.#connectScroll()
    this.#paint()
  }

  disconnectedCallback() {
    this.#disconnectScroll()
  }

  attributeChangedCallback(name: string, previous: string | null, current: string | null) {
    if (previous === current) return
    if (name === 'data-mode') {
      this.#view.mode(this.editing)
      if (this.isConnected) {
        this.#disconnectScroll()
        if (!this.editing) this.#connectScroll()
        this.#paint()
      }
      return
    }
    if (!current) return
    try { this.story = JSON.parse(current) }
    catch (error) {
      const message = error instanceof Error ? error.message : 'The story could not be loaded.'
      this.setAttribute('data-error', message)
      this.dispatchEvent(new CustomEvent('scroll-story:error', { detail: { message }, bubbles: true }))
    }
  }

  get story() { return this.#data && structuredClone(this.#data) }
  set story(value: Story | undefined) {
    const story = readStory(value)
    const { spans, total } = measureStory(story)
    this.#data = story
    this.#spans = spans
    this.#total = total
    this.#lastKey = ''
    this.#lastIndex = -1
    this.#view.setStory(story)
    this.removeAttribute('data-error')
    this.#measure()
    this.#paint()
    this.#schedule()
  }

  preview(index: number, time: number, selected = '') {
    this.#preview = { index, time, selected }
    if (this.editing) this.#paint()
  }

  goToChapter(index: number, behavior: ScrollBehavior = 'instant') {
    if (!this.isConnected || !this.#spans[index] || this.editing) return
    const { top, edge, travel } = this.#geometry()
    const current = this.#port?.scrollTop ?? window.scrollY
    const target = Math.ceil(current + top - edge + this.#spans[index].start / this.#total * travel)
    ;(this.#port ?? window).scrollTo({ top: target, behavior: this.#reduced.matches ? 'instant' : behavior })
    this.#schedule()
  }

  #connectScroll() {
    this.#port = findScrollPort(this)
    this.#target = this.#port ?? window
    this.#target.addEventListener('scroll', this.#schedule, { passive: true })
    window.addEventListener('resize', this.#measure, { passive: true })
    this.#reduced.addEventListener('change', this.#schedule)
    this.#resize = new ResizeObserver(this.#measure)
    this.#resize.observe(this.#view.sticky)
    if (this.#port) this.#resize.observe(this.#port)
    this.#observer = new IntersectionObserver(this.#schedule, { root: this.#port })
    this.#observer.observe(this)
    this.#measure()
  }

  #disconnectScroll() {
    this.#target?.removeEventListener('scroll', this.#schedule)
    this.#target = undefined
    this.#resize?.disconnect()
    this.#observer?.disconnect()
    this.#reduced.removeEventListener('change', this.#schedule)
    window.removeEventListener('resize', this.#measure)
    cancelAnimationFrame(this.#frame)
    this.#frame = 0
  }

  #measure = () => {
    if (this.editing) return
    const height = this.#port?.clientHeight ?? window.innerHeight
    this.#view.scale(height, height * this.#total / 100)
    this.#schedule()
  }

  #geometry() {
    const bounds = this.#view.region.getBoundingClientRect()
    const offset = Number.parseFloat(getComputedStyle(this.#view.sticky).top) || 0
    const origin = this.#port ? this.#port.getBoundingClientRect().top + this.#port.clientTop : 0
    return { top: bounds.top, edge: origin + offset, travel: bounds.height - this.#view.sticky.getBoundingClientRect().height }
  }

  #schedule = () => {
    if (!this.isConnected || this.editing || this.#frame || !this.#data) return
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0
      const { top, edge, travel } = this.#geometry()
      this.#progress = scrollProgress(top, edge, travel)
      this.#paint()
    })
  }

  #paint() {
    const story = this.#data
    if (!story) return
    const editing = this.editing
    const index = editing ? clamp(this.#preview.index, 0, story.chapters.length - 1) : undefined
    const chapter = index === undefined ? locate(this.#spans, this.#total, this.#progress)
      : { index, time: clamp(this.#preview.time, 0, 1000) }
    const reduced = !editing && this.#reduced.matches
    const time = reduced ? 500 : chapter.time
    const blend = !reduced && chapter.index + 1 < story.chapters.length
      ? blendAt(time, story.chapters[chapter.index].blend) : 0
    const selected = editing ? this.#preview.selected : ''
    const key = [chapter.index, time, blend, selected].join('/')
    if (key !== this.#lastKey) {
      this.#lastKey = key
      this.#view.paint(chapter.index, time, blend, selected)
    }
    if (chapter.index !== this.#lastIndex) {
      this.#lastIndex = chapter.index
      const { id, name } = story.chapters[chapter.index]
      this.dataset.chapter = id
      this.dispatchEvent(new CustomEvent<ChapterEvent>('scroll-story:chapter', {
        bubbles: true, composed: true, detail: { index: chapter.index, id, name, progress: this.#progress },
      }))
    }
  }
}

export function registerScrollStory() {
  if (!customElements.get('scroll-story')) customElements.define('scroll-story', ScrollStoryElement)
}
