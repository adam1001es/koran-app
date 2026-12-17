// Läuft im Hintergrund, damit die Oberfläche nicht stockt. Alles bleibt auf dem Gerät.
importScripts('ort/ort.wasm.min.js','laute.js');
const KIT='koranlesen-modell-1',TEILE=['modell/tasmee.onnx','ort/ort-wasm-simd-threaded.wasm','ort/ort-wasm-simd-threaded.mjs','ort/ort.wasm.min.js'],GESAMT=41.5e6;
let ses=null,da=0;
async function hol(u,merken){const c=self.caches?await caches.open(KIT).catch(()=>null):null,a=new URL(u,location.href).href,h=c&&await c.match(a);if(h)return h.arrayBuffer();
 const r=await fetch(a);if(!r.ok)throw Error(u);const t=[],g=r.body.getReader();for(;;){const{done,value}=await g.read();if(done)break;t.push(value);da+=value.length;postMessage({p:Math.min(.99,da/GESAMT)})}
 const b=new Blob(t,{type:r.headers.get('Content-Type')||''});if(c)await c.put(a,new Response(b,{headers:{'Content-Type':b.type}})).catch(()=>{});return b.arrayBuffer()}
async function laden(){if(ses)return;const[m]=await Promise.all(TEILE.map(hol));ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('ort/',location.href).href;ses=await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm']})}
let reihe=Promise.resolve();
onmessage=e=>{const d=e.data;reihe=reihe.then(async()=>{try{await laden();postMessage({id:d.id,ok:1,h:d.pcm?await laute(ort,ses,d.pcm):''})}catch(x){postMessage({id:d.id,ok:0,f:String(x&&x.message||x)})}})};
