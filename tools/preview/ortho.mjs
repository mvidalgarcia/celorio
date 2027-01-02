// Aerial photo (PNOA, IGN) of an area: node ortho.mjs west south east north width out.jpg. Only to look at, never for the game
import { writeFileSync } from 'node:fs';
const [w,s,e,n,W,out]=process.argv.slice(2);const k=Math.cos(43.43*Math.PI/180)*111320;const H=Math.round(W*(n-s)*111132/((e-w)*k));
const q=new URLSearchParams({SERVICE:'WMS',VERSION:'1.3.0',REQUEST:'GetMap',LAYERS:'OI.OrthoimageCoverage',STYLES:'',CRS:'CRS:84',BBOX:[w,s,e,n].join(','),WIDTH:W,HEIGHT:String(H),FORMAT:'image/jpeg'});
const r=await fetch('https://www.ign.es/wms-inspire/pnoa-ma?'+q);console.log(r.status,r.headers.get('content-type'),W,H);if(r.ok)writeFileSync(out,Buffer.from(await r.arrayBuffer()));
