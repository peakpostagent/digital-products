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

## Remaining sessions
3b. **One manual check** (cannot be automated — Edge's picker ignores
   auto-accept flags): click Start for real once, pick a screen, confirm
   recording + MP4 plays/seeks in a desktop player. ~2 minutes, do during the
   listing sitting (load `src/` unpacked).
4. **Store listing** — artwork via `tools/extension-artwork`, screenshots,
   description, privacy ("no data collected" — fully local), build-zip.ps1.
   Needs a free CWS slot (Pay Decoder unpublish queued).
5. **Paid tier (post-launch point release)** — Cloudflare R2 share links,
   $2.99/mo · $19/yr · $39 lifetime. Needs one-time Cloudflare account setup.

## Conscious scope cuts for v0.1
- No webcam overlay (incumbent's stutters came from theirs; revisit later).
- No annotation/drawing tools.
- Recording resolution capped at 4K/30fps.
