// PeakRec — shared recording engine.
// Used by BOTH recording hosts: the recorder tab (screen/window picker mode)
// and the offscreen document (current-tab mode). One implementation so the
// crash-proofing behavior can never drift between modes.
//
// Every chunk is written to IndexedDB the moment it arrives — a crash loses
// at most about one second, and the library page recovers the rest.
//
// PeakRecCore.start(stream, { format, onError }) -> Promise<session>
//   session.recordingId / session.startedAt
//   session.stop()      -> stops; resolves session.done
//   session.done        -> Promise<recordingId> (after chunks are flushed)
// Requires lib/format.js and lib/db.js to be loaded first.

(function () {
  'use strict';

  function start(stream, opts) {
    var recordingId = 'rec-' + Date.now();
    var startedAt = Date.now();
    var chunkSeq = 0;
    var bytesWritten = 0;
    var pendingWrites = [];
    var flushHandle = null;
    var recorder = null;

    var mimeType = PeakRecFormat.pickMimeType(
      MediaRecorder.isTypeSupported.bind(MediaRecorder),
      opts.format
    );

    var doneResolve;
    var done = new Promise(function (resolve) { doneResolve = resolve; });

    function finalize() {
      if (flushHandle) { clearInterval(flushHandle); flushHandle = null; }
      var duration = Date.now() - startedAt;
      Promise.all(pendingWrites).then(function () {
        return PeakRecDB.updateRecording(recordingId, {
          status: 'done',
          duration: duration,
          bytes: bytesWritten,
          chunkCount: chunkSeq
        });
      }).then(function () {
        doneResolve(recordingId);
      });
    }

    function stop() {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      return done;
    }

    return PeakRecDB.createRecording({
      id: recordingId,
      startedAt: startedAt,
      mimeType: mimeType
    }).then(function () {
      recorder = new MediaRecorder(stream, {
        mimeType: mimeType,
        videoBitsPerSecond: 8000000,
        // MP4 fragments can only cut at keyframes; ask for one every second so
        // crash recovery stays ~1 s even in MP4 (ignored where unsupported).
        videoKeyFrameIntervalDuration: 1000
      });
      recorder.ondataavailable = function (event) {
        if (!event.data || event.data.size === 0) return;
        bytesWritten += event.data.size;
        var seq = chunkSeq++;
        pendingWrites.push(PeakRecDB.appendChunk(recordingId, seq, event.data).catch(function () {}));
      };
      recorder.onstop = finalize;
      recorder.onerror = function (e) {
        if (opts.onError) opts.onError(e.error || e);
      };

      // Chrome's own "Stop sharing" bar ends the video track.
      var videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) videoTrack.addEventListener('ended', stop);

      recorder.start(1000); // 1 chunk/second -> crash-proof persistence
      // Edge's MP4 muxer ignores the timeslice and buffers several seconds per
      // fragment; requestData() forces a flush so a crash still loses ≤ ~1 s.
      flushHandle = setInterval(function () {
        if (recorder.state === 'recording') recorder.requestData();
      }, 1000);

      return {
        recordingId: recordingId,
        startedAt: startedAt,
        stop: stop,
        done: done
      };
    });
  }

  var api = { start: start };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else self.PeakRecCore = api;
})();
