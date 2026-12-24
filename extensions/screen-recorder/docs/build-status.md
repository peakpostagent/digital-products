# PeakRec build status

Plan: [docs/recorder-bookmarks-research-2026-12-23.md](../../../docs/recorder-bookmarks-research-2026-12-23.md)

## Session 1 — 2026-12-23 (done)
Core recording pipeline, free tier:
- `desktopCapture` picker in the service worker → streamId consumed in an
  offscreen document (offscreen docs can only use `chrome.runtime`, so all
  state flows through messages to the background).
- MediaRecorder with 1 s timeslice; every chunk written to IndexedDB as it
  arrives → crash loses ≤1 s (answers the incumbent's top complaint).
- Recordings library page: play / download / delete; crashed recordings
  surface with a "Recovered from crash" badge and still play.
- Mic mixing via AudioContext; one-time mic grant through `permission/`
  (prompts can't anchor to offscreen docs).
- Permissions kept minimal: desktopCapture, offscreen, storage. No hosts.
- 11/11 unit tests (format helpers).

## Session 2 — 2026-12-23 (done)
**MP4 — shipped as native recording, not post-export.** Chrome's MediaRecorder
muxes MP4 (H.264 + AAC) natively since mid-2024 (~126); verified true in the
user's real Chrome 158 (`isTypeSupported('video/mp4;codecs="avc1.64001f,mp4a.40.2"')`).
So PeakRec records straight to MP4 — no transcoder, no vendored demuxer, the
file is done the instant recording stops, and chunked crash-proof persistence
works identically (fragmented MP4 concatenates like WebM).
- Popup format select (MP4 default / WebM "smaller files"); the MP4 option
  self-disables on pre-126 Chrome and recording falls back to WebM silently.
- `pickMimeType(isSupported, preferredFormat)` with mp4→webm fall-through;
  `mp4Supported()` drives the UI. 16/16 tests. v0.2.0.
- Old-Chrome users simply get WebM — no minimum_chrome_version pin needed.

## Session 3 — 2026-12-23 (done) — e2e test pass, architecture rebuilt (v0.3.0)
Real end-to-end test (`tests/e2e/smoke.mjs`: real Edge + unpacked extension +
fake camera, run with plain `node`) caught two architecture-level bugs:
1. **`chooseDesktopMedia` returns null instantly from a service worker** (no UI
   to anchor the picker). Fix: rebuilt around a **dedicated recorder tab**
   (`recorder/`) that hosts picker + capture + MediaRecorder + IndexedDB writes.
   Offscreen document and permission page deleted; "offscreen" permission
   dropped (now just desktopCapture + storage). SW only tracks state/badge and
   relays Stop; `tabs.onRemoved` clears state if the recorder tab dies.
2. **Edge's MP4 muxer ignores the 1 s timeslice** (buffers multi-second
   fragments, cut only at keyframes) — a 4 s crash recovered 0 bytes. Fix:
   `requestData()` flush every 1 s + `videoKeyFrameIntervalDuration: 1000`.
   Crash at 4 s now recovers ~80 KB of playable MP4.
**15/15 e2e checks pass** (MP4 happy path, WebM preference, state tracking,
crash recovery + labeling, zero-chunk crash shows "nothing recoverable").
Mic prompt now anchors inline in the recorder tab.

## Session 4 — 2026-12-23 (done) — artwork + listing, v1.0.0 submission-ready
- Manifest → **v1.0.0**, name "PeakRec Screen Recorder — MP4, No Watermark" (43 chars).
- Brand icon (red record dot + white peak on dark tile) rendered from
  `store-listing/screenshots/icon.html`, downscaled to 48/16 (replaces PIL placeholders).
- 4 screenshots + promo-small (440x280) + marquee (1400x560), all house-style HTML
  templates rendered via `store-listing/screenshots/render.mjs` (Playwright borrow).
- `description.md`, `privacy-policy.html` (live on GitHub Pages after push),
  `cws-fields.md` (full dashboard field sheet), `build-zip.ps1`.
- Package: `peakrec-screen-recorder-v1.0.0.zip` (35.9 KB).

## Session 5 — 2026-12-24 (done) — tab-first UX (user feedback from manual test)
User: starting should not open a new page. Rebuilt start flow:
- **"Record this tab"** (new primary): popup grabs a `chrome.tabCapture.getMediaStreamId`
  (needs the popup's user gesture), background spins up an **offscreen document**
  that records invisibly — the user never leaves their page. Badge REC + popup
  timer/Stop; on stop the library opens on the file. Captured tab audio is played
  back through AudioContext so the tab doesn't go silent while recording.
- **"Record screen or window…"** (secondary): the picker flow in the recorder tab, as before.
- Recording engine extracted to `src/lib/record-core.js`, shared by both hosts —
  crash-proofing (1 s flush + keyframe interval) is identical in both modes.
- Mic in tab mode: offscreen can't prompt, so `permission/permission.html` collects
  the grant once; missing grant = record continues without mic.
- Manifest permissions now: desktopCapture, tabCapture, offscreen, storage.
- e2e: all previous paths pass through the shared core (regression net).
  Tab mode is BLOCKED in the harness by design — `tabCapture` unlocks only after
  a real toolbar click, which automation cannot perform → manual check #1.
- Listing updated: hero screenshot popup mock, description (one-click section),
  privacy policy + CWS justifications for the two new permissions. Zip 41.4 KB.

## Remaining
5. **One manual check before submitting** (cannot be automated — Edge's picker
   ignores auto-accept flags): load `src/` unpacked, click Start, pick a screen,
   confirm recording + MP4 plays/seeks in a desktop player. ~2 minutes.
6. **CWS submission sitting**: follow `store-listing/cws-fields.md`. Slot is
   free (Pay Decoder unpublished 2026-12-23).

## Conscious scope cuts for v0.1
- No webcam overlay (incumbent's stutters came from theirs; revisit later).
- No annotation/drawing tools.
- Recording resolution capped at 4K/30fps.
