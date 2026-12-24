// VaultLink — URL canonicalization. Dedupe works on the canonical form so
// the same video saved from timeline, permalink, and share-link counts once.

var VaultCanon = {
  // Tracking params that never identify the content.
  _junkParams: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term',
    'utm_content', 'ref', 'ref_src', 'ref_url', 's', 't', 'si', 'igsh',
    'fbclid', 'gclid', 'mc_cid', 'mc_eid'],

  // Canonical form used as the dedupe key.
  canonicalize: function (rawUrl) {
    var u;
    try { u = new URL(rawUrl); } catch (e) { return String(rawUrl || '').trim(); }

    var host = u.hostname.replace(/^www\./, '').toLowerCase();

    // X / Twitter status URLs all collapse to x.com/i/status/<id>
    if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com') {
      var m = u.pathname.match(/\/status(?:es)?\/(\d+)/);
      if (m) return 'https://x.com/i/status/' + m[1];
    }

    // Everything else: strip tracking params and fragment, keep the rest.
    VaultCanon._junkParams.forEach(function (p) { u.searchParams.delete(p); });
    u.hash = '';
    var qs = u.searchParams.toString();
    return u.protocol + '//' + host + u.pathname.replace(/\/+$/, '') + (qs ? '?' + qs : '');
  },

  // Short site label for display ("x.com", "vimeo.com").
  site: function (rawUrl) {
    try {
      var host = new URL(rawUrl).hostname.replace(/^www\./, '').toLowerCase();
      return host === 'twitter.com' ? 'x.com' : host;
    } catch (e) { return ''; }
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VaultCanon;
} else {
  self.VaultCanon = VaultCanon;
}
