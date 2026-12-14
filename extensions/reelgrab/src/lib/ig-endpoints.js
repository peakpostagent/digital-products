// ig-endpoints.js — every instagram.com-specific constant ReelGrab depends on.
//
// ============================================================================
// WHEN INSTAGRAM BREAKS THE EXTENSION, THE FIX IS ALMOST ALWAYS IN THIS FILE.
// ============================================================================
// Instagram ships frontend/API changes several times a year (Sept 2026 and
// Oct 2026 waves broke the whole downloader category). Keeping every fragile
// selector, regex, and URL marker here means a repair is usually a one-line
// edit followed by a version bump — no logic changes elsewhere.
//
// Loaded as a plain (non-module) content script BEFORE content/content.js,
// so everything below is a global in the ISOLATED world.
//
// NOTE: content/interceptor.js runs in the MAIN world and cannot share
// globals with this file. It carries its OWN copy of the URL markers below.
// If you change IG_URL_MARKERS, change interceptor.js too.

// URL substrings that mark an instagram.com response as media-bearing JSON.
// (Documentation copy — the live copy used at runtime is in interceptor.js.)
var IG_URL_MARKERS = ['/graphql', '/api/v1/'];

// Extracts the 5–20 char shortcode from a post/reel permalink, e.g.
// "/p/DAbC123xYz_/" or "/reel/DAbC123xYz_/". Group 1 = the shortcode.
var IG_SHORTCODE_RE = /\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,20})/;

// Each feed/profile post renders inside one of these.
var IG_ARTICLE_SELECTOR = 'article';

// Where to anchor the download button inside a post, tried in order.
// First match wins; VIDEO/IMG matches anchor to their parent element.
// These obfuscated class names churn — expect to update them.
var IG_MEDIA_CONTAINER_SELECTORS = [
  'div._aagv',                 // feed post media wrapper (2026 class)
  'div._aatk',                 // post-modal media wrapper (2026 class)
  'div[role="presentation"]',  // generic media presentation wrapper
  'video',                     // anchored to parentElement
  'img[srcset]'                // anchored to parentElement
];
