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

## Remaining sessions
2. **MP4 export** (the headline feature) — WebCodecs re-encode of the stored
   WebM into MP4 via a vendored muxer, as an "Export MP4" action in the
   library. Progress UI; keep WebM download as the instant path.
3. **Manual test pass + polish** — load unpacked, record screen/window/tab,
   kill the browser mid-recording and verify recovery, mic mix, badge state.
   Known risks to verify: `chooseDesktopMedia` callback from a suspended-then-
   woken SW; streamId consumption in the offscreen doc on Windows.
4. **Store listing** — artwork via `tools/extension-artwork`, screenshots,
   description, privacy ("no data collected" — fully local), build-zip.ps1.
   Needs a free CWS slot (Pay Decoder unpublish queued).
5. **Paid tier (post-launch point release)** — Cloudflare R2 share links,
   $2.99/mo · $19/yr · $39 lifetime. Needs one-time Cloudflare account setup.

## Conscious scope cuts for v0.1
- No webcam overlay (incumbent's stutters came from theirs; revisit later).
- No annotation/drawing tools.
- Recording resolution capped at 4K/30fps.
