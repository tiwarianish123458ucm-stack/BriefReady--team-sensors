(function (global) {
  "use strict";

  var ALLOWED_EXTENSIONS = ["mp3", "wav", "m4a", "ogg", "webm"];
  var MAX_AUDIO_BYTES = 25 * 1024 * 1024;
  var TRANSCRIBE_TIMEOUT_MS = 32000;

  function formatTimer(seconds) {
    var safe = Math.max(0, Math.floor(seconds || 0));
    var mins = Math.floor(safe / 60);
    var secs = safe % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function getSpeechRecognitionCtor() {
    return global.SpeechRecognition || global.webkitSpeechRecognition || null;
  }

  function isServerOrigin() {
    return (
      typeof window !== "undefined" &&
      window.location &&
      window.location.protocol !== "file:" &&
      typeof fetch === "function"
    );
  }

  function validateAudioFile(file) {
    if (!file) {
      return "Please select an audio file first.";
    }
    var name = String(file.name || "").toLowerCase();
    var extMatch = name.match(/\.([a-z0-9]+)$/);
    var ext = extMatch ? extMatch[1] : "";
    var type = String(file.type || "").toLowerCase();
    var hasAllowedExt = ALLOWED_EXTENSIONS.indexOf(ext) !== -1;
    var hasAllowedMime =
      type === "audio/mpeg" ||
      type === "audio/mp3" ||
      type === "audio/wav" ||
      type === "audio/x-wav" ||
      type === "audio/wave" ||
      type === "audio/mp4" ||
      type === "audio/x-m4a" ||
      type === "audio/m4a" ||
      type === "audio/ogg" ||
      type === "audio/webm" ||
      type === "video/webm";

    if (!hasAllowedExt && !hasAllowedMime) {
      return "Unsupported audio format. Please upload .mp3, .wav, .m4a, .ogg, or .webm.";
    }
    if (file.size <= 0) {
      return "The selected audio file is empty.";
    }
    if (file.size > MAX_AUDIO_BYTES) {
      return "Audio file exceeds the 25 MB limit. Please upload a shorter clip.";
    }
    return null;
  }

  function checkGroqWhisperAvailable() {
    if (!isServerOrigin()) {
      return Promise.resolve(false);
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return Promise.resolve(false);
    }

    var controller =
      typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, 2500)
      : null;

    return fetch("/api/capabilities", {
      method: "GET",
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) return false;
        return res.json();
      })
      .then(function (data) {
        return Boolean(data && data.groqWhisper);
      })
      .catch(function () {
        return false;
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function transcribeAudioBlob(blob, filename) {
    if (!blob || blob.size <= 0) {
      return Promise.reject(new Error("Recorded audio was empty. Please try again."));
    }
    if (!isServerOrigin()) {
      var localErr = new Error(
        "Audio file transcription requires the BriefReady server with GROQ_API_KEY configured."
      );
      localErr.code = "offline";
      return Promise.reject(localErr);
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      var netErr = new Error("You appear to be offline. Connect to transcribe audio files.");
      netErr.code = "offline";
      return Promise.reject(netErr);
    }

    var controller =
      typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, TRANSCRIBE_TIMEOUT_MS)
      : null;

    var safeName = filename || "voice-note.webm";
    var contentType = blob.type || "audio/webm";

    return fetch("/api/transcribe", {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        "X-Audio-Filename": safeName
      },
      body: blob,
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (payload) {
            if (!res.ok || !payload || !payload.text) {
              var err = new Error(
                (payload && payload.error) ||
                  "Audio transcription failed (HTTP " + res.status + ")."
              );
              err.code = payload && payload.reason ? payload.reason : "api_error";
              throw err;
            }
            return {
              provider: "groq-whisper",
              badgeLabel: "Transcribed via Groq Whisper",
              text: String(payload.text).trim()
            };
          });
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") {
          var timeoutErr = new Error("Audio transcription timed out. Please try a shorter clip.");
          timeoutErr.code = "timeout";
          throw timeoutErr;
        }
        throw err;
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function pickPreferredRecorderMime() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
      return "";
    }
    var candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/mp4"
    ];
    for (var i = 0; i < candidates.length; i += 1) {
      if (MediaRecorder.isTypeSupported(candidates[i])) {
        return candidates[i];
      }
    }
    return "";
  }

  function extFromMime(mime) {
    var m = String(mime || "").toLowerCase();
    if (m.indexOf("ogg") !== -1) return "ogg";
    if (m.indexOf("mp4") !== -1 || m.indexOf("m4a") !== -1) return "m4a";
    if (m.indexOf("wav") !== -1) return "wav";
    if (m.indexOf("mpeg") !== -1 || m.indexOf("mp3") !== -1) return "mp3";
    return "webm";
  }

  function mapMicError(err) {
    var name = err && (err.name || err.error || "");
    if (
      name === "NotAllowedError" ||
      name === "PermissionDeniedError" ||
      name === "not-allowed" ||
      name === "service-not-allowed"
    ) {
      return "Microphone permission denied. Please allow mic access in your browser or use Upload Audio.";
    }
    if (
      name === "NotFoundError" ||
      name === "DevicesNotFoundError" ||
      name === "audio-capture"
    ) {
      return "No microphone found. Connect a microphone or upload an audio file instead.";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return "Microphone is busy in another app. Close other mic apps and try again.";
    }
    return (err && err.message) || "Could not access microphone.";
  }

  function createRecorderController(hooks) {
    var mode = null; // "mediarecorder" | "speech"
    var mediaRecorder = null;
    var mediaStream = null;
    var recordedChunks = [];
    var recognition = null;
    var speechFinal = "";
    var speechInterim = "";
    var speechError = null;
    var timerId = null;
    var startMs = 0;
    var active = false;
    var stopRequested = false;
    var resolveStop = null;
    var rejectStop = null;

    function clearTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function stopTracks() {
      if (mediaStream) {
        mediaStream.getTracks().forEach(function (t) {
          try {
            t.stop();
          } catch (_e) {}
        });
        mediaStream = null;
      }
    }

    function startTimer() {
      startMs = Date.now();
      if (hooks && typeof hooks.onTick === "function") {
        hooks.onTick(0);
      }
      timerId = setInterval(function () {
        var elapsed = Math.floor((Date.now() - startMs) / 1000);
        if (hooks && typeof hooks.onTick === "function") {
          hooks.onTick(elapsed);
        }
      }, 250);
    }

    function startMediaRecorderSession() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function" ||
        typeof MediaRecorder === "undefined"
      ) {
        return Promise.reject(new Error("Live audio recording is not supported in this browser."));
      }

      return navigator.mediaDevices.getUserMedia({ audio: true }).then(
        function (stream) {
          mediaStream = stream;
          recordedChunks = [];
          var mime = pickPreferredRecorderMime();
          mediaRecorder = mime
            ? new MediaRecorder(stream, { mimeType: mime })
            : new MediaRecorder(stream);

          mediaRecorder.ondataavailable = function (ev) {
            if (ev.data && ev.data.size > 0) {
              recordedChunks.push(ev.data);
            }
          };

          mediaRecorder.onstop = function () {
            clearTimer();
            var usedMime =
              (mediaRecorder && mediaRecorder.mimeType) || mime || "audio/webm";
            stopTracks();
            active = false;
            var blob = new Blob(recordedChunks, { type: usedMime });
            var filename = "voice-note." + extFromMime(usedMime);
            mediaRecorder = null;

            transcribeAudioBlob(blob, filename).then(
              function (res) {
                if (resolveStop) resolveStop(res);
              },
              function (err) {
                if (rejectStop) rejectStop(err);
              }
            );
          };

          mode = "mediarecorder";
          active = true;
          stopRequested = false;
          mediaRecorder.start(250);
          startTimer();
          return { mode: "mediarecorder" };
        },
        function (err) {
          throw new Error(mapMicError(err));
        }
      );
    }

    function startSpeechFallbackSession() {
      var SpeechCtor = getSpeechRecognitionCtor();
      if (!SpeechCtor) {
        return Promise.reject(
          new Error(
            "GROQ_API_KEY is not configured and this browser does not support SpeechRecognition fallback. Please upload an audio file or paste text."
          )
        );
      }

      return new Promise(function (resolve, reject) {
        try {
          recognition = new SpeechCtor();
        } catch (err) {
          reject(new Error(mapMicError(err)));
          return;
        }

        speechFinal = "";
        speechInterim = "";
        speechError = null;
        stopRequested = false;

        recognition.continuous = true;
        recognition.interimResults = true;
        // Leave lang empty/default to follow user's OS/browser locale

        var started = false;

        recognition.onstart = function () {
          if (!started) {
            started = true;
            mode = "speech";
            active = true;
            startTimer();
            resolve({ mode: "speech" });
          }
        };

        recognition.onresult = function (event) {
          var fin = "";
          var intr = "";
          for (var i = 0; i < event.results.length; i += 1) {
            var res = event.results[i];
            var txt = res[0] ? res[0].transcript : "";
            if (res.isFinal) {
              fin += txt + " ";
            } else {
              intr += txt;
            }
          }
          speechFinal = fin.trim();
          speechInterim = intr.trim();
        };

        recognition.onerror = function (event) {
          var code = event && event.error;
          if (code === "aborted" && stopRequested) return;
          var msg = mapMicError({ error: code });
          if (code === "no-speech") {
            msg = "No speech detected — please speak clearly and try again.";
          } else if (code === "network") {
            msg = "Browser speech service is unavailable offline. Configure GROQ_API_KEY or paste text.";
          }
          speechError = new Error(msg);
          if (!started) {
            clearTimer();
            active = false;
            recognition = null;
            reject(speechError);
          }
        };

        recognition.onend = function () {
          if (active && !stopRequested && !speechError) {
            // Browser ended recognition prematurely while user is still recording; restart seamlessly
            try {
              recognition.start();
              return;
            } catch (_e) {}
          }
          clearTimer();
          active = false;
          var combined = [speechFinal, speechInterim].join(" ").replace(/\s+/g, " ").trim();
          recognition = null;
          if (resolveStop || rejectStop) {
            if (combined) {
              resolveStop({
                provider: "browser-speech",
                badgeLabel: "Transcribed via Browser Speech",
                text: combined
              });
            } else if (speechError) {
              rejectStop(speechError);
            } else {
              rejectStop(new Error("No speech detected — please try speaking again."));
            }
            resolveStop = null;
            rejectStop = null;
          } else if (speechError && hooks && typeof hooks.onUnexpectedError === "function") {
            hooks.onUnexpectedError(speechError);
          }
        };

        try {
          recognition.start();
        } catch (startErr) {
          reject(new Error(mapMicError(startErr)));
        }
      });
    }

    function start() {
      if (active) return Promise.resolve({ mode: mode });
      return checkGroqWhisperAvailable().then(function (hasGroq) {
        if (hasGroq && typeof MediaRecorder !== "undefined") {
          return startMediaRecorderSession();
        }
        return startSpeechFallbackSession();
      });
    }

    function stop() {
      if (!active) {
        return Promise.reject(new Error("No active recording."));
      }
      stopRequested = true;
      clearTimer();

      return new Promise(function (resolve, reject) {
        resolveStop = resolve;
        rejectStop = reject;

        if (mode === "mediarecorder" && mediaRecorder) {
          try {
            if (mediaRecorder.state !== "inactive") {
              mediaRecorder.stop();
            } else {
              stopTracks();
              active = false;
              reject(new Error("Recording stopped before capturing audio."));
            }
          } catch (err) {
            stopTracks();
            active = false;
            reject(err);
          }
        } else if (mode === "speech" && recognition) {
          try {
            recognition.stop();
          } catch (err) {
            active = false;
            reject(err);
          }
        } else {
          active = false;
          reject(new Error("Recorder state lost."));
        }
      });
    }

    function cancel() {
      stopRequested = true;
      clearTimer();
      resolveStop = null;
      rejectStop = null;
      if (mediaRecorder) {
        try {
          mediaRecorder.onstop = null;
          if (mediaRecorder.state !== "inactive") mediaRecorder.stop();
        } catch (_e) {}
        mediaRecorder = null;
      }
      stopTracks();
      if (recognition) {
        try {
          recognition.onend = null;
          recognition.abort();
        } catch (_e) {}
        recognition = null;
      }
      active = false;
      mode = null;
    }

    function isRecording() {
      return active;
    }

    return {
      start: start,
      stop: stop,
      cancel: cancel,
      isRecording: isRecording
    };
  }

  global.BriefVoice = {
    ALLOWED_EXTENSIONS: ALLOWED_EXTENSIONS,
    formatTimer: formatTimer,
    validateAudioFile: validateAudioFile,
    checkGroqWhisperAvailable: checkGroqWhisperAvailable,
    transcribeAudioBlob: transcribeAudioBlob,
    createRecorderController: createRecorderController
  };
})(window);
