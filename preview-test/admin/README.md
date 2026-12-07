# /admin

BUBL Admin: for BUBL's own people only, never shown to a venue or a guest (Sk, 2 Dec 2026: "a plain design from the
OPS styles, internal use only").

- `index.html`, `js/admin.js`: one plain page. It links OPS's own stylesheet and fonts where they are
  (`../ops/ushuaia/css/ops.css`, `../ops/ushuaia/js/fonts.js`) and the shared sign-in and phone code of the guest app
  (`../engine/`). It has no stylesheet, logo or artwork of its own.
- `config.js`: which back end it talks to. Empty in the repository; written by `scripts/publish-preview.sh` for a test
  preview. Admin has no demo mode.

What it does, and only this: the list of groups and venues; a venue's readiness card with its manual ticks; checking,
loading and downloading a venue's intake sheets; the mode switch. Every address it calls is in
`packages/core/admin_http.ts`; who may use it and the go-live lock are in `docs/runbooks/admin.md`.
