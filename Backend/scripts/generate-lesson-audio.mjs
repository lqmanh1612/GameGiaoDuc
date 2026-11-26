// Original synthesized UI chimes, 44.1 kHz mono PCM16. No third-party recordings.
import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../../Assets/_Game/Audio/Lessons');fs.mkdirSync(root,{recursive:true});
const cues={correct:[[659,.10],[880,.16]],incorrect:[[330,.13],[261,.17]],streak:[[523,.09],[659,.09],[784,.09],[1046,.18]],halfway:[[587,.12],[740,.12],[880,.20]],complete:[[523,.12],[659,.12],[784,.12],[1046,.30]]};
for(const [name,notes] of Object.entries(cues)){
 const rate=44100,length=Math.ceil((notes.reduce((s,n)=>s+n[1],0)+.05)*rate),data=Buffer.alloc(length*2);let offset=0;
 for(const [hz,duration] of notes){const size=Math.floor(duration*rate);for(let i=0;i<size;i++){const t=i/rate,envelope=Math.min(1,t/.012)*Math.min(1,(duration-t)/.035)*Math.exp(-t*3);const sample=.36*envelope*(Math.sin(2*Math.PI*hz*t)+.18*Math.sin(2*Math.PI*hz*2*t))/1.18;data.writeInt16LE(Math.round(sample*32767),(offset+i)*2);}offset+=size;}
 const header=Buffer.alloc(44);header.write('RIFF');header.writeUInt32LE(36+data.length,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(data.length,40);
 fs.writeFileSync(path.join(root,name+'.wav'),Buffer.concat([header,data]));console.log(name+': '+(length/rate).toFixed(2)+'s');
}
