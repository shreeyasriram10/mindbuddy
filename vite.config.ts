import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage } from 'node:http'

/** Runs the Vercel functions in /api during `npm run dev`, so the whole product works locally. */
function localApi(): Plugin {
  const read = (req: IncomingMessage) =>
    new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = []
      req.on('data', (c: Buffer) => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject)
    })
  return {
    name: 'mindbuddy-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        if (!/^\/api\/[a-z/]+$/.test(path)) return next()
        const file = path.startsWith('/api/auth/') ? '/api/auth/[action].ts' : `${path}.ts`
        try {
          const mod = await server.ssrLoadModule(file)
          const handler = mod[req.method ?? 'GET'] as undefined | ((r: Request) => Promise<Response>)
          if (!handler) { res.statusCode = 405; return res.end() }
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const hasBody = !['GET', 'HEAD'].includes(req.method ?? 'GET')
          const body = hasBody ? new Uint8Array(await read(req)) : undefined
          const out = await handler(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body }))
          res.statusCode = out.status
          out.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v) })
          const cookies = out.headers.getSetCookie()
          if (cookies.length) res.setHeader('set-cookie', cookies)
          res.end(Buffer.from(await out.arrayBuffer()))
        } catch (e) { next(e) }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['DATABASE_URL', 'POSTGRES_URL', 'COMPANION_', 'AI_GATEWAY_']))
  return {
    plugins: [react(), localApi()],
    build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  }
})
