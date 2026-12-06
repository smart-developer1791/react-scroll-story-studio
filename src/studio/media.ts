import { LIMITS, imageSource } from '../engine/story'
import { artworkURL, readArtwork } from './svg'

export function dataURL(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result)), { once: true })
    reader.addEventListener('error', () => reject(new Error('The image could not be read.')), { once: true })
    reader.readAsDataURL(file)
  })
}

function encode(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('The image could not be prepared.')), 'image/webp', .85))
}

export const svgSource = (source: string) => artworkURL(readArtwork(source).source)

export async function prepareMedia(file: File) {
  if (file.size > LIMITS.mediaBytes) throw new Error('Choose an image up to 8 MB.')
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) return svgSource(await file.text())
  if (!/^image\/(?:png|jpeg|webp|avif|gif)$/.test(file.type)) throw new Error('Choose PNG, JPEG, WebP, AVIF, GIF, or SVG.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const width = image.naturalWidth, height = image.naturalHeight
    if (!width || !height) throw new Error('The image has no dimensions.')
    const size = Math.max(width, height)
    if (file.size < 650000 && size <= 1800) return imageSource(await dataURL(file))
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('The browser could not resize this image.')
    for (const limit of [1600, 1150, 800]) {
      const scale = Math.min(1, limit / size)
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = await encode(canvas)
      if (blob.size < 1050000) return imageSource(await dataURL(blob))
    }
    throw new Error('Choose a smaller image.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
