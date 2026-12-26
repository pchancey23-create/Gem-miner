let audioCtx = null;
let musicMaster = null;
let musicStarted = false;
let musicTimer = null;
export let muted = localStorage.getItem('gem_miner_muted') === '1';

function ctx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Pensive D-minor / Dorian ambient mine soundtrack
const SCALE = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 349.23, 440.0];
const PROG = [
  [0, 2, 4, 6], // Dm7
  [3, 5, 7, 4], // C6/9
  [1, 3, 4, 6], // Fmaj7
  [2, 4, 5, 7]  // Am7
];
let chordIdx = 0, noteStep = 0;

function startMineMusic() {
  if (musicStarted) return;
  try {
    const c = ctx();
    musicStarted = true;

    musicMaster = c.createGain();
    musicMaster.gain.value = muted ? 0 : 0.75;
    musicMaster.connect(c.destination);

    // Warm subterranean low-pass filter
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.connect(musicMaster);

    // Soft cavernous drone pad (D2 + A2)
    [73.42, 110.0].forEach((freq, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      g.gain.value = i === 0 ? 0.055 : 0.022;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });

    // Slow, pensive cavern notes
    const playNote = () => {
      if (muted || document.hidden) return;
      const now = c.currentTime;
      const chord = PROG[chordIdx];
      const freq = SCALE[chord[noteStep % chord.length]];
      noteStep++;
      if (noteStep % 4 === 0) chordIdx = (chordIdx + 1) % PROG.length;

      const osc = c.createOscillator();
      const noteFilter = c.createBiquadFilter();
      const g = c.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      noteFilter.type = 'lowpass';
      noteFilter.frequency.value = 950;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);

      osc.connect(noteFilter);
      noteFilter.connect(g);
      g.connect(musicMaster);
      osc.start(now);
      osc.stop(now + 2.5);
    };

    playNote();
    musicTimer = setInterval(playNote, 1850);
  } catch {}
}

// Start music on first tap (required by Android Chrome)
['touchstart', 'pointerdown', 'click'].forEach((ev) => {
  window.addEventListener(ev, startMineMusic, { once: true, passive: true });
});

export function toggleMute() {
  muted = !muted;
  localStorage.setItem('gem_miner_muted', muted ? '1' : '0');
  if (musicMaster && audioCtx) {
    musicMaster.gain.setTargetAtTime(muted ? 0 : 0.75, audioCtx.currentTime, 0.08);
  }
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
