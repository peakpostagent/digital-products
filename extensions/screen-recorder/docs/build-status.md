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

## Remaining sessions
3. **Manual test pass + polish** — load unpacked, record screen/window/tab,
   kill the browser mid-recording and verify recovery, mic mix, badge state.
   Verify: MP4 file seekability/duration in players (fMP4 output), mixed
   AudioContext audio under AAC, `chooseDesktopMedia` callback from a
   suspended-then-woken SW; streamId consumption in offscreen on Windows.
4. **Store listing** — artwork via `tools/extension-artwork`, screenshots,
   description, privacy ("no data collected" — fully local), build-zip.ps1.
   Needs a free CWS slot (Pay Decoder unpublish queued).
5. **Paid tier (post-launch point release)** — Cloudflare R2 share links,
   $2.99/mo · $19/yr · $39 lifetime. Needs one-time Cloudflare account setup.

## Conscious scope cuts for v0.1
- No webcam overlay (incumbent's stutters came from theirs; revisit later).
- No annotation/drawing tools.
- Recording resolution capped at 4K/30fps.
