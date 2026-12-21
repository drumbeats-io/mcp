# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.5.7] - 2026-12-21

### Changed

- `create_monitor` describes the `UPTIME_HTTP` schedule as one of `30s` (paid plans only), `1m`, `3m` or `5m`, and suggests `1m`. The API refuses other uptime intervals for new monitors and interval changes. `JOB_HEARTBEAT` keeps the free-form interval string. Tool names, inputs and outputs are unchanged.

## [0.5.6] - 2026-12-20

### Changed

- Tool descriptions use the same words as the app and docs: a ping is the request, its signal is start, success, fail or log, a run goes from start to finish. "Check-in" and "hard timeout" are gone; `ping_failure` says it sends the `/fail` signal. Tool names, inputs and outputs are unchanged.

## [0.5.5] - 2026-12-19

### Changed

- The listing name is now "Drumbeats.io MCP": a `title` in `server.json` for the MCP Registry, the npm description, the Claude Desktop extension display name and the README. Running text still says Drumbeats. No change to tools or behaviour.

## [0.5.4] - 2026-12-16

### Changed

- Requests to the Drumbeats API now carry a `User-Agent`: `drumbeats-mcp/<version> (stdio)` on the npm server, and `drumbeats-mcp/<version> (hosted)` followed by the calling client's own User-Agent (for example `claude-code/2.1.345`) on the hosted server. The client part is limited to printable ASCII and 100 characters. Pings sent through `ping_start`, `ping_success` and `ping_failure` now show which server and client sent them in the ping's user agent. Before this, they carried Node's default.

## [0.5.3] - 2026-12-16

### Added

- A Claude Code plugin in `claude-plugin/`, listed by the marketplace file `.claude-plugin/marketplace.json`. It connects the hosted server and adds the `set-up-monitoring` skill, which finds scheduled jobs and agent runs in a repository, proposes monitors, creates the approved ones, adds the pings and sends a test run. Install with `claude plugin install drumbeats --marketplace drumbeats-io/mcp`. The plugin is not part of the npm package.
- `glama.json` at the repository root names the maintainers (`urtuba`, `k-salih`), which is how Glama lets an organization claim its server listing.

### Changed

- The server instructions and the `ping_success`, `ping_failure` and `create_monitor` descriptions now tell an agent how to report its own scheduled runs: one `JOB_CRON` monitor for its schedule, `ping_start` when a run begins, `ping_success` only after checking the result exists, `ping_failure` with the reason otherwise. The README has the same recipe under "Report job runs".
- Updated development tooling: `@biomejs/biome` 2.6.3 → 2.6.10, `vitest` 5.0.5 → 5.1.2, `@types/node` 22.20.5 → 22.20.7, and the CodeQL workflow's `github/codeql-action` to 4.39.5. The published package is unchanged by these.

### Removed

- The Smithery badge in the README. Smithery became part of Arcade and shut down its MCP proxy on 31 October 2026; the badge linked to a page that no longer exists.

## [0.5.2] - 2026-10-28

### Added

- Each GitHub release has the Claude Desktop bundle (`drumbeats-mcp-vX.Y.Z.mcpb`) attached again. The release workflow builds it from the same tarball as the npm package and checks that it starts before releasing. Releases 0.4.0 to 0.5.1 shipped without one.

### Changed

- New README: setup for the hosted server and for `npx`, client by client, and the tools grouped by task with the permission each one needs. The descriptions on npm, the MCP Registry and the Claude Desktop bundle are shorter and say what the server does.
- The release workflow uses the Node.js 24 versions of the GitHub artifact actions.
- Updated development tooling: `typescript` 6.0.3 → 7.0.2, `vitest` 4.1.10 → 5.0.5, `@biomejs/biome` 2.5.15 → 2.6.3, and the CodeQL workflow's `github/codeql-action` to v4.37.3, now pinned by commit SHA. The compiled JavaScript in the published package is unchanged; the type declaration files differ only in quote style and the order of union members.

## [0.5.1] - 2026-10-27

### Changed

- Updated runtime dependencies: `@modelcontextprotocol/sdk` 1.29.0 → 1.32.2, `zod` 4.4.3 → 4.6.7, and `express` 5.2.1 → 5.3.0. No tool, parameter, or output changed.

### Security

- Updated indirect dependencies with published advisories: `body-parser` (denial of service on compressed bodies), `fast-uri` and `ip-address` (URL and address parsing that could bypass host checks), and `hono` / `@hono/node-server`. `npm audit --omit=dev` now reports no known vulnerabilities.

## [0.5.0] - 2026-10-27

### Added

