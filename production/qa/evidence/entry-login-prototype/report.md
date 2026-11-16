# Entry/login prototype —2026-11-03

Completed standalone design prototype, not a production UI replacement.
Source: design/prototypes/entry-login; local preview http://localhost:3120/.
Server Backend/scripts/serve-ui-prototype.mjs binds127.0.0.1 only, serves3static
assets plus index, and denies connections/form submissions through CSP.

Observed browser checks using CUA:
- Student and Teacher landing CTA routes work; role switch updates heading,
  description and submit label. Admin footer opens its separate variant.
- Empty submit triggers required-field validation and focuses username.
- Entered fake data, toggled password visibility, submitted: preview dialog
  explicitly says no login/session is created; password field cleared.
- Account guidance dialog opens, displays Admin issuance steps and closes.
- Responsive checks320/390/768/1440: no horizontal overflow on home/login.
 390home initial observation lagged at320; recaptured at confirmed390 and stored
 corrected measured width375content/390viewport in responsive.json.
- Desktop/mobile screenshots inspected. Student login owl was refined to remove
  cropped neighboring artwork. Browser warning/error log empty after final run.
- node --check passed app.js and local preview server.

No API calls, storage, credentials, auth/scoring/schema changes. Current Unity,
CMS and backend app left unchanged. No engine build necessary for this prototype.
Original SVG owl/logo treatment and copy; no Blooket assets copied. The brand
label “tri thức” is a proposed visual treatment, not a project rename.
Design choice still awaits user feedback; no acceptance inferred from this QA.
