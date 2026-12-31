    // ============================================================================
    // 1. 音效合成器 (Web Audio API - 無外部音檔依賴)
    // ============================================================================
    const SoundFX = (() => {
      let ctx = null;
      let enabled = true;

      function ensureCtx() {
        if (!ctx && enabled) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) ctx = new AudioCtx();
        }
        if (ctx && ctx.state === 'suspended') ctx.resume();
      }

      function playTone(freq, type, duration, vol = 0.12, slideTo = null) {
        if (!enabled) return;
        try {
          ensureCtx();
          if (!ctx) return;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          if (slideTo) {
            osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
          }
          gain.gain.setValueAtTime(vol, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        } catch (e) {}
      }

      return {
        toggle() {
          enabled = !enabled;
          return enabled;
        },
        cardFlip() { playTone(520, 'triangle', 0.08, 0.08, 780); },
        triumph() {
          playTone(440, 'sine', 0.14, 0.12);
          setTimeout(() => playTone(660, 'sine', 0.22, 0.14), 90);
        },
        miss() { playTone(160, 'sawtooth', 0.28, 0.14, 85); },
        biteAlert() {
          playTone(110, 'sawtooth', 0.45, 0.2, 55);
          setTimeout(() => playTone(95, 'square', 0.4, 0.18, 45), 180);
        },
        pauseChime() {
          playTone(587.33, 'sine', 0.15, 0.12);
          setTimeout(() => playTone(880, 'sine', 0.25, 0.12), 120);
        },
        click() { playTone(340, 'sine', 0.05, 0.06); }
      };
    })();

