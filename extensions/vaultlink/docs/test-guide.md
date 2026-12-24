# VaultLink v0.9.0 — your test guide (2026-12-24)

Load the extension unpacked:
1. Open `chrome://extensions`, turn on **Developer mode** (top right)
2. Click **Load unpacked** and paste:
```
C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\vaultlink\src
```

Already machine-verified (16 unit tests + 12 e2e checks, ALL PASS): saving,
cross-site duplicate detection, library rendering, search, folders, PIN
set/lock/unlock with wrong-PIN throttling, and that the extension stays
completely inert on non-X sites. What's left needs a real X login — your part:

## 1. Save button on X (~2 min)
- Open x.com, find any video post.
- Hover the video → a small teal **●** appears top-right → click it.
- It turns into a green ✓, and the toolbar icon flashes a ✓ badge.
- Click the VaultLink toolbar icon → **My library** → the post is there
  with thumbnail and the tweet text as title.
- Click the same ● again on the same post → tooltip says "Already in library".

## 2. Reveal toggle (~2 min)
- Toolbar icon → flip **Reveal on X** → a confirmation note appears first;
  accept it.
- Scroll a feed/search with sensitive-flagged media → overlays click
  themselves open (English X interface only for now).
- Close Chrome entirely, reopen → the toggle is OFF again (session-only).

## 3. Save from any other site (~1 min)
- Open any video page elsewhere (e.g. a Vimeo video).
- Toolbar icon → **Save this video** → "Saved to your library."
- Check it's in the library with a thumbnail (uses the page's preview image).
- Also try right-click on any page → **Save this page to VaultLink**.

## 4. PIN + panic (~2 min)
- Library → **Settings** → set a PIN (marked Pro — unlocked in this build).
- Close the library tab, reopen it → lock screen, no content visible behind.
- Enter a wrong PIN 3-4 times → it starts making you wait (anti-guessing).
- Unlock, then press **Ctrl+Shift+X** while on any tab → the tab blanks
  and the library locks.

## 5. Viewing toggles (~2 min, optional)
- Library → Settings → try "Don't autoplay timeline videos", "Mute by
  default", "Loop", and the picture-in-picture **⧉** button next to the ●.

## Known limits in this build (by design, v1)
- Reveal matches X's English "Show" button only.
- Local video copies (the Pro download feature) are not in yet — that's
  v1.1 after launch.
- PIN gates the UI and throttles guessing; file-level encryption ships with
  local copies in v1.1 (the settings screen says this honestly).
- Clearing browser data deletes the library (the UI warns about this).

Tell me what feels wrong or missing — UI is the differentiator here, so
nitpicks are exactly what I want.
