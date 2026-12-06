export const MAX_SVG_BYTES = 96_000
const svgNamespace = 'http://www.w3.org/2000/svg'
const drawings = new Set('path rect circle ellipse line polygon polyline text use'.split(' '))
const containers = new Set('svg g defs symbol clipPath mask linearGradient radialGradient stop title desc tspan'.split(' '))
const attributes = new Set((
  'd id x y x1 y1 x2 y2 width height cx cy r rx ry fx fy fr dx dy viewBox preserveAspectRatio points transform ' +
  'fill fill-rule fill-opacity opacity color stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit ' +
  'stroke-dasharray stroke-dashoffset stroke-opacity vector-effect paint-order clip-path clip-rule clipPathUnits ' +
  'mask maskUnits maskContentUnits gradientUnits gradientTransform spreadMethod stop-color offset stop-opacity ' +
  'font-family font-size font-weight font-style letter-spacing text-anchor textLength lengthAdjust dominant-baseline ' +
  'alignment-baseline text-decoration visibility display'
).split(/\s+/))
const fragmentName = /^#[\w:.-]+$/
const localPaint = /^url\(\s*#[\w:.-]+\s*\)(?:\s+[\w#-]+)?$/i
type Artwork = { source: string; width: number; height: number }
const cache = new Map<string, Artwork>()
const asBytes = new TextEncoder()

export function readArtwork(source: string): Artwork {
  const cached = cache.get(source)
  if (cached) return cached
  if (!source.trim() || source.length > MAX_SVG_BYTES || asBytes.encode(source).length > MAX_SVG_BYTES) {
    throw new Error('Use an SVG up to 96 KB.')
  }
  let input = source.trim()
  const tag = input.match(/<svg(?=[\s>])[^>]*>/)
  if (tag && !/\bxmlns\s*=/.test(tag[0])) {
    input = input.replace(tag[0], tag[0].replace('<svg', '<svg xmlns="' + svgNamespace + '"'))
  }
  const document = new DOMParser().parseFromString(input, 'image/svg+xml')
  const root = document.documentElement
  if (document.doctype || root.localName !== 'svg' || root.namespaceURI !== svgNamespace) {
    throw new Error('Enter a complete SVG document.')
  }
  root.querySelectorAll('script, style, metadata').forEach(node => node.remove())
  const elements = [root, ...root.querySelectorAll('*')]
  if (elements.length > 1200 || !elements.some(node => drawings.has(node.localName) && !node.closest('defs, symbol, clipPath, mask'))) {
    throw new Error('Use a visible vector drawing with up to 1,200 elements.')
  }

  const dimension = (name: string) => {
    const value = root.getAttribute(name) ?? ''
    return /^\d+(?:\.\d+)?(?:px)?$/.test(value) ? Number.parseFloat(value) : 0
  }
  const view = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number) ??
    [0, 0, dimension('width'), dimension('height')]
  const [x, y, width, height] = view
  if (view.length !== 4 || !view.every(Number.isFinite) || width <= 0 || height <= 0 ||
    Math.max(width / height, height / width) > 32 || Math.max(Math.abs(x), Math.abs(y), width, height) > 200000) {
    throw new Error('Set a positive viewBox or numeric width and height with an aspect ratio up to 32:1.')
  }

  const allowed = (name: string, value: string) => attributes.has(name) && (!/url\s*\(/i.test(value) || localPaint.test(value))
  const ids = new Map<string, Element>()
  const uses: string[] = []
  for (const node of elements) {
    const kind = node.localName
    if (node.namespaceURI !== svgNamespace || (!drawings.has(kind) && !containers.has(kind))) {
      throw new Error('Use vector paths, shapes, or text. Expand unsupported effects before importing.')
    }
    const href = node.getAttribute('href') ?? node.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
    const style = node.getAttribute('style')?.split(';') ?? []
    for (const attribute of [...node.attributes]) {
      if (attribute.namespaceURI || !allowed(attribute.name, attribute.value)) node.removeAttributeNode(attribute)
    }
    for (const declaration of style) {
      const split = declaration.indexOf(':')
      if (split < 0) continue
      const name = declaration.slice(0, split).trim()
      const value = declaration.slice(split + 1).trim()
      if (allowed(name, value)) node.setAttribute(name, value)
    }
    if (href && fragmentName.test(href) && ['use', 'linearGradient', 'radialGradient'].includes(kind)) {
      node.setAttribute('href', href)
      if (kind === 'use') uses.push(href.slice(1))
    } else if (kind === 'use') {
      throw new Error('Use local references such as href="#mark".')
    }
    if (node.id) ids.set(node.id, node)
  }
  for (const id of uses) {
    const target = ids.get(id)
    if (!target || target.localName === 'use' || target.querySelector('use')) {
      throw new Error('Expand missing and nested SVG references.')
    }
  }
  root.setAttribute('viewBox', view.join(' '))
  root.removeAttribute('width')
  root.removeAttribute('height')
  const normalized = new XMLSerializer().serializeToString(root)
  if (asBytes.encode(normalized).length > MAX_SVG_BYTES) throw new Error('Use an SVG up to 96 KB.')
  const artwork = { source: normalized, width, height }
  cache.set(source, artwork)
  cache.set(normalized, artwork)
  while (cache.size > 50) cache.delete(cache.keys().next().value!)
  return artwork
}

export const artworkURL = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
