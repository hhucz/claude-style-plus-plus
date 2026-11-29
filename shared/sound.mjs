// Pure Web Audio API chime synthesizer — zero external media files or network fetches.

let sharedAudioCtx = null;
let lastPlayedAt = 0;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(ctx, freq, startOffset, duration, gainPeak, type = "sine") {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Play a gentle synthesized studio chime.
 * @param {"off"|"soft"|"clear"} mode
 * @param {"complete"|"attention"|"error"|"pet"} kind
 * @param {boolean} [force]
 */
export function playCue(mode, kind = "complete", force = false) {
  if (!force && (mode === "off" || !mode)) return;
  const nowMs = Date.now();
  if (!force && nowMs - lastPlayedAt < 1200) return;
  lastPlayedAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  const vol = mode === "clear" ? 0.095 : 0.045;
  const wave = mode === "clear" ? "triangle" : "sine";

  if (kind === "attention") {
    playTone(ctx, 587.33, 0, 0.16, vol, wave); // D5
    playTone(ctx, 880.0, 0.12, 0.24, vol * 1.1, wave); // A5
    return;
  }
  if (kind === "error") {
    playTone(ctx, 329.63, 0, 0.15, vol, "triangle"); // E4
    playTone(ctx, 246.94, 0.14, 0.24, vol, "triangle"); // B3
    return;
  }
  if (kind === "pet") {
    playTone(ctx, 659.25, 0, 0.09, vol * 0.7, "sine");
    playTone(ctx, 987.77, 0.06, 0.12, vol * 0.65, "sine");
    return;
  }
  // complete: warm rising major chord arpeggio
  playTone(ctx, 523.25, 0, 0.18, vol, wave); // C5
  playTone(ctx, 659.25, 0.09, 0.2, vol, wave); // E5
  playTone(ctx, 783.99, 0.18, 0.34, vol * 0.9, wave); // G5
}
