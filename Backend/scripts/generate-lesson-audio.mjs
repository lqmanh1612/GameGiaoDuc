// Original synthesized UI chimes, 44.1 kHz mono PCM16. No third-party recordings.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../../Assets/_Game/Audio/Lessons');
fs.mkdirSync(root, { recursive: true });
const cues = {
  correct: [
    [659, 0.1],
    [880, 0.16],
  ],
  incorrect: [
    [330, 0.13],
    [261, 0.17],
  ],
  streak: [
    [523, 0.09],
    [659, 0.09],
    [784, 0.09],
    [1046, 0.18],
  ],
  halfway: [
    [587, 0.12],
    [740, 0.12],
    [880, 0.2],
  ],
  complete: [
    [523, 0.12],
    [659, 0.12],
    [784, 0.12],
    [1046, 0.3],
  ],
};
for (const [name, notes] of Object.entries(cues)) {
  const rate = 44100,
    length = Math.ceil((notes.reduce((s, n) => s + n[1], 0) + 0.05) * rate),
    data = Buffer.alloc(length * 2);
  let offset = 0;
  for (const [hz, duration] of notes) {
    const size = Math.floor(duration * rate);
    for (let i = 0; i < size; i++) {
      const t = i / rate,
        envelope = Math.min(1, t / 0.012) * Math.min(1, (duration - t) / 0.035) * Math.exp(-t * 3);
      const sample =
        (0.36 *
          envelope *
          (Math.sin(2 * Math.PI * hz * t) + 0.18 * Math.sin(2 * Math.PI * hz * 2 * t))) /
        1.18;
      data.writeInt16LE(Math.round(sample * 32767), (offset + i) * 2);
    }
    offset += size;
  }
  const header = Buffer.alloc(44);
  header.write('RIFF');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(root, name + '.wav'), Buffer.concat([header, data]));
  console.log(name + ': ' + (length / rate).toFixed(2) + 's');
}
