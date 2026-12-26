let audioCtx = null;
export let muted = localStorage.getItem('gem_miner_muted') === '1';

function ctx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem('gem_miner_muted', muted ? '1' : '0');
  return muted;
}

export function vibe(ms = 18) {
  if (!muted && navigator.vibrate) navigator.vibrate(ms);
}

function tone(freq, dur, type = 'triangle', vol = 0.14, endFreq = null) {
  if (muted) return;
  try {
    const c = ctx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch {}
}

export const sfx = {
  rockBreak() { tone(190, 0.08, 'square', 0.1, 80); vibe(15); },
  veinBreak() { tone(520, 0.12, 'triangle', 0.14, 780); vibe(22); },
  jackpot() {
    tone(523, 0.12, 'triangle', 0.16);
    setTimeout(() => tone(659, 0.12, 'triangle', 0.16), 90);
    setTimeout(() => tone(784, 0.22, 'triangle', 0.18), 180);
    vibe([25, 30, 45]);
  },
  hitEnemy() { tone(320, 0.07, 'sawtooth', 0.1, 140); vibe(12); },
  hurt()     { tone(150, 0.18, 'sawtooth', 0.18, 60); vibe([40, 30, 40]); },
  bossSlam() { tone(95, 0.35, 'sawtooth', 0.22, 38); vibe([60, 40, 80]); },
  coin()     { tone(880, 0.08, 'sine', 0.14); setTimeout(() => tone(1175, 0.14, 'sine', 0.14), 70); vibe(15); },
  shrine()   {
    tone(440, 0.12, 'sine', 0.14);
    setTimeout(() => tone(660, 0.12, 'sine', 0.14), 100);
    setTimeout(() => tone(880, 0.25, 'sine', 0.16), 200);
    vibe([20, 20, 40]);
  }
};
