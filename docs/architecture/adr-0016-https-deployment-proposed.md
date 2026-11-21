# ADR-0016 — HTTPS reverse proxy for the first Internet deployment

Status: ACCEPTED — user explicitly approved on 2026-11-22.

The user selected an Internet server with HTTPS but has no host/domain yet.
Prepare a single Linux host with Caddy on public ports 80/443, API listening
only at 127.0.0.1:3100 and PostgreSQL accessible only locally. Caddy terminates
HTTPS and proxies to the API. Serve CMS, WebGL and API on one public origin.

Enable Express `trust proxy` only for loopback when explicitly configured for
this topology. Never use `trust proxy=true` or expose the API/DB directly.
Caddy overwrites X-Forwarded-For/Proto/Host with values it derives from the
request. Unknown upstream proxies/CDNs require a separate reviewed configuration.

Keep ADR-0002 cookie HttpOnly/SameSite Strict/Secure, CSRF/Origin checks,
idle/absolute TTL and ADR-0014 revocation. This config lets Secure cookies work
behind local TLS termination; no JWT, Bearer, cross-origin cookie or CORS changes.
APP_ORIGIN must be the exact HTTPS origin with no path/trailing slash.

Use a dedicated unprivileged service account and systemd service, secrets in a
root-controlled environment file outside source/releases, pinned lockfiles and
the existing compatible Node/Prisma versions. No demo seed, embedded development
database, auto migration or Admin bootstrap on production startup.

Use explicit reviewed migration steps preceded by private logical backups. Keep
an encrypted off-host copy and rehearse restore on another database. Rotation/
retention values and hosting size will be selected when real usage is known.
History is not automatically deleted by the app. Monitor liveness/readiness,
disk, DB backup freshness and 5xx without logging passwords/session tokens.

Before actual release: real DNS/host, certificate issuance, HTTP→HTTPS redirect,
Secure cookie/CSRF/login/logout/password rotation, forwarded-header spoof tests,
all five practice modes, official progression, restart persistence and backup
restore must pass. Current Windows machine cannot prove Linux/systemd/Caddy or
public HTTPS deployment. A prepared template is not a published deployment.

Sources: [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies/),
[Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy),
[Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https).

Implementation2026-11-22: templates are in deployment/https; explicit first-Admin
bootstrap and public database-readiness endpoint are implemented. Application-side
proxy/Secure-cookie/Origin/CSRF tests pass on an isolated Windows QA database.
Linux services, Caddy validation, public TLS and off-host recovery remain unverified
until infrastructure exists. No service has been published or purchased.