- Three heartbeat ping tools, bringing the tool count to nineteen: `ping_start`, `ping_success`, and `ping_failure`. Each sends `POST /v1/ping/:monitorId/:event` on the beats service, so an agent can report a job run without a `curl` to the ping URL — useful where outbound HTTP needs an allowlist, such as Claude Code cloud scheduled tasks. Inputs: `monitor_id` (UUID), optional `run_id` to pair a start with its finish, optional `message` (short note), and optional `payload` (longer text, first 10 KB stored). `ping_start` generates and returns a `run_id` when none is given. A paused monitor comes back as `recorded: false` instead of an error. The tools sit under the `manage_monitors` scope, like the other monitor write tools.

## [0.4.1] - 2026-07-26

### Fixed

- `list_projects` with `include=["channels"]` reported `type: null` for every notification channel against the 2026-07 Drumbeats API, which renamed the channel-type key from `channel` to `type`. The tool now reads `type` first and falls back to `channel`, so one build works with both the current API and older servers — nothing in the tool's own output shape changed.

## [0.4.0] - 2026-07-15

### Added

- `uptime_locations` parameter on `create_monitor` and `update_monitor` (UPTIME_HTTP only, beta): an array of `"eu-central" | "us-east"`, 1-2 entries, matching the API's registry-slug validation. The API is the authority on the "must include eu-central" rule and on rejecting `us-east` where multi-location checking isn't enabled for a project (403) — this tool only narrows the accepted shape, it doesn't re-derive that business rule client-side. Each additional location consumes 1 extra beat per check cycle.
- `check_status` (`"ok" | "probe_error"`) on `get_monitor_history`'s `checks` result, alongside the existing `check_region`, to distinguish a real target-down failure from a probe-unreachable/connectivity gap that carries no verdict. `cycle_id` (nullable) is also now exposed, identifying the check cycle a region's row belongs to.

## [0.3.0] - 2026-07-09

### Added

- Two project write tools, bringing the tool count to sixteen. `create_project` (name + optional description) creates a project and returns its id for use with `create_monitor`; `update_project` applies a partial patch to a project's name and/or description. Both are additive, non-destructive writes (`readOnlyHint: false`, `destructiveHint: false`; `update_project` is also idempotent) that route to the id service (`POST` / `PATCH /v1/projects`). A new `manage_projects` scope gates them: the hosted transport exposes them only to tokens carrying that scope, while stdio registers them as usual. Hitting a plan's project limit returns an upgrade prompt rather than a hard error.
- `outputSchema` on all sixteen tools, so MCP clients get a validated `structuredContent` payload alongside the existing text block (the shared `jsonResult`/`textResult` helpers now populate `structuredContent`; a new `structuredTextResult` helper covers `get_uptime_summary`, which renders prose as its primary content but still declares a schema). `get_monitor_history`'s output varies by its `kind` argument (pings/warnings/checks/response_times); its schema models that as a `data` union rather than a discriminated union, since the installed SDK's output-schema normalization only recognizes plain object schemas at the outputSchema root and does not accept a discriminated union there.
- Smithery badge in the README, alongside the existing CI/npm/License/Glama badges — the server is now listed on Smithery.
- Full `.describe()` coverage on every `create_monitor` / `update_monitor` parameter (previously undescribed): the tolerance/grace-period fields, duration assertions, alert surge protection, retention, notification wiring, timezone, tags, and all ten `uptime_*` fields, cross-checked against `core`'s validation (`packages/beats/src/utils/validation.ts`) and service layer (`packages/beats/src/services/monitor.ts`) rather than guessed.

### Fixed

