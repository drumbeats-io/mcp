import { describe, expect, it } from 'vitest'
import { apiUserAgent, SERVER_VERSION } from '../src/version'

describe('apiUserAgent', () => {
  it('names the server, version and transport', () => {
    expect(apiUserAgent('stdio')).toBe(`drumbeats-mcp/${SERVER_VERSION} (stdio)`)
  })

  it('appends the calling client on the hosted transport', () => {
    expect(apiUserAgent('hosted', 'claude-code/2.1.345 (cli)')).toBe(
      `drumbeats-mcp/${SERVER_VERSION} (hosted) claude-code/2.1.345 (cli)`
    )
  })

  it('ignores a missing or blank client User-Agent', () => {
    expect(apiUserAgent('hosted')).toBe(`drumbeats-mcp/${SERVER_VERSION} (hosted)`)
    expect(apiUserAgent('hosted', '   ')).toBe(`drumbeats-mcp/${SERVER_VERSION} (hosted)`)
  })

  it('drops control and non-ASCII characters and caps the client part at 100 characters', () => {
    const ua = apiUserAgent('hosted', `evil\r\nX-Injected: 1 ${'a'.repeat(200)} ü`)
    expect(ua).not.toMatch(/[\r\n]/)
    expect(ua.length).toBe(`drumbeats-mcp/${SERVER_VERSION} (hosted) `.length + 100)
  })
})
