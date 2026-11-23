import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const project='C:/GameTTS/GameGiaoDuc',root=fs.realpathSync(path.join(project,'Builds'));
assert.equal(root.toLowerCase().replaceAll('\\','/'),'d:/gametts/gamegiaoduc/builds');
const stage=path.join(root,'StudentWebFidelity20261123/WebGL'),live=path.join(root,'ReleaseWebGL');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function files(folder){return fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(folder,e.name)):[path.join(folder,e.name)]);}
const rows=[];
for(const file of files(stage)){
 const relative=path.relative(stage,file),expected=sha(fs.readFileSync(file));
 assert.equal(sha(fs.readFileSync(path.join(live,relative))),expected,relative);
 if(relative==='index.html'||relative.endsWith('.loader.js')){
  const url='http://localhost:3100/game/'+(relative==='index.html'?'':relative.replaceAll('\\','/'));
  const response=await fetch(url);assert.equal(response.status,200,url);assert.equal(sha(Buffer.from(await response.arrayBuffer())),expected,url);
 }
 rows.push({file:relative,sha256:expected});
}
for(const route of ['/cms/','/practice/','/api/v1/auth/csrf'])assert.equal((await fetch('http://localhost:3100'+route)).status,200,route);
fs.writeFileSync(path.join(project,'production/qa/evidence/student-web-fidelity/delivery.json'),JSON.stringify({passed:true,verifiedAt:new Date().toISOString(),files:rows},null,2));
console.log('STUDENT_WEB_DELIVERY_PASS');
