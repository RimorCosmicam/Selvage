// Turns the raw recordings into one mp3 per instrument plus a table of notes. node prep.mjs [instrument...]
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync, spawn} from 'node:child_process'; import {files} from './picks.mjs';
const SR=44100, NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
// len: longest seconds kept. st: stereo. art(path): articulation. v(path): how hard it was played, low to high. trust: the name's octave is right.
const vl=(p)=>+(p.match(/_v(?:l)?(\d+)/)?.[1]??1);
export const SPEC={
  piano:{len:3.2,st:1,v:p=>/vH/.test(p)?2:1}, nylon:{len:2.4}, accordion:{len:2.2}, banjo:{len:1.3}, guitar:{len:2.6,v:p=>/soft/.test(p)?1:2}, chop:{len:.5},
  upright:{len:1.6,v:vl}, ebass:{len:1.8,v:p=>/_p_/.test(p)?1:2,art:p=>/staccato/.test(p)?'short':'long'},
  violin:{len:2.8,v:vl,art:p=>/spic/i.test(p)?'short':'long'}, pizz:{len:1.1,sec:p=>/Solo/.test(p)?'hi':'lo'}, strings:{len:4.6,st:1,sec:p=>/Violin/.test(p)?'hi':/Viola/.test(p)?'mid':'lo'},
  clarinet:{len:2.4}, flute:{len:2.6}, bassoon:{len:2.2}, oboe:{len:2.4}, mute:{len:2.2}, recorder:{len:2.4}, ocarina:{len:2.4}, organ:{len:2.6}, harmonica:{len:2.2},
  brass:{len:1.5,v:vl,art:p=>/stac/.test(p)?'short':'long',sec:p=>/Trumpet/.test(p)?'hi':'lo'}, sax:{len:2.2,v:vl,art:p=>/Staccato/.test(p)?'short':'long'},
  harp:{len:2.8,st:1}, zither:{len:2.2}, harpsi:{len:1.6}, glass:{len:4,art:p=>/Wine/.test(p)?'glass':'bow'}, kalimba:{len:1.8}, vibes:{len:2.8,v:vl}, marimba:{len:1.3,v:p=>/loud/.test(p)?2:1},
  glock:{len:2.2,v:p=>/medium/.test(p)?2:1,trust:12}, bells:{len:4,trust:12,asis:1}, chimes:{len:3.4,trust:12}, voice:{len:3}, didge:{len:4.5,free:1},
  kit:{hit:1,st:1}, brushes:{hit:1}, hands:{hit:1}, big:{hit:1,st:1},
};
const root=import.meta.dirname, rawOf=f=>path.join(root,'raw',f.repo.split('/')[1],f.path);
function decode(file,ch){const b=execFileSync('ffmpeg',['-v','error','-i',file,'-ac',String(ch),'-ar',String(SR),'-f','f32le','-'],{maxBuffer:1<<29});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
const db=x=>20*Math.log10(x+1e-9);
function mono(x,ch){if(ch===1)return x;const o=new Float32Array(x.length/ch);for(let i=0;i<o.length;i++)o[i]=(x[2*i]+x[2*i+1])/2;return o}
function f0(x,from,lo,hi){ // autocorrelation with parabolic peak
  const n=Math.min(8192*2,x.length-from-1);if(n<2500)return null;const s=x.subarray(from,from+n);const maxLag=Math.min(Math.floor(SR/lo),n>>1),minLag=Math.max(4,Math.floor(SR/hi)),W=n-maxLag;
  const d=new Float64Array(maxLag+2);let run=0;const cm=new Float64Array(maxLag+2).fill(1);
  const st=W>6000?2:1;for(let L=1;L<=maxLag;L++){let a=0;for(let i=0;i<W;i+=st){const e=s[i]-s[i+L];a+=e*e}d[L]=a;run+=a;cm[L]=a*L/(run||1)}
  let L=minLag;for(;L<maxLag;L++)if(cm[L]<.16){while(L+1<maxLag&&cm[L+1]<cm[L])L++;break}
  if(L>=maxLag-1){L=minLag;for(let i=minLag;i<maxLag;i++)if(cm[i]<cm[L])L=i}
  const a=d[L-1],b=d[L],c=d[L+1],p=L+(a-c)/(2*(a-2*b+c)||1);return {f:SR/p,c:cm[L]}}
function partial(x,from,f){ // strongest frequency within 70 cents of f
  const n=Math.min(SR,x.length-from),w=2*Math.PI/SR;let best=0,bf=f;for(let c=-70;c<=70;c+=2){const g=f*2**(c/1200);let re=0,im=0;for(let i=0;i<n;i+=1){const h=.5-.5*Math.cos(2*Math.PI*i/n),v=x[from+i]*h;re+=v*Math.cos(w*g*i);im+=v*Math.sin(w*g*i)}const e=re*re+im*im;if(e>best){best=e;bf=g}}return bf}
function named(p){const b=path.basename(p).replace(/\.\w+$/,'');let all=[...b.matchAll(/(?:^|[_\s-])([A-Ga-g])([#b]?)(-?\d)(?=$|[_v\s])/g)];const m=all.at(-1);if(!m)return null;return NOTE[m[1].toUpperCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1)}
const HITLEN=[[/crash_crash/,2.6],[/ride_bell/,1.6],[/ride/,1.8],[/hh_open/,.9],[/hh_half/,.5],[/hh_/,.22],[/kick\//,.55],[/crossstick/,.35],[/snare/,.6],[/tom/,.9],[/stir/,1.2],[/cresc_4/,4.6],[/cresc_7/,1],[/cresc/,3.4],[/Gong/,6],[/Timpani/,2.2],[/Frame Drum|Bass Drum/,1.1],[/Shaker|Claves|Wood/,.25],[/Cabasa|Tamb/,.4]];
function hitName(p){let m;
  if(m=p.match(/(kickmic|mid)_kick_snoff_vl(\d)/))return[m[1]==='mid'?'kick':'kickclose',+m[2]];
  if(m=p.match(/mid_snare_(center|crossstick|rimshot)_vl(\d+)/))return[{center:'snare',crossstick:'rim',rimshot:'crack'}[m[1]],+m[2]];
  if(m=p.match(/mid_hh_(\w+?)_vl(\d)/))return['hat'+m[1],+m[2]];if(m=p.match(/mid_(ltom|htom)_center_vl(\d+)/))return[m[1],+m[2]];
  if(m=p.match(/mid_ride_(ride|bell)\w*?_vl(\d)/))return[m[1],+m[2]];if(/mid_ride_/.test(p))return['ridecrash',1];if(m=p.match(/crash_crash_vl(\d)/))return['crash',+m[1]];
  if(m=p.match(/snare_hit_vl(\d+)/))return['brush',+m[1]];if(m=p.match(/stir_dl(\d)/))return['stir',+m[1]];
  if(m=p.match(/\/(Conga|Quinto|Tumba|BongoH|BongoL|HDrumL|HDrumS)_(\w+?)_(?:v(\d)_)?rr/))return[m[1].toLowerCase()+(/FM|Muted/.test(m[2])?'mute':/Hand/.test(m[2])?'hand':''),+(m[3]??1)];
  if(m=p.match(/Darbuka_(\d)_hit_vl(\d)/))return['darb'+m[1],+m[2]];if(m=p.match(/BDrumNew_hit_v(\d)/))return['bass',+m[1]];
  if(m=p.match(/Shaker(Double|HighFaster|LowFaster)_(Down|Up)/))return[m[2]==='Down'?'shake':'shakeup',{Double:3,HighFaster:2,LowFaster:1}[m[1]]];if(/Shaker_Slap/.test(p))return['shakeslap',1];
  if(m=p.match(/Claves1_Hit_v(\d)/))return['claves',+m[1]];if(/Claves2/.test(p))return null;if(m=p.match(/Cabasa1_(Hit|Rub)(?:_v(\d))?/))return[m[1]==='Hit'?'cabasahit':'cabasa',+(m[2]??1)];
  if(/\/Clap_rr/.test(p))return['clap',1];if(/SoloClap/.test(p))return null;if(m=p.match(/Tamb1_(Hit|Shake)(?:_v(\d))?/))return[m[1]==='Hit'?'tamb':'tambshake',+(m[2]??1)];
  if(/Cajon/.test(p))return['cajon-'+path.basename(p),1];if(/Woodblock/.test(p))return['wood',1];if(m=p.match(/Timpani(\d)_Hit_v(\d)/))return['timp'+m[1],+m[2]];
  if(m=p.match(/cresc_([\d.]+)s/))return m[1]==='7.5'?null:['swell'+m[1],1];if(/Gong/.test(p))return['gong',1];return null}
const group=(S,p)=>`${S.sec?.(p)??''}${S.art?.(p)??''}`;
async function make(inst){const S=SPEC[inst],ch=S.st?2:1,parts=[],zones=[],odd=[],offs={};
  // Libraries disagree on which octave is number 4, but each agrees with itself: take the vote of all its notes.
  if(!S.hit&&!S.free&&S.trust===undefined){const votes={};for(const f of files().filter(f=>f.inst===inst)){const nm=named(f.path);if(nm===null)continue;const m=decode(rawOf(f),1);let pk=0;for(const v of m)pk=Math.max(pk,Math.abs(v));let on=0;while(on<m.length&&Math.abs(m[on])<pk*.05)on++;
      for(const at of [.1,.25,.5]){if(on+at*SR+4000>m.length)break;const r=f0(m,on+(at*SR|0),30,3000);if(!r||r.c>.12)continue;const d=69+12*Math.log2(r.f/440)-nm,o=12*Math.round(d/12);if(Math.abs(d-o)<.6)((votes[group(S,f.path)]??={})[o]=(votes[group(S,f.path)][o]??0)+1)}}
    for(const [k,v] of Object.entries(votes)){offs[k]=+Object.entries(v).sort((a,b)=>b[1]-a[1])[0][0];odd.push(`votes ${k} ${JSON.stringify(v)}`)}}
let cur=0;const push=x=>{parts.push(Buffer.from(x.buffer,x.byteOffset,x.byteLength));cur+=x.length/ch};
  const click=new Float32Array(SR*.3*ch|0);for(let i=0;i<44;i++)for(let c=0;c<ch;c++)click[((SR*.1|0)+i)*ch+c]=.9*Math.sin(2*Math.PI*2000*i/SR);push(click);
  for(const f of files().filter(f=>f.inst===inst)){let hn;if(S.hit){hn=hitName(f.path);if(!hn)continue}
    let x=decode(rawOf(f),ch),m=mono(x,ch);let pk=0;for(const v of m)pk=Math.max(pk,Math.abs(v));if(pk<1e-4){odd.push('silent '+f.path);continue}
    // onset: where a 2 ms window first passes 3% of the peak (8% for bowed and blown notes)
    const th=pk*(S.hit?.05:/swell/.test(hn?.[0])?.01:.05);let on=0;const early=/swell|stir/.test(hn?.[0]);if(!early)for(;on<m.length;on++)if(Math.abs(m[on])>th)break;on=Math.max(0,on-(SR*.002|0));
    let len=S.hit?(HITLEN.find(([r])=>r.test(f.path))?.[1]??.6):S.len;if(/short/.test(S.art?.(f.path)))len=Math.min(len,.7);let n=Math.min(len*SR|0,m.length-on);
    // stop early once the note has died away
    let e=n;for(;e>SR*.1;e-=SR*.02|0){let q=0;for(let i=on+e-(SR*.02|0);i<on+e;i++)q=Math.max(q,Math.abs(m[i]||0));if(q>pk*.004)break}n=e;
    // loudness of the loudest 150 ms stretch in the first second
    let best=0,w=SR*(S.hit?.05:.15)|0;for(let s=on;s<on+Math.min(n,SR);s+=w>>1){let q=0;for(let i=s;i<s+w;i++)q+=(m[i]||0)**2;best=Math.max(best,q/w)}const rms=Math.sqrt(best);
    let midi=null;if(!S.hit&&!S.free){const nm=named(f.path),off=S.trust??offs[group(S,f.path)];if(nm===null){odd.push('no name '+f.path);continue}
      const want=nm+off;const heard=[];if(!S.asis&&S.trust===undefined)for(const at of [.08,.15,.25,.4,.6]){if(on+at*SR+4000>m.length)break;const r=f0(m,on+(at*SR|0),30,3000);if(r&&r.c<.12){const h=69+12*Math.log2(r.f/440);if(Math.abs(h-want)<1.2)heard.push(h)}}
      heard.sort((p,q)=>p-q);const near=heard.length>1?heard[heard.length>>1]:null;const g=near!==null?440*2**((near-69)/12):S.asis?440*2**((want-69)/12):partial(m,on+(.06*SR|0),440*2**((want-69)/12));midi=69+12*Math.log2(g/440);if(near===null&&Math.abs(midi-want)>.44){if(!/ebass|chop/.test(inst)){odd.push('dropped, no clear pitch: '+path.basename(f.path));continue}midi=want}if(Math.abs(midi-want)>.45)odd.push(`${path.basename(f.path)} is ${(100*(midi-want)).toFixed(0)} cents off its name`)}
    if(S.free){const hs=[];for(let at=.3;at<3&&on+at*SR+17000<m.length;at+=.3){const r=f0(m,on+(at*SR|0),50,110);if(r&&r.c<.25)hs.push(69+12*Math.log2(r.f/440))}hs.sort((p,q)=>p-q);if(!hs.length||hs.at(-1)-hs[0]>1.2){odd.push('wanders '+path.basename(f.path));continue}midi=hs[hs.length>>1]}
    const tgt=S.hit?null:.12,g=S.hit?1:Math.min(tgt/rms,.95/pk);const y=new Float32Array((n+(SR*.06|0))*ch),fade=Math.min(n*.35,SR*(S.hit?.15:.5))|0;
    for(let i=0;i<n;i++){const k=g*Math.min(1,i/60)*(i>n-fade?Math.cos((i-(n-fade))/fade*Math.PI/2)**2:1);for(let c=0;c<ch;c++)y[i*ch+c]=x[(on+i)*ch+c]*k}
    const z={at:+(cur/SR).toFixed(4),d:+(n/SR).toFixed(3)};if(midi!==null)z.m=+midi.toFixed(2);if(S.hit){z.n=hn[0];z.v=hn[1];z.r=rms;z.p=pk}else{if(S.v)z.v=S.v(f.path);if(S.art)z.a=S.art(f.path);if(S.sec)z.s=S.sec(f.path);z._f=path.basename(f.path)}
    zones.push(z);push(y)}
  if(S.hit){ // keep hits of one drum in proportion to each other, each drum brought to a common top level
    const names=[...new Set(zones.map(z=>z.n))];const all=Buffer.concat(parts),A=new Float32Array(all.buffer.slice(all.byteOffset,all.byteOffset+all.length));
    for(const n of names){const zs=zones.filter(z=>z.n===n),top=Math.max(...zs.map(z=>z.p)),g=.8/top;const vs=[...new Set(zs.map(z=>z.v))].sort((a,b)=>a-b);for(const z of zs){for(let i=Math.round(z.at*SR)*ch;i<Math.round((z.at+z.d)*SR)*ch;i++)A[i]*=g;z.l=+(z.p/top).toFixed(3);z.v=vs.indexOf(z.v)+1;delete z.r;delete z.p}}
    parts.length=0;parts.push(Buffer.from(A.buffer))}
  else{for(const k of ['v'])if(zones.some(z=>z.v)){const vs=[...new Set(zones.map(z=>z.v))].sort((a,b)=>a-b);if(vs.length<2)for(const z of zones)delete z.v;}}
  fs.mkdirSync(path.join(root,'out'),{recursive:true});const o=path.join(root,'out',inst+'.mp3');
  await new Promise((ok,no)=>{const p=spawn('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(SR),'-ac',String(ch),'-i','-','-c:a','libmp3lame','-q:a',S.st?'5':'4','-map_metadata','-1','-id3v2_version','0','-write_xing','0',o],{stdio:['pipe','inherit','inherit']});p.on('close',c=>c?no(Error('ffmpeg '+c)):ok());p.stdin.end(Buffer.concat(parts))});
  fs.writeFileSync(path.join(root,'out',inst+'.json'),JSON.stringify({st:S.st?1:0,sec:+(cur/SR).toFixed(1),zones}));
  const ms=zones.map(z=>z.m).filter(Boolean);console.log(inst.padEnd(10),String(zones.length).padStart(4),'notes',(cur/SR).toFixed(0)+'s',(fs.statSync(o).size/1e6).toFixed(2)+'MB',ms.length?`${Math.min(...ms)}..${Math.max(...ms)}`:[...new Set(zones.map(z=>z.n))].join(' '),odd.length?'\n   '+odd.join('\n   '):'')}
if(process.argv[1]===import.meta.filename){const list=process.argv.slice(2);for(const i of list.length?list:Object.keys(SPEC))await make(i)}
