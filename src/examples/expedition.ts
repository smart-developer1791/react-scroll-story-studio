import { NEUTRAL, NEUTRAL_CAMERA, type Chapter, type Frame, type Layer, type Motion, type Pose, type Story, type TextLayer } from '../engine/story'

const svg = (content: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(content)
const shade = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 506" preserveAspectRatio="none">
  <defs>
    <linearGradient id="ink"><stop stop-color="#09141a" stop-opacity=".89"/><stop offset=".56" stop-color="#08151c" stop-opacity=".35"/><stop offset="1" stop-color="#0d1d22" stop-opacity=".02"/></linearGradient>
    <linearGradient id="shore" x2="0" y2="1"><stop offset=".64" stop-color="#111a1a" stop-opacity="0"/><stop offset="1" stop-color="#08141b" stop-opacity=".87"/></linearGradient>
  </defs>
  <rect width="900" height="506" fill="url(#ink)"/><rect width="900" height="506" fill="url(#shore)"/>
</svg>`)
const chart = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 235">
  <g fill="none" stroke="#d1f2db" stroke-opacity=".38" stroke-width=".75">
    <path d="M21 174H355M133 24v183M266 24v183M21 101H355"/><path d="M307 37v29m-14-14h28"/>
    <circle cx="307" cy="52" r="14"/><circle cx="307" cy="52" r="7" stroke-dasharray="1 3"/>
    <path d="M16 205h29m-23-5v10m324-10v10m-10-5h27M33 58l4-6 5 6M334 143l4 6 5-6"/>
  </g>
  <path d="M26 173C67 156 81 159 126 162s64-48 100-49 49 12 68-9 14-18 25-33" fill="none" stroke="#d8f9c9" stroke-width="1.5" stroke-dasharray="3 5" stroke-linecap="round"/>
  <g fill="#e4f9d4" stroke="#c8eeca" stroke-width=".75"><circle cx="26" cy="173" r="2.8"/><circle cx="126" cy="162" r="2.8"/>
  <circle cx="226" cy="113" r="2.8"/><circle cx="319" cy="71" r="3.4"/><circle cx="319" cy="71" r="7.2" fill="none"/></g>
</svg>`)

const pose = (time: number, values: Partial<Pose> = {}, easing: Frame['easing'] = 'smooth'): Frame =>
  ({ time, easing, pose: { ...NEUTRAL, ...values } })
const camera = (time: number, values: Partial<Motion>, easing: Frame['easing'] = 'smooth'): Frame<Motion> =>
  ({ time, easing, pose: { ...NEUTRAL_CAMERA, ...values } })

function text(id: string, name: string, content: string, style: TextLayer['style'], size: number, y: number,
  frames: Frame[]): TextLayer {
  return {
    id, name, type: 'text', style, text: content, size, ink: style === 'label' ? '#dbf3c8' : '#f5f6ed',
    align: 'left', rect: { x: 7.8, y, width: style === 'body' ? 58 : 77, height: style === 'heading' ? 39 : 20 },
    frames, depth: 0, hidden: false,
  }
}

const wash: Layer = {
  id: 'shade', type: 'image', name: 'Text contrast', source: shade, alt: '', fit: 'stretch',
  rect: { x: 0, y: 0, width: 100, height: 100 }, depth: 0, hidden: false, frames: [pose(0)],
}
const route: Layer = {
  id: 'route', type: 'image', name: 'Route tracing', source: chart, alt: '', fit: 'contain',
  rect: { x: 55, y: 38, width: 40, height: 39 }, depth: .2, hidden: false,
  frames: [pose(0, { x: 4, opacity: .16 }), pose(420, { opacity: .84 }), pose(1000, { x: -2, opacity: .67 })],
}

const makeChapter = (id: string, name: string, label: string, title: string, notes: string,
  image: string, alt: string, length: number, blend: number, moves: Frame<Motion>[], showRoute = true): Chapter => ({
  id, name, length, blend, background: '#101e28', camera: moves,
  layers: [
    {
      id: 'panorama', name: 'Panorama', type: 'image', source: image, alt, fit: 'cover', hidden: false,
      rect: { x: -6, y: -6, width: 112, height: 112 }, depth: 1, frames: [pose(0), pose(1000)],
    },
    wash,
    ...(showRoute ? [route] : []),
    text('label', 'Chapter label', label, 'label', 1.5, 19, [pose(0), pose(1000, { y: -2, opacity: .83 })]),
    text('title', 'Heading', title, 'heading', 12.1, 30, [pose(0), pose(1000, { y: -4, x: -1.5, opacity: .89, scale: .965 })]),
    text('body', 'Field notes', notes, 'body', 2.0, 71,
      [pose(0, { opacity: .89 }), pose(460, { y: -1.5 }), pose(1000, { y: -4.5, opacity: .81 })]),
  ],
})

export function expedition(base: string): Story {
  const asset = (name: string) => new URL('story/' + name + '.webp', new URL(base, document.baseURI)).href
  return {
    version: 1, title: 'The Far North', chapters: [
      makeChapter('approach', 'The approach', 'Fjord approach', 'The Far\nNorth',
        'At the mouth of the fjord, the last warm light settles on the water. We steer toward the snow line.',
        asset('approach'), 'Snow-filled cliffs rise over a dark Arctic fjord.', 125, 20,
        [camera(0, { x: 0, scale: 1.015 }), camera(520, { x: 1.5, y: -.5, scale: 1.085 }), camera(1000, { x: 4.4, y: -2.2, scale: 1.18 })]),
      makeChapter('crossing', 'The crossing', 'Through the pack', 'Across\nthe lead',
        'The pack ice opens into a dark channel. From above, the route is a thin seam between the floes.',
        asset('crossing'), 'An irregular blue lead cuts through a field of fractured sea ice.', 145, 26,
        [camera(0, { x: -1.6, scale: 1.09 }), camera(550, { y: -2, x: 1.8, scale: 1.14, angle: -.6 }), camera(1000, { y: 2.7, x: 5, scale: 1.23 })]),
      makeChapter('blue-hour', 'Blue hour', 'The sheltered bay', 'Blue\nhour',
        'We cut the engine as the ridge goes dark. For a moment, the only movement is the light on the water.',
        asset('blue-hour'), 'Icebergs and a faint aurora reflect in a still bay at blue hour.', 115, 0,
        [camera(0, { x: 0, y: -1.2, scale: 1.045 }), camera(1000, { x: -2.5, y: -1.5, scale: 1.135 })], false),
    ],
  }
}
