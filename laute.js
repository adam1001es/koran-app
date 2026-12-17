/* Hört auf dem Gerät zu: Ton (16 kHz, mono) -> Laute in der Schreibweise von Tasmee.
   Modell: Tasmee von Golden Quran, CC BY-SA 4.0. Rechenwerk: ONNX Runtime Web, MIT. */
const FB=(()=>{const L=400,N=512,M=80,win=new Float64Array(L),mel=f=>1127*Math.log(1+f/700);for(let i=0;i<L;i++)win[i]=Math.pow(.5-.5*Math.cos(2*Math.PI*i/(L-1)),.85);
 const lo=mel(20),d=(mel(7600)-lo)/(M+1),bank=[];for(let b=0;b<M;b++){const l=lo+b*d,c=l+d,r=c+d,w=[];let s=-1;for(let i=0;i<N/2;i++){const m=mel(16000/N*i);if(m>l&&m<r){if(s<0)s=i;w.push(m<=c?(m-l)/(c-l):(r-m)/(r-c))}}bank.push([s,w])}
 const rev=new Uint16Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2);for(let i=0;i<N;i++){let r=0;for(let b=0;b<9;b++)r|=(i>>b&1)<<(8-b);rev[i]=r}for(let i=0;i<N/2;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N)}
 return x=>{const n=x.length,T=Math.floor((n+80)/160),out=new Float32Array(T*M),re=new Float64Array(N),im=new Float64Array(N);
  for(let t=0;t<T;t++){const st=t*160+80-200;let sum=0;re.fill(0);im.fill(0);for(let s=0;s<L;s++){let a=st+s;while(a<0||a>=n)a=a<0?-a-1:2*n-1-a;sum+=re[s]=x[a]}sum/=L;for(let s=0;s<L;s++)re[s]-=sum;for(let s=L-1;s>0;s--)re[s]-=.97*re[s-1];re[0]-=.97*re[0];for(let s=0;s<L;s++)re[s]*=win[s];
   for(let i=0;i<N;i++){const j=rev[i];if(j>i){const q=re[i];re[i]=re[j];re[j]=q}}
   for(let h=1;h<N;h<<=1){const k0=N/(h*2);for(let s=0;s<N;s+=h*2)for(let k=0;k<h;k++){const c=cos[k*k0],z=-sin[k*k0],a=s+k,b=a+h,tr=re[b]*c-im[b]*z,ti=re[b]*z+im[b]*c;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}
   for(let b=0;b<M;b++){const[s,w]=bank[b];let e=0;for(let k=0;k<w.length;k++){const q=s+k;e+=(re[q]*re[q]+im[q]*im[q])*w[k]}out[t*M+b]=Math.log(Math.max(e,1.1920929e-7))}}return[out,T]}})();
const TOK='|\u0001|\u0002|a|i|ل|u|A|م|ن|ء|:|ه|و|ت|ر|ي|ب|ك|~|ع|ف|U|I|ق|س|د|N|ذ|ح|ج|5|6|خ|4|ش|ص|1|ض|ز|ث|ط|غ|M|ظ|7|3|2|8|9'.split('|');
// Modellzeichen -> Lautschrift: langer Vokal zweimal, gedehnter vier- bis sechsmal, Schadda doppelt
function schrift(tk){let o='';const V={a:'َ',i:'ِ',u:'ُ'},G={a:'ا',i:'ۦ',u:'ۥ'};for(const c of tk){if(V[c])o+=V[c];else if('AIU'.includes(c)){const v=c.toLowerCase();o+=V[v]+G[v].repeat(2)}else if(c>='1'&&c<='9'){const v='aiu'[(c-1)%3];o+=V[v]+G[v].repeat(c>='7'?6:c>='4'?4:5)}else if(c==':'||c=='~'){if(o)o+=o[o.length-1]}else if(c=='N')o+='ں';else if(c=='M')o+='۾';else if(c>' ')o+=c}return o}
async function laute(ort,ses,pcm){const x=new Float32Array(pcm.length+32000);x.set(pcm,16000);const[f,T]=FB(x);let st={};for(const m of ses.inputMetadata){if(m.name=='x')continue;const sh=m.shape.map(d=>typeof d=='number'?d:1),n=sh.reduce((a,b)=>a*b,1);st[m.name]=new ort.Tensor(m.type,m.type=='int64'?new BigInt64Array(n):new Float32Array(n),sh)}
 let prev=0;const tk=[];for(let p=0;p+77<T;p+=64){const r=await ses.run({x:new ort.Tensor('float32',f.slice(p*80,(p+77)*80),[1,77,80]),...st}),lp=r.log_probs,v=lp.dims[2];for(let t=0;t<lp.dims[1];t++){let y=0;for(let k=1;k<v;k++)if(lp.data[t*v+k]>lp.data[t*v+y])y=k;if(y&&y!=prev)tk.push(TOK[y]);prev=y}const ns={};for(const k in st)ns[k]=r['new_'+k];st=ns}
 return schrift(tk)}
if(typeof module!='undefined')module.exports={laute,FB,schrift};
