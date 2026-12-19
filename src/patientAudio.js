// Patient-voice audio element manager (mobile autoplay).
//
// WHY THIS EXISTS
//   Mobile browsers only allow sound to start from a user gesture. The old code created a brand-new `new Audio()` for every
//   reply and relied on a resumed AudioContext to "unlock" audio. An AudioContext does NOT unlock HTMLAudioElement playback
//   on iOS Safari, and every new element has to be unlocked again — so the first (asynchronous, seconds after the tap)
//   patient reply was blocked and the user had to tap 🔊 once. After that tap the page was considered "audio-approved",
//   which is why later replies played automatically.
//
// HOW IT WORKS NOW
//   - ONE persistent <audio> element is used for every patient reply and replay (so only one voice can ever play, and
//     duplicate playback is impossible).
//   - prime() is called synchronously from real user gestures (station tap, Start, Send, 🔊 …). It "plays" a 0.1 s silent clip
//     on that element, which unlocks it. Later replies just swap `src` on the already-unlocked element and call play(),
//     which iOS Safari and Android Chrome allow even though the call happens asynchronously after the AI answer arrives.
//   - If a browser still refuses (play() rejects), the caller shows a one-time "tap to enable patient voice" prompt; the tap
//     calls prime() and plays the waiting clip.
//   - The reading-timer auto-start has no gesture of its own; it relies on the element having been primed by the earlier tap
//     (selecting the station / pressing Start now), which stays valid for the lifetime of the page.

function makeSilentWavUrl() {
  // 8 kHz, 8-bit, mono, 800 samples (0.1 s) of silence
  const sampleRate = 8000, samples = 800;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + samples, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, "data"); v.setUint32(40, samples, true);
  new Uint8Array(buf, 44).fill(0x80); // 8-bit PCM silence
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

export function createPatientAudio() {
  let el = null;
  let silentUrl = null;
  let primed = false;      // element has been unlocked by a gesture-initiated play()
  let speechPrimed = false; // browser speechSynthesis (fallback voice) has been touched inside a gesture

  function element() {
    if (!el) {
      el = new Audio();
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.playsInline = true;
    }
    return el;
  }

  /** Call synchronously inside a user-gesture handler (click / touchend). Safe to call repeatedly. */
  function prime() {
    try {
      // Unlock the browser-speech fallback voice too (iOS also requires a gesture for speechSynthesis).
      if (!speechPrimed && typeof window !== "undefined" && window.speechSynthesis && typeof SpeechSynthesisUtterance !== "undefined") {
        speechPrimed = true;
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (_) { /* optional */ }
    if (primed) return;
    const a = element();
    if (!a.paused && !a.ended) return;           // never cut off a patient reply that is playing
    try {
      if (!silentUrl) silentUrl = makeSilentWavUrl();
      a.src = silentUrl;
      const p = a.play();
      if (p && p.then) p.then(() => { primed = true; }).catch(() => { primed = false; });
    } catch (_) { primed = false; }
  }

  /** Play a patient clip on the shared element. Resolves when playback starts; rejects (NotAllowedError) if blocked. */
  function play(url) {
    const a = element();
    try { a.pause(); } catch (_) {}
    a.src = url;
    const p = a.play();
    if (!p || !p.then) { primed = true; return Promise.resolve(); }
    return p.then(() => { primed = true; }, (e) => { primed = false; throw e; });
  }

  function stop() { if (el) { try { el.pause(); } catch (_) {} } }

  return { element, prime, play, stop, isPrimed: () => primed };
}
