// Alat bantu lokal: server berkas repo (hanya 127.0.0.1) dan Chrome tanpa jendela lewat DevTools Protocol.
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
export const tidur=(n)=>new Promise(r=>setTimeout(r,n));
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export async function server(port){const mt={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.jpg':'image/jpeg','.png':'image/png'};
 const s=http.createServer((q,r)=>{if(q.url==='/kosong.html'){r.writeHead(200,{'content-type':'text/html'});r.end('<!doctype html><meta charset=utf8><body style="margin:0;background:#0a0a0a">');return;}const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(d);});});await new Promise(r=>s.listen(port,'127.0.0.1',r));return s;}
export async function buka({port=9541,args=[]}={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'m3-'));
 const c=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+dir,...args,'about:blank'],{stdio:'ignore'});let ws;
 for(let i=0;i<200;i++){await tidur(300);try{const t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');if(t){ws=new WebSocket(t.webSocketDebuggerUrl);break;}}catch{}}
 if(!ws){c.kill();throw new Error('Chrome tidak siap dalam 60 detik di port '+port);}
 await new Promise(r=>ws.onopen=r);let id=0;const tg={},log=[];ws.onmessage=(m)=>{const d=JSON.parse(m.data);if(d.id&&tg[d.id]){tg[d.id](d.result||d.error);return;}if(d.method==='Runtime.exceptionThrown')log.push('EXC '+(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text));if(d.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))log.push(d.params.type+' '+d.params.args.map(a=>a.value||a.description).join(' '));};
 const k=(method,params={})=>new Promise(r=>{const n=++id;tg[n]=r;ws.send(JSON.stringify({id:n,method,params}))});
 await k('Runtime.enable');await k('Page.enable');
 const e=async(x)=>{const r=await k('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:x});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const foto=async(f,clip)=>{const s=await k('Page.captureScreenshot',{format:'png',captureBeyondViewport:!!clip,...(clip?{clip:{...clip,scale:clip.scale||1}}:{})});fs.writeFileSync(f,Buffer.from(s.data,'base64'));};
 return {k,e,foto,log,tutup:()=>{c.kill();}};}
