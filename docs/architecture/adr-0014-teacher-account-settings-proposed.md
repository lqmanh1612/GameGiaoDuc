# ADR-0014 — Teacher self-service account settings

Status: ACCEPTED — user approved ADR-0014 explicitly on 2026-11-18.

## Context

Teacher CMS redesign requests Profile, display-name editing and password change.
ADR-0002 and AGENTS.md require approval before changing authentication or
persisted contracts. Current API exposes id/displayName/role but has no self-service
profile or password endpoint. This ADR adds account maintenance; it does not
replace cookie sessions or change authorization policies.

## Proposed decision

- Authenticated teacher may GET own username/displayName/role and update own
  displayName (trimmed, nonempty, max 160). Username and role remain immutable.
- Password change requires current password, new password and confirmation;
  existing minimum 12 characters / max 72 UTF-8 bytes and bcrypt stay in force.
- Use existing same-origin POST, CSRF and cookie session. Rate-limit password
  attempts; never expose/store plaintext password or return password hashes.
- Atomically compare the stored hash before replacing it to reject concurrent
  changes. Revoke all sessions of that account after successful password change,
  including current session; require login with new password.
- No email, school, subscription, password-reset-by-email or role switching is
  introduced. No User schema change is needed.

## Impact and validation before activation

Add own-account API endpoints and tests for CSRF, wrong current password,
validation, role restrictions, concurrent changes, revocation, old-password
failure and new-password success. Never affect another account or saved results.
Settings UI may be presented before approval but write actions stay unavailable.

## Separate limitation

ADR-0012 deliberately keeps free practice temporary and outside official reports.
History can display existing official outcomes by authored set now. Recording
practice attempts/progress permanently requires a separate approved data design;
this ADR does not approve it and the redesign must not invent those statistics.
