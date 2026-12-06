<div align="center">

# 🏔️ Scroll Story Studio

**Build a layered story that follows the reader's scroll position**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#netlify)
[![MIT License](https://img.shields.io/badge/License-MIT-BDDCA7?style=for-the-badge)](LICENSE)

*Plan a sequence of chapters, animate the camera and artwork, and embed it on any page.*

</div>

---

## ✨ Highlights

- Editable chapters with individual scroll lengths and crossfades.
- Camera, image, and text tracks with keyframed position, rotation, scale, and easing. Layers also have opacity and camera depth.
- A scrubber for editing each chapter and a full-page preview for testing the complete story.
- Photo uploads, SVG source, linked images, and styled text.
- Browser-local drafts, undo and redo, and importable JSON project files.
- A standalone script and HTML export with the example photos and uploaded media included.
- A [plain HTML demo](public/embed-demo.html) that leaves the surrounding site in normal document flow.

## 🎛️ Build a story

1. Load **The Far North** from **Project** or start a blank story. The chapter list lets you open and add chapters.
2. In **Chapter**, set **Scroll length** and **Crossfade tail**. A length of 100 vh uses one scrollport height of travel. The tail controls how much of the outgoing chapter blends into the next one.
3. Use the buttons in **Layers** to add an image or text. Set **Camera depth** to zero to keep a layer fixed to the stage. Higher values give it more camera motion.
4. Select **Camera** or a layer. Place the **Timeline playhead** at a position and edit a transform to create a keyframe. Select a diamond to change its position, pose, or easing. Easing applies to the segment entering the selected keyframe.
5. Open **View story** and scroll both ways. Use the chapter buttons to jump to a particular chapter. **Export** prepares the same story for your site.

The editor accepts PNG, JPEG, WebP, AVIF, GIF, and SVG files up to 8 MB. It resizes large raster uploads for the web. Use still artwork for motion tied entirely to the scroll position. SVG source supports shapes, paths, gradients, text, masks, clips, and local references up to 96 KB. The text size is measured as a percentage of stage width.

## 🧩 Embed on a site

For **Script file**, use **Download JS** to get `scroll-story.js`. Upload it to your site and paste the generated snippet into the page. Multiple stories can share one script. **Single HTML snippet** includes the runtime inline. **Download HTML** saves a complete page. Linked images keep their URLs. The example panoramas and uploaded images travel with the export.

Put the widget in normal page flow or inside a scrollable container. The stage stays visible during the authored travel and releases when the story completes. To accommodate a fixed or sticky header, set `--scroll-story-top`. Use `--scroll-story-height` and `--scroll-story-radius` to adjust the stage. Preserve the intended scroll container when styling the widget's ancestors. [CSS sticky positioning](https://www.w3.org/TR/css-position-3/#sticky-pos)

The widget's `goToChapter(index)` method accepts a zero-based chapter index. The bubbling `scroll-story:chapter` event includes the chapter ID, name, index, and normalized global progress. The `progress` property reads the current position.

```js
customElements.whenDefined('scroll-story').then(() => {
  const story = document.querySelector('scroll-story')
  story.addEventListener('scroll-story:chapter', ({ detail }) => {
    console.log(detail.name, detail.progress)
  })
  document.querySelector('#next-chapter').addEventListener('click', () => {
    story.goToChapter(1)
  })
})
```

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Editor | React 19, TypeScript 5.9, Lucide React, CSS |
| Playback | Pure keyframe sampling, viewport geometry, and CSS transforms |
| Widget | Standalone JavaScript, a custom element, and Shadow DOM |
| Draft | Browser localStorage and downloadable JSON |
| Build | Vite 8, npm, Node.js 24.14.0 |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

The editor and standalone widget use the same renderer. The player measures the sticky region against the scrollport, maps that position to a weighted chapter span, and samples each track at the resulting time. Returning to the same position evaluates the same poses, including both sides of a crossfade. Passive scroll events schedule one pending animation frame. The renderer holds the current chapter and any incoming chapter used in a blend, and preloads the neighboring images. [CSSOM View](https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect)

The separate text transcript is available to assistive technology. The chapter buttons work with the keyboard. Reduced motion swaps between still chapter frames while preserving normal scrolling and navigation.

## 🗂️ Project Structure

```text
react-scroll-story-studio/
├── public/
│   ├── embed-demo.html     # The Far North on a plain HTML page
│   ├── story/              # Three optimized WebP panoramas
│   ├── fonts/
│   └── story-mark.svg
├── src/
│   ├── engine/             # Data model, sampling, sticky player, and renderer
│   ├── examples/           # The Far North chapters and vector overlays
│   ├── studio/             # History, image processing, and export
│   ├── ui/                 # Timeline, chapter editor, and dialogs
│   ├── App.tsx
│   └── index.css
├── .node-version
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the Node.js version pinned in [.node-version](.node-version).

```bash
npm ci
npm run dev
```

`npm run typecheck` checks TypeScript. `npm run build` checks types and generates the studio, runtime, and demo in `dist/`. `npm run preview` serves that output. Visit `/embed-demo.html` to try the story embedded in a normal page.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Push the project to GitHub, import the repository, and select its production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repo. Use `react-scroll-story-studio` if the project is inside a larger repo. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

The build and publish settings are declared in [netlify.toml](netlify.toml). [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Open Cloudflare Pages](https://img.shields.io/badge/Deploy_to-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**, then select the repository and its production branch.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repo. Use `react-scroll-story-studio` if the project is inside a larger repo. |

Choose **Save and Deploy**. The output directory is also declared in [wrangler.jsonc](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 🎨 Credits

**The Far North** is a fictional expedition. All three panoramas were created with the built-in ImageGen tool and optimized as WebP. [The approach](public/story/approach.webp) · [The crossing](public/story/crossing.webp) · [Blue hour](public/story/blue-hour.webp)

<details>
<summary>Image generation prompts</summary>

### The approach

Generate one original photorealistic editorial landscape photograph, very wide 3:2 crop-safe panorama for an immersive scrolling polar expedition story. North Atlantic Arctic fjord from just above the water at early twilight. A serrated glaciated mountain peninsula with snow-filled gullies rises on the right half; the left half is darker open slate sea and layered low cloud, clean enough for live ivory type to be placed by the website later. The water currents and a few subtle ice fragments lead the eye from lower center toward the distant glacier. Deep ocean teal, misted silver, muted blue, a faint cold glint at the horizon. Documentary expedition photography, restrained cinematic lighting, tangible water and stone textures, natural scale. Full-bleed, strong horizontal composition with skies and sea that tolerate slight cropping, no typography, lettering, logo, UI overlay, humans, vessels, borders or watermark.

### The crossing

Generate one original photorealistic editorial landscape photograph, wide 3:2 crop-safe panoramic frame for chapter two of a refined Arctic expedition web story. Medium-high oblique drone viewpoint over blue glacial sea ice and snow at late overcast day, large irregular dark teal lead cutting diagonally through glistening frosted ice slabs and compressed ice floes. A narrow rugged snow ridge and exceptionally realistic earth-scale ice fissures on the right, moody deep blue shadows and darker, low-contrast left third for live editorial type later. Rich quiet cyan and slate tones, authentic crystalline texture, slight weather haze, premium documentary expedition photography. No people, equipment, buildings, drawn map lines, lettering, labels, interface, borders, logos or watermarks.

### Blue hour

Generate one original photorealistic editorial landscape photograph, wide 3:2 crop-safe panoramic frame for the closing scene of an immersive polar expedition story. Looking across a quiet Arctic bay at true blue hour with chunky icebergs floating just below a mountain silhouette. Cold deep navy foreground, a faint soft jade aurora high and to the right, gentle luminous silver-blue light on iceberg facets, long dark reflections in still water. Mountain and most visual emphasis right of center, slightly darker and calmer left third for the site's live pale type. High-end expedition documentary photography, subdued aurora, plausible natural atmosphere, deep tonal depth, full bleed. No typography, people, vehicles, logos, borders, watermark, graphics or interface.

</details>

## 📄 License

The editor and widget code are [MIT](LICENSE). [Inter license](public/fonts/Inter-LICENSE) · [Instrument Serif license](public/fonts/Instrument-Serif-LICENSE)
