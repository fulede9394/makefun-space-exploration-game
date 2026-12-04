"use strict";

/* All sound is synthesized in code with WebAudio — short beeps and chimes,
   no audio files. The mute toggle (M) silences everything. */

let audioContext = null;
let muted = false;

function ensureAudio() {
  if (!audioContext) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audioContext = new Ctor();
    } catch (err) {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playTone(freq, seconds, kind, volume) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind || "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

function soundThrust() {
  playTone(90, 0.12, "sawtooth", 0.03);
}

function soundScanTick() {
  playTone(1240, 0.06, "square", 0.04);
}

function soundDiscovery() {
  playTone(523, 0.14, "sine", 0.09);
  setTimeout(function () { playTone(784, 0.2, "sine", 0.09); }, 130);
}

function soundAlarm() {
  playTone(220, 0.18, "square", 0.06);
}

function soundVictory() {
  const notes = [523, 659, 784, 1046];
  notes.forEach(function (n, i) {
    setTimeout(function () { playTone(n, 0.3, "triangle", 0.09); }, i * 160);
  });
}

function toggleMute() {
  muted = !muted;
  return muted;
}
