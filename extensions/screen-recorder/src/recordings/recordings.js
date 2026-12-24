// PeakRec — recordings library page.
// Lists everything in IndexedDB, newest first. A recording left in status
// "recording" by a crash (and not currently running) is shown with a
// "Recovered" badge — its stored chunks still play and download fine.

// ----- user-facing strings -----
var STR = {
  recovered: 'Recovered from crash',
  stillRecording: 'Recording now\u2026',
  nothingRecoverable: 'Crashed \u2014 nothing recoverable',
  deleteConfirm: 'Delete this recording? This cannot be undone.'
};
// --------------------------------

var listEl = document.getElementById('list');
var emptyEl = document.getElementById('empty');
var rowTemplate = document.getElementById('row-template');

init();

function init() {
  // Ask the background which recording (if any) is live right now, so we
  // can tell a crashed leftover apart from an active recording.
  chrome.runtime.sendMessage({ target: 'background', action: 'getState' })
    .then(function (resp) {
      var activeId = (resp && resp.ok && resp.state.recording) ? resp.state.recordingId : null;
      return render(activeId);
    })
    .catch(function () { return render(null); });
}

function render(activeId) {
  return PeakRecDB.listRecordings().then(function (all) {
    listEl.textContent = '';
    emptyEl.hidden = all.length > 0;
    all.forEach(function (rec) {
      listEl.appendChild(buildRow(rec, activeId));
    });
    highlightFromUrl();
  });
}

function buildRow(rec, activeId) {
  var row = rowTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.id = rec.id;

  row.querySelector('.rec-date').textContent = new Date(rec.startedAt).toLocaleString();

  var stats = [];
  if (rec.duration) stats.push(PeakRecFormat.formatDuration(rec.duration));
  if (rec.bytes) stats.push(PeakRecFormat.formatBytes(rec.bytes));
  stats.push(PeakRecFormat.extForMime(rec.mimeType).toUpperCase());
  row.querySelector('.rec-stats').textContent = stats.join(' \u00b7 ');

  var flag = row.querySelector('.rec-flag');
  if (rec.status === 'recording') {
    flag.hidden = false;
    if (rec.id === activeId) {
      flag.textContent = STR.stillRecording;
    } else {
      flag.textContent = STR.recovered;
      // A crash before the first chunk flushed leaves nothing to play —
      // say so instead of offering a dead Play button.
      PeakRecDB.getChunkBlobs(rec.id).then(function (blobs) {
        if (blobs.length === 0) {
          flag.textContent = STR.nothingRecoverable;
          row.querySelector('.play').disabled = true;
          row.querySelector('.download').disabled = true;
        }
      });
    }
  }

  var player = row.querySelector('.rec-player');

  row.querySelector('.play').addEventListener('click', function () {
    if (!player.hidden) { player.hidden = true; player.pause(); return; }
    PeakRecDB.assembleBlob(rec.id, rec.mimeType).then(function (blob) {
      player.src = URL.createObjectURL(blob);
      player.hidden = false;
      player.play();
    });
  });

  row.querySelector('.download').addEventListener('click', function () {
    PeakRecDB.assembleBlob(rec.id, rec.mimeType).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = PeakRecFormat.buildFilename(
        new Date(rec.startedAt),
        PeakRecFormat.extForMime(rec.mimeType)
      );
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    });
  });

  row.querySelector('.delete').addEventListener('click', function () {
    if (!window.confirm(STR.deleteConfirm)) return;
    PeakRecDB.deleteRecording(rec.id).then(function () { row.remove(); refreshEmpty(); });
  });

  return row;
}

function refreshEmpty() {
  emptyEl.hidden = listEl.children.length > 0;
}

// ?rec=<id> in the URL (set when a recording just finished): scroll to it.
function highlightFromUrl() {
  var id = new URLSearchParams(location.search).get('rec');
  if (!id) return;
  var row = listEl.querySelector('[data-id="' + CSS.escape(id) + '"]');
  if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
