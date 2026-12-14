// interceptor.js — ReelGrab MAIN-world network tap for instagram.com.
//
// Runs in the page's own JavaScript world at document_start. Wraps
// window.fetch and XMLHttpRequest so that when Instagram's web app loads
// media metadata (GraphQL / api/v1 JSON), we read a CLONE of the response,
// pull out direct media URLs, and relay them to the ISOLATED-world content
// script via window.postMessage.
//
// PRIME DIRECTIVE: never change the page's behavior. Every parse is wrapped
// in try/catch, we only ever read clones, and the original return values and
// promise chains pass through untouched. If anything in here throws, the
// worst case is that ReelGrab sees no media — Instagram keeps working.

(function () {
  'use strict';

  // --- Fragile constants (local copy) ---------------------------------------
  // The MAIN world cannot load lib/ig-endpoints.js, so the two URL markers
  // live here as a local copy. Keep in sync with IG_URL_MARKERS in
  // src/lib/ig-endpoints.js (the documented master copy).
  var RG_URL_MARKERS = ['/graphql', '/api/v1/'];

  // Identifies our postMessages to the content script.
  var RG_MSG_SOURCE = 'reelgrab';

  // Media pks we have already announced (avoid re-posting duplicates).
  var seenPks = new Set();
  var SEEN_CAP = 2000; // reset the set when it grows past this

  /** True when a request URL looks like a media-bearing Instagram endpoint. */
  function urlMatches(url) {
    if (typeof url !== 'string') return false;
    for (var i = 0; i < RG_URL_MARKERS.length; i++) {
      if (url.indexOf(RG_URL_MARKERS[i]) !== -1) return true;
    }
    return false;
  }

  /** Highest-resolution image URL from image_versions2.candidates, or null. */
  function bestImageUrl(node) {
    try {
      var cands = node && node.image_versions2 && node.image_versions2.candidates;
      if (!Array.isArray(cands) || cands.length === 0) return null;
      var best = cands[0];
      for (var i = 1; i < cands.length; i++) {
        if ((cands[i].width || 0) > (best.width || 0)) best = cands[i];
      }
      return best && best.url ? String(best.url) : null;
    } catch (e) { return null; }
  }

  /** Highest-resolution video URL (video_versions[0] = best), or null. */
  function bestVideoUrl(node) {
    try {
      var vids = node && node.video_versions;
      if (!Array.isArray(vids) || vids.length === 0) return null;
      return vids[0] && vids[0].url ? String(vids[0].url) : null;
    } catch (e) { return null; }
  }

  /** True when a node directly carries downloadable media. */
  function hasMedia(node) {
    return Boolean(
      (Array.isArray(node.video_versions) && node.video_versions.length) ||
      (node.image_versions2 && Array.isArray(node.image_versions2.candidates) &&
        node.image_versions2.candidates.length)
    );
  }

  /**
   * Build one relay item from a media node.
   * @param {object} node — Instagram media JSON node
   * @param {object|null} parent — carousel parent to inherit code/username from
   */
  function buildItem(node, parent) {
    try {
      var videoUrl = bestVideoUrl(node);
      var imageUrl = bestImageUrl(node);
      var user = node.user || (parent && parent.user) || null;
      return {
        code: node.code || (parent && parent.code) || null,
        pk: String(node.pk || node.id || ''),
        username: user && user.username ? String(user.username) : null,
        isVideo: Boolean(videoUrl),
        videoUrl: videoUrl,
        imageUrl: imageUrl
      };
    } catch (e) { return null; }
  }

  /**
   * Recursively walk a parsed JSON payload collecting media items.
   * Carousel parents become ONE item with carouselChildren; we do not
   * descend into carousel_media separately.
   */
  function collectMedia(obj, out, depth) {
    if (!obj || typeof obj !== 'object' || depth > 24) return;
    try {
      if (Array.isArray(obj)) {
        for (var i = 0; i < obj.length; i++) collectMedia(obj[i], out, depth + 1);
        return;
      }

      if (Array.isArray(obj.carousel_media) && obj.carousel_media.length) {
        // Carousel post: one item carrying every child as the same shape.
        var parentItem = buildItem(obj, null);
        if (parentItem) {
          var children = [];
          for (var c = 0; c < obj.carousel_media.length; c++) {
            var childNode = obj.carousel_media[c];
            if (childNode && typeof childNode === 'object' && hasMedia(childNode)) {
              var child = buildItem(childNode, obj);
              if (child && (child.videoUrl || child.imageUrl)) children.push(child);
            }
          }
          if (children.length) {
            parentItem.carouselChildren = children;
            // Parent nodes rarely carry media themselves — borrow slide 1 so
            // the single-click download saves the first slide.
            if (!parentItem.videoUrl && !parentItem.imageUrl) {
              parentItem.isVideo = children[0].isVideo;
              parentItem.videoUrl = children[0].videoUrl;
              parentItem.imageUrl = children[0].imageUrl;
            }
            out.push(parentItem);
          }
        }
        // Do NOT recurse into carousel_media (children already captured),
        // but other keys on this node may still hold nested posts.
        for (var k1 in obj) {
          if (k1 !== 'carousel_media' && obj[k1] && typeof obj[k1] === 'object') {
            collectMedia(obj[k1], out, depth + 1);
          }
        }
        return;
      }

      if (hasMedia(obj)) {
        var item = buildItem(obj, null);
        if (item && (item.videoUrl || item.imageUrl)) out.push(item);
        // Media nodes can still nest more media (e.g. clips wrappers) — keep walking.
      }

      for (var k2 in obj) {
        if (obj[k2] && typeof obj[k2] === 'object') collectMedia(obj[k2], out, depth + 1);
      }
    } catch (e) { /* never let a weird payload escape */ }
  }

  /** Parse response text, collect media, dedupe by pk, relay to content.js. */
  function handleResponseText(text) {
    try {
      if (!text || typeof text !== 'string') return;
      // Instagram sometimes prefixes JSON with "for (;;);"-style guards.
      var start = text.indexOf('{');
      var startArr = text.indexOf('[');
      if (start === -1 || (startArr !== -1 && startArr < start)) start = startArr;
      if (start === -1) return;
      var data = JSON.parse(text.slice(start));

      var found = [];
      collectMedia(data, found, 0);
      if (!found.length) return;

      if (seenPks.size > SEEN_CAP) seenPks = new Set();
      var fresh = [];
      for (var i = 0; i < found.length; i++) {
        var it = found[i];
        if (!it.pk || seenPks.has(it.pk)) continue;
        seenPks.add(it.pk);
        fresh.push(it);
      }
      if (!fresh.length) return;

      window.postMessage({ source: RG_MSG_SOURCE, type: 'media', items: fresh }, '*');
    } catch (e) { /* malformed payload — ignore silently */ }
  }

  // --- fetch wrapper ---------------------------------------------------------
  try {
    var origFetch = window.fetch;
    if (typeof origFetch === 'function') {
      window.fetch = function () {
        var result = origFetch.apply(this, arguments);
        try {
          var input = arguments[0];
          var url = typeof input === 'string' ? input
            : (input && typeof input.url === 'string' ? input.url : '');
          if (urlMatches(url) && result && typeof result.then === 'function') {
            // Side branch only — the page gets the untouched original promise.
            result.then(function (res) {
              try {
                if (res && typeof res.clone === 'function') {
                  res.clone().text().then(handleResponseText).catch(function () {});
                }
              } catch (e) { /* ignore */ }
            }).catch(function () {});
          }
        } catch (e) { /* ignore */ }
        return result;
      };
    }
  } catch (e) { /* if wrapping fails, the page is untouched */ }

  // --- XMLHttpRequest wrapper ------------------------------------------------
  try {
    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url) {
      try { this.__rgUrl = typeof url === 'string' ? url : String(url); } catch (e) {}
      return origOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function () {
      try {
        if (urlMatches(this.__rgUrl)) {
          this.addEventListener('load', function () {
            try {
              var text = null;
              if (this.responseType === '' || this.responseType === 'text') {
                text = this.responseText;
              } else if (this.responseType === 'json' && this.response) {
                text = JSON.stringify(this.response);
              }
              if (text) handleResponseText(text);
            } catch (e) { /* ignore */ }
          });
        }
      } catch (e) { /* ignore */ }
      return origSend.apply(this, arguments);
    };
  } catch (e) { /* if wrapping fails, the page is untouched */ }
})();
