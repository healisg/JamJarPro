---
name: Supabase Node 20 WebSocket transport requirement
description: createClient() from @supabase/supabase-js can crash on boot after a routine version bump if running on Node < 22.
---

Newer `@supabase/realtime-js` (pulled in transitively by `@supabase/supabase-js`,
even via a semver-compatible `^2.x` bump) throws at client construction time on
Node 20 with: "Node.js 20 detected without native WebSocket support." Native
WebSocket is only unconditionally available from Node 22+.

**Why:** `npm audit fix` (no `--force`) can bump `@supabase/supabase-js` across
many minor versions within its existing `^2.x` range (e.g. 2.49 -> 2.109) since
nothing in package.json pins it tighter. That range jump changed the internal
`realtime-js` requirement for an explicit WebSocket implementation on
Node < 22, which is easy to miss because the error only appears at runtime
boot, not in `npm audit` or typecheck output.

**How to apply:** Whenever `@supabase/supabase-js` gets bumped (directly or via
dependency resolution), pass a `ws` transport explicitly to every
`createClient()` call:
```ts
import ws from 'ws';
createClient(url, key, { realtime: { transport: ws as any } });
```
`ws` is usually already a project dependency (e.g. pulled in by other tooling);
just wire it through. Always smoke-test the server boot after any Supabase
version change, not just `npm audit`/typecheck.
