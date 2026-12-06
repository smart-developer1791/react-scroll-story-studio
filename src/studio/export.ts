import type { Story } from '../engine/story'
import { dataURL } from './media'

export const runtimeURL = import.meta.env.BASE_URL + 'scroll-story.js'
const sampleURL = new URL(import.meta.env.BASE_URL + 'story/', document.baseURI).href
const images = new Map<string, Promise<string>>()

function picture(source: string) {
  const cached = images.get(source)
  if (cached) return cached
  const request = fetch(source).then(response => {
    if (!response.ok) throw new Error('A sample image could not be loaded.')
    return response.blob()
  }).then(dataURL).catch(error => {
    images.delete(source)
    throw error
  })
  images.set(source, request)
  return request
}

export async function portableStory(story: Story): Promise<Story> {
  return {
    ...story,
    chapters: await Promise.all(story.chapters.map(async chapter => ({
      ...chapter,
      layers: await Promise.all(chapter.layers.map(async layer =>
        layer.type === 'image' && layer.source.startsWith(sampleURL)
          ? { ...layer, source: await picture(layer.source) } : layer)),
    }))),
  }
}

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!)

export function embedCode(story: Story, path: string, runtime?: string) {
  const widget = '<scroll-story data-story="' + escape(JSON.stringify(story)) + '">' + escape(story.title) + '</scroll-story>'
  const script = runtime === undefined
    ? '<script defer src="' + escape(path.trim() || './scroll-story.js') + '"></script>'
    : '<script>\n' + runtime.replace(/<\/script/gi, '<\\/script') + '\n</script>'
  return widget + '\n' + script
}

let scriptText: Promise<string> | undefined
export function loadRuntime() {
  scriptText ??= fetch(runtimeURL).then(response => {
    if (!response.ok) throw new Error('The widget file could not load.')
    return response.text()
  }).catch(error => {
    scriptText = undefined
    throw error
  })
  return scriptText
}

export function saveFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1200)
}

export function savePage(story: Story, snippet: string) {
  const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(story.title)}</title>
  <style>
    body { margin: 0; color: #edf7ef; background: #101e26; font: 16px/1.5 system-ui, sans-serif; }
    footer { max-width: 65ch; margin: auto; padding: 3rem 1rem; }
  </style>
</head>
<body>
${snippet}
<footer>End of ${escape(story.title)}</footer>
</body>
</html>`
  saveFile('scroll-story.html', page, 'text/html;charset=utf-8')
}
