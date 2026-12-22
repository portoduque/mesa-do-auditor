/* ==========================================================================
   Procedural Web Audio Engine — Tactile Desk Feedback
   Follows ga-audio: unlock on gesture, smooth envelopes, no clicks, mute-safe.
   ========================================================================== */
(function (global) {
  let ctx = null;
  let enabled = true;
  let lastPlayTime = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(freqStart, freqEnd, duration, type, peakGain, delay) {
    const audio = ensureContext();
    if (!audio) return;
    const t0 = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain || 0.08, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function throttle(ms) {
    const now = performance.now();
    if (now - lastPlayTime < ms) return false;
    lastPlayTime = now;
    return true;
  }

  function playHighlight() {
    if (!throttle(45)) return;
    playTone(540, 680, 0.075, "sine", 0.045, 0);
  }

  function playPaper() {
    if (!throttle(60)) return;
    playTone(320, 210, 0.06, "triangle", 0.035, 0);
  }

  function playStamp() {
    // Low tactile thud for rubber stamp impact
    playTone(170, 58, 0.11, "triangle", 0.14, 0);
  }

  function playCorrect() {
    playStamp();
    playTone(523.25, 523.25, 0.12, "triangle", 0.075, 0.07);
    playTone(659.25, 659.25, 0.18, "triangle", 0.075, 0.15);
  }

  function playIncorrect() {
    playStamp();
    playTone(260, 215, 0.16, "sawtooth", 0.045, 0.08);
  }

  function playPromote() {
    playTone(440, 440, 0.12, "triangle", 0.08, 0);
    playTone(554.37, 554.37, 0.12, "triangle", 0.08, 0.1);
    playTone(659.25, 659.25, 0.24, "triangle", 0.09, 0.2);
  }

  global.MesaAuditorAudio = {
    setEnabled,
    isEnabled,
    playHighlight,
    playPaper,
    playStamp,
    playCorrect,
    playIncorrect,
    playPromote,
  };
})(window);
