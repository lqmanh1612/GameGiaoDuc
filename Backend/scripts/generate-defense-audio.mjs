// Original deterministic synthesized music/SFX. No external recordings.
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve(import.meta.dirname, '../../Assets/_Game/Audio/Defense');
fs.mkdirSync(dir, { recursive: true });
const rate = 22050;
let seed = 1729;
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};
function write(name, samples) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++)
    pcm.writeInt16LE(Math.round(Math.max(-0.85, Math.min(0.85, samples[i])) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(dir, name + '.wav'), Buffer.concat([h, pcm]));
}
function tone(buffer, start, duration, hz, gain, kind = 0) {
  for (let j = 0; j < duration * rate; j++) {
    const i = Math.round(start * rate) + j;
    if (i >= buffer.length) break;
    const t = j / rate,
      env =
        Math.min(1, t / 0.018) * Math.min(1, (duration - t) / 0.06) * Math.exp(-t * (kind ? 2 : 5));
    buffer[i] +=
      gain * env * (Math.sin(2 * Math.PI * hz * t) + 0.15 * Math.sin(4 * Math.PI * hz * t));
  }
}
const music = {
  selection: [261.63, [0, 4, 7, 9, 7, 4, 2, 7]],
  meadow: [293.66, [0, 4, 7, 11, 9, 7, 4, 2]],
  desert: [220, [0, 3, 7, 8, 7, 3, 1, 3]],
  crystal: [329.63, [0, 7, 12, 11, 7, 4, 9, 7]],
};
for (const [name, [base, melody]] of Object.entries(music)) {
  const b = new Float32Array(rate * 16);
  for (let beat = 0; beat < 32; beat++) {
    const chord = [0, 5, 7, 0][Math.floor(beat / 8)],
      root = base * 2 ** (chord / 12);
    tone(b, beat * 0.5, 0.42, base * 2 ** (melody[beat % 8] / 12), 0.13);
    if (beat % 2 === 0) {
      tone(b, beat * 0.5, 0.92, root / 2, 0.09, 1);
      tone(b, beat * 0.5, 0.9, root, 0.04, 1);
      tone(b, beat * 0.5, 0.9, root * 2 ** (7 / 12), 0.035, 1);
    }
  }
  write('bgm-' + name, b);
}
const families = ['arrow', 'frost', 'bomb', 'storm', 'sentinel', 'ember'];
for (let k = 0; k < families.length; k++)
  for (const hit of [false, true]) {
    const duration = hit ? (k === 2 ? 0.32 : 0.18) : 0.13,
      b = new Float32Array(Math.ceil(rate * duration));
    for (let i = 0; i < b.length; i++) {
      const t = i / rate,
        p = t / duration,
        env = Math.min(1, t / 0.006) * Math.sin(Math.PI * p) * Math.exp(-p * 3),
        n = noise();
      let hz = [1000, 1500, 160, 700, 550, 260][k] * (hit ? 0.65 : 1) * (1 - 0.45 * p);
      const waveform = Math.sin(2 * Math.PI * hz * t);
      b[i] = 0.33 * env * (waveform * 0.6 + n * (k === 2 || k === 3 || k === 5 ? 0.55 : 0.12));
    }
    write(families[k] + (hit ? '-impact' : '-shot'), b);
  }
const loss = new Float32Array(Math.ceil(rate * 0.4));
tone(loss, 0, 0.18, 220, 0.3);
tone(loss, 0.16, 0.22, 164.81, 0.3);
write('health-loss', loss);
console.log('DEFENSE_AUDIO_GENERATED: 4 original 16s loops + 12 owl cues + health loss');
