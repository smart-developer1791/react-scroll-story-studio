import { resolve } from 'node:path'
import { build, defineConfig, type Plugin, type ResolvedConfig } from 'vite'
import react from '@vitejs/plugin-react'

function standaloneStory(): Plugin {
  let config: ResolvedConfig
  let pending: Promise<string> | undefined
  async function compile() {
    const result = await build({
      root: config.root, configFile: false, mode: config.mode, publicDir: false, logLevel: 'error',
      build: {
        write: false, emptyOutDir: false, copyPublicDir: false, reportCompressedSize: false,
        lib: {
          entry: resolve(config.root, 'src/engine/standalone.ts'),
          name: 'ScrollStory', formats: ['iife'], fileName: 'scroll-story',
        },
      },
    })
    const output = Array.isArray(result) ? result[0] : result
    if (!('output' in output)) throw new Error('The standalone story did not build.')
    const chunk = output.output.find(item => item.type === 'chunk')
    if (!chunk) throw new Error('The standalone story is missing its entry point.')
    return chunk.code
  }

  return {
    name: 'standalone-scroll-story',
    configResolved(resolved) { config = resolved },
    configureServer(server) {
      server.watcher.on('all', (_event, file) => {
        if (file.includes('/src/engine/') || file.includes('/src/examples/')) pending = undefined
      })
      server.middlewares.use(async (request, response, next) => {
        if (request.url?.split('?')[0] !== config.base + 'scroll-story.js') { next(); return }
        try {
          pending ??= compile()
          const script = await pending
          response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
          response.setHeader('Cache-Control', 'no-cache')
          response.end(script)
        } catch (error) {
          pending = undefined
          next(error)
        }
      })
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'scroll-story.js', source: await compile() })
    },
  }
}

export default defineConfig({ plugins: [react(), standaloneStory()] })
