import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import express, { type Express, type Request, type Response, Router } from 'express'
import { DrumbeatsApiClient } from './api/client.js'
import { buildProtectedResourceMetadata, PROTECTED_RESOURCE_METADATA_PATH } from './auth/resource-metadata.js'
import { toolsForScopes } from './auth/scope-map.js'
import { TokenVerificationError, verifyBearerToken } from './auth/verify-token.js'
import { type AppConfig, loadConfig } from './config.js'
import { registerTools } from './tools/index.js'
import type { ToolContext } from './tools/types.js'
import { apiUserAgent, SERVER_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from './version.js'

function bearerFrom(req: Request): string | undefined {
  const header = req.header('authorization')
  if (header === undefined) {
    return undefined
  }
  const [scheme, value] = header.split(' ')
  return scheme?.toLowerCase() === 'bearer' ? value : undefined
}

/**
 * Handles one MCP request: verify the OAuth bearer, build a per-session
 * authenticated REST client, register the scope-gated tool layer, then let the
 * Streamable HTTP transport handle the JSON-RPC exchange.
 */
async function handleMcpRequest(config: AppConfig, req: Request, res: Response): Promise<void> {
  const token = bearerFrom(req)
  if (token === undefined) {
    const metadataUrl = `${config.resourceUrl ?? ''}${PROTECTED_RESOURCE_METADATA_PATH}`
    res
      .status(401)
      .set('WWW-Authenticate', `Bearer resource_metadata="${metadataUrl}"`)
      .json({ error: 'missing bearer token' })
    return
  }

  if (config.resourceUrl === undefined || config.jwtSecret === undefined) {
    res.status(501).json({ error: 'hosted OAuth transport is not configured' })
    return
  }

  try {
    const verified = await verifyBearerToken(token, {
      expectedAudience: config.resourceUrl,
      secret: config.jwtSecret,
    })
    const ctx: ToolContext = {
      api: new DrumbeatsApiClient({
        baseUrl: config.apiBaseUrl,
        serviceBaseUrls: config.serviceBaseUrls,
        auth: { kind: 'bearer', token: verified.raw },
        requestTimeoutMs: config.requestTimeoutMs,
        userAgent: apiUserAgent('hosted', req.get('user-agent')),
      }),
    }

    const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: SERVER_INSTRUCTIONS })
    registerTools(server, ctx, toolsForScopes(verified.scopes))

    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    res.on('close', () => {
      void transport.close()
      void server.close()
    })

    await server.connect(transport)
    await transport.handleRequest(req, res, req.body)
  } catch (error) {
    if (!res.headersSent) {
      const status = error instanceof TokenVerificationError ? 401 : 500
      res.status(status).json({ error: status === 401 ? 'unauthorized' : 'internal error' })
    }
  }
}

/**
 * The hosted routes, defined with root-relative paths on a single Router that is
 * mounted at BOTH `/` and `/mcp`. This makes the app tolerant of the reverse
 * proxy either stripping the `/mcp` prefix (Coolify's default, matching the
 * id/beats/alerts apps) or forwarding it un-stripped — external `/mcp/...` and
 * `/...` both resolve to the same handlers. `WWW-Authenticate` still advertises
 * the absolute external metadata URL, which is served under either mount.
 */
function hostedRouter(config: AppConfig): Router {
  const router = Router()

  router.get('/healthz', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: SERVER_NAME, version: SERVER_VERSION })
  })

  const serveResourceMetadata = (_req: Request, res: Response): void => {
    if (config.resourceUrl === undefined || config.authServer === undefined) {
      res.status(501).json({ error: 'hosted OAuth metadata is not configured' })
      return
    }
    res.json(buildProtectedResourceMetadata({ resourceUrl: config.resourceUrl, authServerUrl: config.authServer }))
  }

  router.get(PROTECTED_RESOURCE_METADATA_PATH, serveResourceMetadata)

  // RFC 9728 §3.2: for a resource identifier WITH a path component (ours is
  // https://api.drumbeats.io/mcp), the canonical metadata URL inserts the
  // well-known segment between host and path — externally
  // `/.well-known/oauth-protected-resource/mcp`. Strict clients (e.g. the
  // Smithery gateway) derive that URL themselves instead of reading
  // `WWW-Authenticate`, so serve it too. Registered on both shapes the proxy
  // can hand us: the full inserted path (no-strip) and the bare resource path
  // left after the proxy strips the well-known prefix (strip).
  const resourcePath = config.resourceUrl === undefined ? undefined : new URL(config.resourceUrl).pathname
  if (resourcePath !== undefined && resourcePath !== '/' && resourcePath !== '') {
    router.get(`${PROTECTED_RESOURCE_METADATA_PATH}${resourcePath}`, serveResourceMetadata)
    router.get(resourcePath, serveResourceMetadata)
  }

  // Smithery-style static server card: lets directory scanners read identity
  // metadata without completing the OAuth flow (their scanners can't consent).
  // Served on both proxy shapes: the full origin path (no-strip) and the bare
  // filename left after the proxy strips the /.well-known/mcp prefix (strip).
  const serveServerCard = (_req: Request, res: Response): void => {
    res.json({ serverInfo: { name: SERVER_NAME, version: SERVER_VERSION } })
  }
  router.get('/.well-known/mcp/server-card.json', serveServerCard)
  router.get('/server-card.json', serveServerCard)

  // The single MCP endpoint at the mount root, tolerant of a trailing slash.
  router.post('/{/}', (req: Request, res: Response) => {
    void handleMcpRequest(config, req, res)
  })

  return router
}

/**
 * Builds the Express app: the hosted router mounted at both `/` and `/mcp` so
 * the deploy works whether or not the proxy strips the `/mcp` prefix.
 */
export function createApp(config: AppConfig): Express {
  const app = express()
  app.use(express.json())
  // Mount the same router at both roots. Two explicit mounts (rather than a
  // `['/', '/mcp']` array) so Express 5 resolves the root `/` GET routes too.
  const router = hostedRouter(config)
  app.use('/mcp', router)
  app.use('/', router)
  return app
}

function main(): void {
  const config = loadConfig()
  const app = createApp(config)
  app.listen(config.port, () => {
    process.stdout.write(`${SERVER_NAME} (http) listening on :${config.port}\n`)
  })
}

// Only boot the listener when run as the entrypoint (`node dist/server-http.js`),
// not when imported (e.g. by tests importing `createApp`).
if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  main()
}
