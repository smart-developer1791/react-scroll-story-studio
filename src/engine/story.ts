export const EASINGS = { linear: 'Linear', smooth: 'Ease in-out', out: 'Ease out', in: 'Ease in' } as const
export type Easing = keyof typeof EASINGS
export type Motion = { x: number; y: number; scale: number; angle: number }
export type Pose = Motion & { opacity: number }
export type Frame<T extends Motion = Pose> = { time: number; easing: Easing; pose: T }
export type Rect = { x: number; y: number; width: number; height: number }
export type LayerBase = { id: string; name: string; rect: Rect; depth: number; hidden: boolean; frames: Frame[] }
export type ImageLayer = LayerBase & { type: 'image'; source: string; alt: string; fit: 'cover' | 'contain' | 'stretch' }
export type TextLayer = LayerBase & { type: 'text'; text: string; style: 'heading' | 'body' | 'label'; size: number; ink: string; align: 'left' | 'center' | 'right' }
export type Layer = ImageLayer | TextLayer
export type Chapter = { id: string; name: string; length: number; blend: number; background: string; camera: Frame<Motion>[]; layers: Layer[] }
export type Story = { version: 1; title: string; chapters: Chapter[] }

export const LIMITS = { chapters: 12, layers: 16, keys: 48, mediaBytes: 8_000_000, projectBytes: 16_000_000 }
export const NEUTRAL_CAMERA: Motion = Object.freeze({ x: 0, y: 0, scale: 1, angle: 0 })
export const NEUTRAL: Pose = Object.freeze({ ...NEUTRAL_CAMERA, opacity: 1 })
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const range = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback
const integer = (value: unknown, fallback: number, min: number, max: number) => Math.round(range(value, fallback, min, max))
const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const label = (value: unknown, fallback: string, length = 80) =>
  typeof value === 'string' ? value.trim().slice(0, length) || fallback : fallback
const colour = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value) ? value : fallback
const ease = (value: unknown): Easing =>
  typeof value === 'string' && Object.hasOwn(EASINGS, value) ? value as Easing : 'smooth'

function list(value: unknown, max: number, subject: string): unknown[] {
  if (!Array.isArray(value) || value.length > max) throw new Error('Use up to ' + max + ' ' + subject + '.')
  return value
}

function identifier(value: unknown, seen: Set<string>) {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9-]{0,56}$/.test(value) || seen.has(value)) {
    throw new Error('The project has an invalid or repeated chapter or layer ID.')
  }
  seen.add(value)
  return value
}

export function imageSource(value: string) {
  const source = value.trim()
  if (/^data:image\/(?:png|jpeg|webp|avif|gif);base64,[a-z0-9+/=]+$/i.test(source) ||
    /^data:image\/svg\+xml;charset=utf-8,%3Csvg/i.test(source)) {
    if (source.length <= 1_500_000) return source
    throw new Error('Choose a smaller image.')
  }
  if (source.length <= 2400 && source && !/[\r\n\t]/.test(source)) {
    const url = new URL(source, document.baseURI)
    if (['http:', 'https:', 'file:'].includes(url.protocol)) return source
  }
  throw new Error('Use an image file or an HTTP or HTTPS image URL.')
}

function motion(value: unknown, camera: boolean): Motion {
  const raw = asRecord(value)
  return {
    x: range(raw.x, 0, -120, 120), y: range(raw.y, 0, -120, 120),
    scale: range(raw.scale, 1, .05, camera ? 4 : 6), angle: range(raw.angle, 0, -1080, 1080),
  }
}

function frameList<T extends Motion>(value: unknown, decode: (pose: unknown) => T) {
  const byTime = new Map<number, Frame<T>>()
  for (const item of list(value, LIMITS.keys, 'keys per track')) {
    const frame = asRecord(item)
    const time = integer(frame.time, 0, 0, 1000)
    byTime.set(time, { time, easing: ease(frame.easing), pose: decode(frame.pose) })
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

function readLayer(input: unknown, ids: Set<string>): Layer {
  const raw = asRecord(input), rect = asRecord(raw.rect)
  const base: LayerBase = {
    id: identifier(raw.id, ids), name: label(raw.name, 'Layer'),
    rect: {
      x: range(rect.x, 0, -150, 150), y: range(rect.y, 0, -150, 150),
      width: range(rect.width, 100, 1, 240), height: range(rect.height, 100, 1, 240),
    },
    depth: range(raw.depth, 0, 0, 1.75), hidden: raw.hidden === true,
    frames: frameList(raw.frames, value => ({ ...motion(value, false), opacity: range(asRecord(value).opacity, 1, 0, 1) })),
  }
  if (raw.type === 'image') return {
    ...base, type: 'image', source: imageSource(typeof raw.source === 'string' ? raw.source : ''),
    alt: label(raw.alt, '', 300), fit: raw.fit === 'contain' || raw.fit === 'stretch' ? raw.fit : 'cover',
  }
  if (raw.type === 'text') return {
    ...base, type: 'text', text: label(raw.text, 'Text', 1200),
    style: raw.style === 'body' || raw.style === 'label' ? raw.style : 'heading',
    size: range(raw.size, 8, .8, 24), ink: colour(raw.ink, '#f4f7ef'),
    align: raw.align === 'center' || raw.align === 'right' ? raw.align : 'left',
  }
  throw new Error('Choose an image or text layer.')
}

export function readStory(input: unknown): Story {
  const raw = asRecord(input)
  if (raw.version !== 1) throw new Error('Use a Scroll Story Studio project with version 1.')
  const ids = new Set<string>()
  const chapters = list(raw.chapters, LIMITS.chapters, 'chapters').map(value => {
    const chapter = asRecord(value)
    const layers = new Set<string>()
    return {
      id: identifier(chapter.id, ids), name: label(chapter.name, 'Chapter'),
      length: integer(chapter.length, 110, 30, 450), blend: integer(chapter.blend, 15, 0, 45),
      background: colour(chapter.background, '#102029'),
      camera: frameList(chapter.camera, value => motion(value, true)),
      layers: list(chapter.layers, LIMITS.layers, 'layers in a chapter').map(value => readLayer(value, layers)),
    }
  })
  if (!chapters.length) throw new Error('Add at least one chapter.')
  return { version: 1, title: label(raw.title, 'Untitled story'), chapters }
}