- `create_monitor`'s tool description mischaracterized `JOB_BASIC` as "a job expected on a fixed interval" — that's `JOB_HEARTBEAT`. `JOB_BASIC` is actually event-driven with no schedule expectation (confirmed against core's monitor service and routes); the description now says so and notes that `grace_period_seconds`/`schedule_tolerance` don't apply to it.

### Changed

- `grace_period_seconds` now rejects values under 15 in both `create_monitor` and `update_monitor` (was `min(0)`), matching a floor the API has always enforced (`grace_period_seconds must be at least 15`) — a lower value can permanently trap a monitor in DOWN. `description` (create) and `slug` (update) now accept an explicit `null`, matching what the API already allows.

## [0.2.1] - 2026-07-02

### Added

- `mcpName` field (`io.github.drumbeats-io/mcp`) in `package.json` and a `server.json` manifest, enabling publication to the [Official MCP Registry](https://registry.modelcontextprotocol.io). The manifest lists both the npm/stdio package and the hosted streamable-HTTP remote at `https://api.drumbeats.io/mcp`. No runtime changes.

## [0.2.0] - 2026-07-01

### Added

- Hosted HTTP transport is now functional end to end. Its routes (the JSON-RPC endpoint, RFC 9728 metadata, and a liveness probe) live on one router mounted at both `/` and `/mcp`, so the app answers whether or not the reverse proxy strips the `/mcp` prefix; `WWW-Authenticate` advertises the absolute external metadata URL, which resolves under either mount. The endpoint verifies inbound OAuth 2.1 bearer tokens minted by the Drumbeats id service: HS256 signature against the shared `JWT_SECRET`, audience (`https://api.drumbeats.io/mcp`, RFC 8707), expiry, and the `oauth` token type. The verified token is forwarded as the `Bearer` credential to the REST API, which remains the authority on authorization.
- Scope-gating: the tools a session exposes are filtered by the token's granted scopes. `read` unlocks the nine read/diagnostic tools; `manage_monitors` adds the five write/lifecycle tools. Unknown scopes are ignored. The stdio transport is unaffected and still registers every tool.
- Upgrade prompts on plan limits: when the REST API signals a plan/quota ceiling (HTTP 402/429, or a plan-limit body code), tools now return a human-readable, agent-actionable result pointing the user to https://drumbeats.io/pricing instead of failing as an auth error.

### Changed

- Per-service API routing. The Drumbeats REST API is split across three services by path prefix (`/id`, `/beats`, `/alerts`) with no unified `/v1` gateway, so each tool request now names its target service and the client resolves `${apex}${servicePrefix}${path}`. This fixes tool calls that 404'd under a single base and applies to both transports. `list_projects` reads from `id` (`/v1/projects`) and `alerts` (notification channels/groups); `get_uptime_summary` is on `beats` despite its `/v1/projects/{id}/…` path.
- **⚠️ Behavior change — `DRUMBEATS_API_BASE_URL` is now the API apex** (default `https://api.drumbeats.io`), with the per-service prefix applied internally per request. Previously it was used as a single base for all routes. **If you are a stdio user who set `DRUMBEATS_API_BASE_URL` to a service-specific base (e.g. `…/beats`), change it to the apex** — otherwise requests resolve to a doubled prefix like `…/beats/beats/…`. New optional `DRUMBEATS_ID_BASE_URL` / `DRUMBEATS_BEATS_BASE_URL` / `DRUMBEATS_ALERTS_BASE_URL` overrides support self-hosting each service on an independent host.
- Strip-tolerant hosted routing: the hosted JSON-RPC endpoint, RFC 9728 metadata, and liveness probe are mounted at both `/` and `/mcp`, so the app works whether or not the reverse proxy strips the `/mcp` path prefix.
- `MCP_RESOURCE_URL`, `MCP_AUTH_SERVER` and the new `JWT_SECRET` form an all-or-nothing hosted triad, validated at boot: a half-configured hosted app fails fast rather than per request. stdio mode (none set) stays valid.

## [0.1.1]

### Added

- Claude Desktop bundle icon: the `.mcpb` and npm package now ship `icon.png`,
  referenced from `manifest.json`, so the connector shows the Drumbeats badge
  instead of a placeholder.
- Tool annotations on all 14 tools (`readOnlyHint`, `idempotentHint`,
  `openWorldHint`) so AI clients can tell read-only queries, idempotent writes,
  and external-reaching diagnostics apart.
- Server-level `instructions`, shared by both transports, telling clients to
  call `list_projects` first and summarising when each tool applies.

## [0.1.0]

### Added

- Initial repository scaffold: strict TypeScript (ESM) build config, Biome
  linting matching `core`, Node version pin, and a committed lockfile.
- Shared tool-layer skeleton (`registerTools` with an empty registry) consumed by
  both transports, plus the Drumbeats REST client and error-mapping plumbing.
- Both transport entrypoints — hosted Streamable HTTP (`server-http.ts`) and local
  stdio (`stdio.ts`) — wired to the shared tool layer.
- Hosted OAuth 2.1 resource-server stubs: protected-resource metadata, bearer
  token verification, and the scope → tool map.
- OSS standards: README, Apache-2.0 license + NOTICE, security policy, contributing
  guide, Contributor Covenant code of conduct, issue/PR templates, CI (lint,
  typecheck, test, build, and an AI-authorship guard), CodeQL, and Dependabot.
- Container build (multi-stage `Dockerfile`) and `.mcpb` bundle manifest stub.

[Unreleased]: https://github.com/drumbeats-io/mcp/compare/v0.5.7...HEAD
[0.5.7]: https://github.com/drumbeats-io/mcp/compare/v0.5.6...v0.5.7
[0.5.6]: https://github.com/drumbeats-io/mcp/compare/v0.5.5...v0.5.6
[0.5.5]: https://github.com/drumbeats-io/mcp/compare/v0.5.4...v0.5.5
[0.5.4]: https://github.com/drumbeats-io/mcp/compare/v0.5.3...v0.5.4
[0.5.3]: https://github.com/drumbeats-io/mcp/compare/v0.5.2...v0.5.3
[0.5.2]: https://github.com/drumbeats-io/mcp/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/drumbeats-io/mcp/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/drumbeats-io/mcp/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/drumbeats-io/mcp/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/drumbeats-io/mcp/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/drumbeats-io/mcp/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/drumbeats-io/mcp/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/drumbeats-io/mcp/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/drumbeats-io/mcp/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/drumbeats-io/mcp/releases/tag/v0.1.0
