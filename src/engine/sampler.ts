import { clamp, type Easing, type Frame, type Motion, type Story } from './story'

const lerp = (a: number, b: number, time: number) => a + (b - a) * time
function ease(t: number, curve: Easing) {
  switch (curve) {
    case 'linear': return t
    case 'out': return 1 - (1 - t) ** 3
    case 'in': return t ** 3
    default: return t * t * (3 - 2 * t)
  }
}

export function atTime<T extends Motion>(frames: Frame<T>[], time: number, fallback: T): T {
  if (!frames.length) return fallback
  if (time <= frames[0].time) return frames[0].pose
  const index = frames.findIndex(frame => frame.time >= time)
  if (index < 0) return frames[frames.length - 1].pose
  const before = frames[index - 1], after = frames[index]
  const t = ease((time - before.time) / (after.time - before.time), after.easing)
  const pose = {
    ...before.pose, x: lerp(before.pose.x, after.pose.x, t), y: lerp(before.pose.y, after.pose.y, t),
    scale: lerp(before.pose.scale, after.pose.scale, t), angle: lerp(before.pose.angle, after.pose.angle, t),
  }
  if ('opacity' in pose && 'opacity' in after.pose) {
    pose.opacity = lerp(Number(pose.opacity), Number(after.pose.opacity), t)
  }
  return pose
}

export type Span = { start: number; length: number }
export function measureStory(story: Story) {
  let total = 0
  const spans = story.chapters.map(chapter => {
    const span = { start: total, length: chapter.length }
    total += span.length
    return span
  })
  return { spans, total }
}

export function locate(spans: Span[], total: number, progress: number) {
  const position = clamp(progress, 0, 1) * total
  const candidate = spans.findIndex(span => position < span.start + span.length)
  const index = candidate < 0 ? spans.length - 1 : candidate
  const span = spans[index]
  return { index, time: clamp((position - span.start) / span.length * 1000, 0, 1000) }
}

export function blendAt(time: number, percent: number) {
  if (!percent) return 0
  const window = percent * 10
  return ease(clamp((time - (1000 - window)) / window, 0, 1), 'smooth')
}

export function scrollProgress(top: number, edge: number, travel: number) {
  if (travel <= 0) return top < edge ? 1 : 0
  return clamp((edge - top) / travel, 0, 1)
}
