---
name: Admin/email security patterns
description: Lessons from hardening admin boundary and auth email handling in JamJar Pro
---

## Admin role must be a manually-granted flag, not derived from any user input at all

If admin access is granted by comparing the logged-in user's `email` field to
a configured `ADMIN_EMAIL` secret (on every request, OR once at account
creation), self-registration or a profile email change is still a
privilege-escalation vector. Moving the ADMIN_EMAIL comparison from
request-time to creation-time is NOT a fix — a code reviewer correctly
rejected that as "still self-service escalation, just moved earlier."

**Why:** any code path that derives a privilege from data the requester
supplied (email at signup, email at profile edit, OAuth profile email) can be
triggered by the requester. The only safe trust boundary is a privilege flag
that application code never writes in response to a request at all.

**How to apply:** store admin/privileged status as a DB column that defaults
to false and is only ever flipped by a human running a direct DB update (or
an internal admin-only tool with its own separate auth) — never inside
`createUser`, registration, OAuth callback, or profile-update handlers, even
if gated by comparing against a secret.

## Email uniqueness/lookup must be case-insensitive end-to-end

A `text` column with a plain unique constraint is case-sensitive in
Postgres. If any part of the app (admin checks, dedup logic) lowercases
emails before comparing, while lookups/uniqueness checks do not, users can
register case-variant duplicates of existing or privileged addresses.

**Why:** mismatched casing rules between the write path (registration) and
the check path (admin gate) is a classic TOCTOU-style bypass — case-variant
account is functionally the same email to the admin check.

**How to apply:** normalize with `lower()` in every email lookup query
(`WHERE lower(email) = lower($1)`), and re-check case-insensitively before
allowing an email change on profile-update endpoints too.

## drizzle-kit push can hang on unrelated interactive prompts

`drizzle-kit push` may block waiting for a y/n answer about an unrelated
pre-existing table (e.g. truncate-to-add-unique-constraint prompts) even
when your actual schema change is a trivial additive column.

**Why:** the CLI evaluates the full schema diff, not just your change, and
prompts for anything ambiguous it finds along the way.

**How to apply:** for small, purely additive changes (new nullable/defaulted
column), it's faster and safer to run `ALTER TABLE ... ADD COLUMN IF NOT
EXISTS ...` directly via `psql "$DATABASE_URL"` instead of fighting the
interactive push prompt.
