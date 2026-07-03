---
name: Vite major version bump peer conflicts
description: Blindly accepting npm audit fix --force's suggested vite major bump can break peer deps of @tailwindcss/vite and @vitejs/plugin-react.
---

`npm audit fix --force` may suggest jumping Vite across major versions (e.g.
5.x -> 8.x) to clear an esbuild advisory. This can produce `ERESOLVE` peer
conflicts because `@tailwindcss/vite` and `@vitejs/plugin-react` often lag
behind and only support `vite ^5 || ^6` (or similar) for a while.

**Why:** The audit tool only optimizes for "clears the vulnerable range,"
not plugin peer compatibility. A too-aggressive major bump can leave `vite`
in an "invalid" (peer-conflicted) state in `npm ls`, and can silently work
in dev but fail differently depending on toolchain.

**How to apply:** After `audit fix --force` proposes a vite major bump, check
`npm ls vite` for `invalid:` peer warnings. If present, find the latest minor
version within the currently-supported major (e.g. `npm view vite versions`
filtered to the old major) that is *above* the vulnerable range, pin that in
package.json instead, and reinstall. Confirm `npm run build` succeeds and the
dev server still boots before considering the fix done.
