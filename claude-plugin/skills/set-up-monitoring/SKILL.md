---
name: set-up-monitoring
description: Find the scheduled jobs, queue workers and scheduled AI agent runs in this repository, create a Drumbeats monitor for each one the user approves, add start/success/failure pings to the code, and send a test run. Use when the user asks to set up monitoring, cron monitoring, heartbeat monitoring or alerts for jobs, or asks to monitor an agent's scheduled runs.
argument-hint: "[path or job name to limit the search]"
---

# Set up Drumbeats monitoring

You set up monitoring for work that runs without a person watching it. Each monitor expects pings on a schedule. When a ping is late, missing or reports a failure, Drumbeats opens an incident and alerts the people on the monitor.

Use the `drumbeats` MCP tools. If they are not connected, tell the user to run `/mcp` and sign in to `drumbeats`, then stop.

## 1. Find the scheduled work

If `$ARGUMENTS` names a path or a job, search only there. Otherwise search the repository for:

| Where it is defined | What to look for |
| --- | --- |
| System cron | `crontab`, `*.cron`, files under `cron.d/` |
| systemd | `*.timer` units |
| GitHub Actions | `on: schedule:` with `cron:` |
| Kubernetes | `kind: CronJob` |
| Vercel, Netlify, Cloudflare | `crons` in `vercel.json`, scheduled functions, `triggers.crons` in `wrangler.toml` |
| Node | `node-cron`, `cron` package, BullMQ `repeat` / `upsertJobScheduler`, Agenda |
| Python | Celery beat schedules, APScheduler, Airflow DAG `schedule` |
| Ruby, PHP, Go | sidekiq-cron, whenever, Laravel `schedule()`, robfig/cron |
| AI agents | Claude Code scheduled tasks or hooks in `.claude/`, OpenClaw automations, n8n workflow exports with a Schedule Trigger, prompts or scripts that an agent runs on a timer |

Also note long-running workers (queue consumers, relays). They get a heartbeat monitor, not a cron monitor.

Read each definition. Write down its name, schedule, timezone, the command or function it runs, and the file and line.

## 2. Propose monitors and wait for approval

Show the user one table and ask which rows to create. Do not create anything before they answer.

| Job | File | Schedule and timezone | Monitor type | Grace | Max duration |
| --- | --- | --- | --- | --- | --- |

Choose the type like this:

- A job on a cron expression: `JOB_CRON` with the same expression and timezone.
- A worker or loop that should report every N minutes: `JOB_HEARTBEAT` with that interval.
- A job triggered by events or run once: `JOB_BASIC` with `max_duration_seconds`.

Set the grace period longer than the job's usual run time. For AI agent runs, which vary in length, start generous and say that the user can tighten it after a week of history.

## 3. Create the monitors

1. Call `list_projects` with channels and groups included. Ask which project to use if there is more than one.
2. Ask which notification group or channel should get the alerts. A monitor with none opens incidents that reach nobody.
3. Call `create_monitor` for each approved row, with the notification ids.

## 4. Add the pings

Wrap each job so it sends `start` before the work and `success` or `failure` after it, with one `run_id` for all three. Follow the language guide at https://drumbeats.io/docs/integrations for the job's language. In every language:

- Read the monitor id from an environment variable, for example `DRUMBEATS_NIGHTLY_BACKUP_ID`. Add the variable to `.env.example` and to the deploy config the repo already uses. Do not hardcode ids.
- Give each ping a timeout of about 3 seconds and never let a ping error fail the job.
- Send `failure` from the error path, with the error message, not only `success` from the happy path.
- Ping URL: `https://api.drumbeats.io/v1/ping/<monitor-id>/<event>`, where event is `start`, `success`, `failure` or `log`.

For a scheduled AI agent, add the pings at two levels when you can:

- The harness (hook, wrapper script, first and last workflow node) sends `start`.
- The agent sends `success` only after checking that the result exists, and `failure` with the reason otherwise. Add this block to the agent's prompt or instructions:

```text
At the start of each run, call ping_start for monitor <monitor id> and keep the run_id.
When the work is done, check that the result exists, then call ping_success with the run_id
and a short message saying what you checked.
If the result does not exist, call ping_failure with the run_id and the reason.
```

Replace "the result" with what that agent produces: a file, rows in a table, a message in a channel.

## 5. Test

For each new monitor, call `ping_start` and then `ping_success` with the returned `run_id` and the message "setup test". Then call `get_monitor_history` and check the run is recorded. If the user agrees, also run the wrapped job once for real.

## 6. Report

End with a table: job, monitor name, monitor type, schedule, notification target, files changed, test result. List the environment variables the user must set in production and anything you could not wire, with the reason.

## Rules

- Never delete or pause existing monitors. If a job already has a monitor, say so and reuse it.
- Do not change a job's schedule or logic. Only add pings around it.
- Keep each change small enough to review: one commit per job is fine.
