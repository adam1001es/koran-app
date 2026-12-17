'use strict';{
/* ---------- Grundlagen ---------- */
const app=document.getElementById('app'),$=(s,e=app)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PREVIEW='claude' in window||self!==top;            // Vorschau in Claude: kein Mikrofon, kein fremder Server
const MIC=!PREVIEW&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const DAY=864e5,WAIT=[0,0,1,3,7,21];                     // Wiederholung nach 1, 3, 7, 21 Tagen
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a},pick=a=>a[Math.random()*a.length|0];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const guess=()=>{const l=(navigator.language||'de').slice(0,2);return l=='hr'||l=='sr'?'bs':LANGS.some(x=>x[0]==l)?l:'de'};
let S=store.get('koranlesen')||{v:1,lang:guess(),P:[],cur:0,voice:null,t:0};
const me=()=>S.P[S.cur],li=()=>LANGS.findIndex(x=>x[0]==S.lang);
const t=(k,v)=>{let s=TX[k][li()];if(v)for(const i in v)s=s.replace('{'+i+'}',v[i]);return s};
function save(){S.t=Date.now();store.set('koranlesen',S);cloud.push()}
/* Fortschritt in der Claude-Vorschau zusätzlich beim Konto sichern */
const cloud={doc:null,timer:0,busy:false,push(){if(!this.doc)return;clearTimeout(this.timer);this.timer=setTimeout(async()=>{if(this.busy)return this.push();this.busy=true;try{await this.doc.set({t:S.t,s:JSON.stringify(S)})}catch(e){}this.busy=false},1500)},
async init(){if(!window.claude||!claude.use)return;try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const doc=db.doc('data/users/'+id+'/progress'),sn=await doc.get();
if(sn.exists){const r=sn.data(),n=JSON.parse(r.s);let ch=false;if(n&&n.v==1){if(!S.P.length){S=n;ch=true}
 else if(!S.syn){const ids=new Set(S.P.map(p=>p.id));for(const p of n.P)if(!ids.has(p.id)){S.P.push(p);ch=true}}else if(r.t>S.t&&!Q){S=n;ch=true}}if(ch){S.syn=1;store.set('koranlesen',S);if(!Q)show(S.P.length?'home':'who')}}else if(sn.metadata&&sn.metadata.fromCache)return;S.syn=1;this.doc=doc;if(S.P.length)save()}catch(e){}}};

/* ---------- Schrift und Umschrift ---------- */
const units=w=>{const u=[];for(const c of w.normalize('NFC'))/[\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06ed]/.test(c)&&u.length?u[u.length-1].m+=c:u.push({b:c,m:''});return u};
const bare=w=>units(w).map(u=>u.b).join('');
const lat=c=>LAT[S.lang][LAT.k.indexOf(c)]||'';
const HZ='ءأإؤئ';
// Zerlegt ein vokalisiertes Wort in Laute: {c:Konsonant} oder {v:Vokal,l:lang}. end=true: Aussprache beim Anhalten
function sounds(w,end){const U=units(w),o=[];let art=false,sun=false;
for(let i=0;i<U.length;i++){const{b,m}=U[i],nx=U[i+1]||{b:'',m:''},has=c=>m.includes(c),sh=has('ّ');
 if(b=='ٱ'){if(!i)o.push({v:nx.b=='ل'?'a':'i'});art=nx.b=='ل';continue}
 if(b=='ل'&&art){if(!m){sun=true;art=false;continue}if(has('ْ')){o.push({c:'ل'},{c:'-'});art=false;continue}}
 art=false;
 if(b=='ا'||((b=='ى'||b=='ي'||b=='و')&&(!m||m=='ٰ')))continue;          // Dehnung, schon verarbeitet
 const c=HZ.includes(b)?'ء':b=='ى'?'ي':b=='ة'?(end&&i==U.length-1?'ه':'ت'):b;
 if(c!='ء'||i)o.push({c});
 const allah=b=='ل'&&sh&&U[i-1]&&U[i-1].b=='ل'&&nx.b=='ه';
 if(sh){if(sun&&!allah)o.push({c:'-'});o.push({c})}sun=false;
 for(const[z,v]of[['َ','a'],['ِ','i'],['ُ','u']])if(has(z)){const long=has('ٰ')||allah||(v=='a'&&((nx.b=='ا')||(nx.b=='ى'&&(!nx.m||nx.m=='ٰ'))))||(v=='u'&&(nx.b=='و'&&!nx.m||nx.b=='ۥ'))||(v=='i'&&((nx.b=='ى'||nx.b=='ي')&&!nx.m||nx.b=='ۦ'));o.push({v,l:long})}
 for(const[z,v]of[['ً','a'],['ٍ','i'],['ٌ','u']])if(has(z)){if(!end)o.push({v},{c:'ن'});else if(v=='a')o.push({v,l:true})}}
if(end&&o.length&&o[o.length-1].v&&!o[o.length-1].l)o.pop();return o}
const LONG={a:'ā',i:'ī',u:'ū'},spell=o=>o.map(x=>x.v?(x.l?LONG[x.v]:x.v):x.c=='-'?'-':lat(x.c)).join('');
const tl=(w,end)=>spell(sounds(w,end));
const PAT={'ا':'Alif','ب':'#ā','ت':'#ā','ث':'#ā','ج':'#īm','ح':'#ā','خ':'#ā','د':'#āl','ذ':'#āl','ر':'#ā','ز':'#āy','س':'#īn','ش':'#īn','ص':'#ād','ض':'#ād','ط':'#ā','ظ':'#ā','ع':'#ayn','غ':'#ayn','ف':'#ā','ق':'#āf','ك':'#āf','ل':'#ām','م':'#īm','ن':'#ūn','ه':'#ā','و':'#āw','ي':'#ā'};
const name=c=>{const s=PAT[c].replace('y',lat('ي')).replace('#',lat(c)),i=s[0]=='ʿ'?1:0;return s.slice(0,i)+s[i].toUpperCase()+s.slice(i+1)};
// falsche Lesarten nur in Umschrift, nie als verändertes Koranwort in arabischer Schrift
const TWIN={'ح':'ه','ه':'ح','س':'ص','ص':'س','ت':'ط','ط':'ت','د':'ض','ض':'د','ك':'ق','ق':'ك','ذ':'ظ','ظ':'ذ','خ':'غ','غ':'خ','ع':'ء','ث':'س','ز':'ذ','ش':'س','ج':'خ','ب':'ت','ن':'ب','م':'ن','ل':'ر','ر':'ل','ف':'ق','و':'ف','ي':'ن'};
function altTl(w,end){const r=tl(w,end),s=new Set;for(let n=0;n<60&&s.size<3;n++){const o=sounds(w,end).map(x=>({...x})),i=Math.random()*o.length|0,x=o[i];
 if(x.v){if(x.l&&Math.random()<.6)x.l=false;else x.v=pick(['a','i','u'].filter(v=>v!=x.v))}else if(x.c=='-')continue;else if(i&&o[i-1].c==x.c)o.splice(i,1);else if(TWIN[x.c])x.c=TWIN[x.c];else continue;
 const a=spell(o);if(a!=r)s.add(a)}return[...s]}
const JOIN=c=>!'اأإءدذرزو'.includes(c),form=(c,p)=>p=='a'?c+(JOIN(c)?'ـ':''):p=='m'?'ـ'+c+(JOIN(c)?'ـ':''):'ـ'+c;

/* ---------- Lehrplan ---------- */
const GR=['ابتث','جحخ','دذرز','سشصض','طظعغ','فقكل','منهوي'],FAM=['بتثن','جحخ','دذ','رز','سش','صض','طظ','عغ','فق'],ALL=GR.join('');
const LES=[...GR.map((g,i)=>({id:'l'+i,k:'L',g,rule:i?0:'start',it:[...g].map(c=>({id:'L:'+c,k:'L',c}))})),
{id:'join',k:'J',g:'كتب',rule:'join',it:D.J.map(w=>({id:'J:'+bare(w),k:'J',w:[w,'',0]}))},
...[['a','fatha','بَ'],['i','kasra','بِ'],['u','damma','بُ'],['o','sukun','بْ'],['n','tanwin','بٌ'],['m','madd','بَا'],['d','shadda','بّ'],['l','al','ٱلْ']].map(([r,s,g])=>({id:r,k:'W',g,rule:r,it:D.L[s].map(w=>({id:'W:'+(w[3]||w[1]),k:'W',w}))})),
{id:'w',k:'W',g:'۝',rule:'w',it:D.stop.map(w=>({id:'W:'+(w[3]||w[1]),k:'W',w,end:true}))},
...D.S.map(([s,v])=>({id:'s'+s,k:'S',s,v,it:v.map((_,i)=>({id:`S:${s}-${i+1}`,k:'S'}))}))];
const SN={1:'al-Fātiḥa',112:'al-Ikhlāṣ',113:'al-Falaq',114:'an-Nās',108:'al-Kawthar',103:'al-ʿAṣr',110:'an-Naṣr'},SA={1:'الفاتحة',112:'الإخلاص',113:'الفلق',114:'الناس',108:'الكوثر',103:'العصر',110:'النصر'};
const BYID={};LES.forEach(l=>l.it.forEach(i=>{BYID[i.id]=i;i.les=l}));
const title=l=>l.k=='L'?name(l.g[0])+' – '+name(l.g[l.g.length-1]):l.k=='S'?SN[l.s]:RULES[l.rule][li()][0];
const box=id=>(me().I[id]||{}).b||0,part=l=>l.it.filter(i=>box(i.id)>=2).length/l.it.length;
const curL=()=>LES.find(l=>part(l)<1)||LES[LES.length-1];
const due=x=>Object.keys(me().I).filter(id=>BYID[id]&&BYID[id].k!='S'&&BYID[id].les!=x&&me().I[id].b>=2&&me().I[id].d<Date.now()).sort((a,b)=>me().I[a].d-me().I[b].d);

/* ---------- Ton ---------- */
const au=new Audio();let tok=0,segEnd=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Verse werden ganz geladen, damit das Springen zu einem Wort überall klappt
const blobs={},ready={},whole=src=>blobs[src]||=fetch(src).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>ready[src]=URL.createObjectURL(b)).catch(()=>{delete blobs[src];return src});
const file=i=>i.k=='L'?'n/'+i.c.charCodeAt(0).toString(16).padStart(4,'0')+'.mp3':i.k=='S'?'v/'+i.id.slice(2)+'.mp3':'w/'+i.w[1]+'.mp3';
async function play(src,from,to,tick,keep){if(!keep)hush();const k=++tok;au.pause();if(to)src=await whole(src);else src=ready[src]||src;if(k!=tok)return false;return new Promise(res=>{const end=()=>{if(k==tok){au.pause();res(true)}else res(false)};
 au.onended=end;au.onerror=()=>res(false);if(au.src!=src&&!au.src.endsWith('/'+src))au.src=src;const go=()=>{try{au.currentTime=(from||0)/1000}catch(e){}au.play().catch(()=>res(false));
 if(to||tick)(function f(){if(k!=tok)return res(false);const n=au.currentTime*1000;if(tick)tick(n);if(to&&n>=to)return end();if(!au.ended)requestAnimationFrame(f)})()};
 if(from&&au.readyState<1){au.onloadedmetadata=()=>{au.onloadedmetadata=null;go()};au.load()}else go()})}
const snd=i=>play(file(i));
const anchor=c=>play('w/'+D.anc[c][1]+'.mp3');
// Anweisungen: Claudes Stimme, wo es sie gibt, sonst die mitgelieferten Ansagen (stimme.js, s/). Nie die Gerätestimme.
// Arabisch kommt nie aus dem Computer.
let ctts=null,clang=null,talk=false,sb=false,sbOn=false,mute=false;   // sb: Claude zeichnet den Tonknopf selbst
const VL={de:['de'],en:['en'],tr:['tr'],bs:['bs','hr','sr'],sq:['sq']},cl=()=>clang?VL[S.lang].find(x=>clang.includes(x)):S.lang;
const claudeVoice=()=>!!(ctts&&cl()&&(!sb||sbOn));
function hush(){tok++;au.pause();if(ctts&&talk)ctts.stop().catch(()=>{});setTalk(false)}
const setTalk=v=>{if(talk!=v){talk=v;speaker()}};
const textOf=k=>k[0]=='R'?ruleSay(k.slice(1)):k[0]=='T'?TIP[k[1]][li()]:t(k);
// keys: Schlüssel der Ansagen, der Reihe nach. Ergebnis false: etwas anderes hat unterbrochen
async function say(keys){keys=keys.filter(k=>STIMME[S.lang][k]);if(!keys.length||!canSay())return true;hush();let k=tok;
 if(claudeVoice()){let err=null;await Promise.race([ctts.speak(keys.map(textOf).join(' '),{language:cl()}).catch(e=>{err=e&&e.code||'x'}),wait(9000+keys.length*9000)]);if(k!=tok)return false;
  if(!err||err=='stopped')return true;if(err=='not_granted'){ctts=null;mute=true;speaker();return true}}
 for(const x of keys){const[a,b]=STIMME[S.lang][x];setTalk(true);const p=play('s/'+S.lang+'.mp3',a,b+60,null,true);k=tok;await p;if(k!=tok)return false}setTalk(false);return true}
const canSay=()=>!mute,auto=()=>canSay()&&(S.voice===null?!!me()&&me().kid:S.voice);
const speaker=()=>$$('[data-a=instr]').forEach(b=>{b.hidden=!canSay();b.innerHTML=talk?I.halt:I.play;b.setAttribute('aria-label',t(talk?'stop':'instr'))});
function ruleSay(id){const[h,b]=RULES[id][li()],o=[h];for(const z of b.match(/[^.|]+[.|]*/g)){if(/[\u0600-\u06ff]/.test(z))break;o.push(z.replace('|',''))}return o.map(z=>z.trim().replace(/([^.?!])$/,'$1.')).join(' ')}
// Welche Ansagen zur Karte gehören
function cardKeys(x){if(!x)return[];if(x.k=='rule')return['R'+x.l.rule];if(x.k=='intro')return['i'+x.c.toUpperCase()];if(x.k=='syl')return['qR'];if(x.k=='say')return['qY'];
 const L=x.i.k=='L';return x.c=='h'?['qH']:x.c=='s'?[L?'qSL':'qSW']:x.c=='r'?[x.au?'qRA':L?'qRL':'qR']:L?['qWL','hWL']:['qWW']}

/* ---------- Bilder ---------- */
const I={play:'<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.8 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
x:'<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
halt:'<svg width="1em" height="1em" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>',
ok:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
mic:'<svg width="1.1em" height="1.1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
learn:'<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3z"/><path d="M14 14h6v6h-6z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
prof:'<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5h12v4H3zM3 11h18v4H3zM3 17h8v4H3z"/></svg>',
set:'<svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="currentColor"><path d="M3 7h18M3 17h18"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/></svg>'};
const CORNER=(()=>{let p='';for(const a of[0,30,60,90]){const r=a*Math.PI/180;p+=`<circle cx="${(27*Math.cos(r)).toFixed(1)}" cy="${(27*Math.sin(r)).toFixed(1)}" r="8"/>`}return p})();
// Kachel: je Viertel Fortschritt wird eine Ecke bemalt
function tile(l,tag,cls=''){const n=part(l)>=1?4:Math.floor(part(l)*4-1e-9)+(part(l)>0&&part(l)<.25?1:part(l)>0?1:0);let c='';const T=['','translate(100 0) scale(-1 1)','translate(100 100) scale(-1 -1)','translate(0 100) scale(1 -1)'];
 for(let i=0;i<4;i++)c+=`<g transform="${T[i]}">`+(i<Math.min(4,n)?`<g style="fill:var(--blue)">${CORNER}<circle r="28"/></g><circle r="21" style="fill:var(--tile)"/><circle r="17" style="fill:var(--turq)"/><circle r="7" style="fill:var(--mark)"/>`:`<circle r="24" fill="none" style="stroke:var(--line)" stroke-width="1.5"/>`)+'</g>';
 const g=l.k=='S'?`<span class="ar s">${SA[l.s]}</span>`:`<span class="ar ${l.g=='سشصض'?'l5':l.k=='L'?'l4':''}">${l.k=='L'?[...l.g].join(' '):l.g}</span>`;
 return`<${tag} class="k ${cls}" ${tag=='button'?`data-a="open" data-v="${l.id}" aria-label="${esc(title(l))}"`:''}><svg viewBox="0 0 100 100" aria-hidden="true">${c}</svg>${g}</${tag}>`}

/* Buchstaben nach ihrer sichtbaren Form mittig setzen */
const mc=document.createElement('canvas').getContext('2d');
function center(){for(const e of $$('.big,.word,.o .ar,.tiles .ar,.k .ar,.grid .ar,.parts .ar')){const x=e.textContent;if(!x)continue;mc.font='100px Qalam';mc.direction='rtl';const m=mc.measureText(x),s=-((m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent))/200;if(isFinite(s))e.style.transform='translateY('+s.toFixed(3)+'em)'}
 for(const e of $$('.stage>.word,.stage>.big,.o .ar,.slot .word')){e.style.fontSize='';const p=e.closest('.stage,.o'),r=(p.clientWidth-24)/e.offsetWidth;if(r<1)e.style.fontSize=parseFloat(getComputedStyle(e).fontSize)*r+'px'}}
document.fonts.load('40px Qalam','ب').then(()=>center()).catch(()=>{});

/* ---------- Ansichten ---------- */
let V='home',Q=null;
const nav=()=>`<nav>${[['home','nLearn','learn'],['prof','nProf','prof'],['set','nSet','set']].map(([v,k,i])=>`<button data-a="nav" data-v="${v}" ${V==v?'class="on" aria-current="page"':''}>${I[i]}${t(k)}</button>`).join('')}</nav>`;
const langs=()=>`<div class="seg">${LANGS.map(([c,n])=>`<button class="b ${S.lang==c?'on':''}" data-a="lang" data-v="${c}">${n}</button>`).join('')}</div>`;
function show(v){hush();V=v;Q=null;document.documentElement.lang=S.lang;if(v!='who'&&!me())v=V='who';app.className='';app.innerHTML=VIEW[v]();center();window.scrollTo(0,0)}
let kid=true;
const VIEW={
who:()=>`<div class="row"><h1 class="sp">${t('app')}</h1>${S.P.length?`<button class="ic" data-a="nav" data-v="set" aria-label="${t('close')}">${I.x}</button>`:''}</div><div class="t card">${langs()}<label>${t('who')}<input type="text" id="nm" maxlength="24" autocomplete="off" placeholder="${t('name')}"></label><div class="seg"><button class="b ${kid?'on':''}" data-a="kid" data-v="1">${t('kid')}</button><button class="b ${kid?'':'on'}" data-a="kid" data-v="">${t('adult')}</button></div><button class="go" data-a="create">${t('start')}</button></div>
 <div class="wall" aria-hidden="true">${DEMO()}</div>`,
home(){const c=curL(),n=Math.min(4,due(c).length);return`<div class="row"><h1 class="sp">${t('app')}</h1>${S.P.length>1?`<button class="b" style="color:var(--on);border-color:var(--soft)" data-a="swap">${esc(me().n)}</button>`:''}</div>
 <div class="wall">${LES.map(l=>tile(l,'button',l==c?'cur':'')).join('')}</div>
 <div class="row"><div class="sp"><h2>${esc(title(c))}</h2>${n?`<p style="color:var(--soft)">${t('due',{n})}</p>`:''}</div><button class="go" data-a="open" data-v="${c.id}">${t(Object.keys(me().I).length?'cont':'start')}</button></div>${nav()}`},
prof(){const p=me(),e=ev(),rows=(o,f)=>['h','s','r','w'].map(k=>[k,o[k]||[0,0]]).map(([k,[a,n]])=>`<div class="meter ${f==k?'top':''}"><span>${t('c'+k)}</span><div><i style="width:${n?a/n*100:0}%"></i></div><span>${n?Math.round(a/n*100)+' %':'–'}</span></div>`).join('');
 const tot=Object.values(p.C).reduce((a,x)=>a+x[1],0),all=LES.flatMap(l=>l.it),weak=tot>20?weakest():null;
 return`<h1>${t('nProf')}</h1><div class="t card"><h2>${t('pH')}</h2><p>${e.s=='early'?t('pEarly',{n:e.n}):e.s=='tie'?t('pTie'):t('pBest',{x:t('x'+e.k)})}</p>${rows(p.E,e.k)}<p class="dim">${t('pX')}</p></div>
 <div class="t card"><h2>${t('pC')}</h2>${tot?rows(p.C):`<p class="dim">${t('pNo')}</p>`}${weak?`<p>${t('pW',{x:t('c'+weak)})}</p>`:''}<p class="dim">${t('pL',{a:all.filter(i=>box(i.id)>=2).length,b:all.length})}</p></div>${nav()}`},
set(){return`<h1>${t('nSet')}</h1><div class="t card"><h2>${t('sL')}</h2>${langs()}<label class="chk"><input type="checkbox" id="vo" data-c="voice" ${auto()?'checked':''} ${canSay()?'':'disabled'}>${t('sV')}</label></div>
 <div class="t card"><h2>${t('who')}</h2><div class="seg">${S.P.map((p,i)=>`<button class="b ${i==S.cur?'on':''}" data-a="person" data-v="${i}">${esc(p.n)}</button>`).join('')}</div><div class="seg"><button class="b ${me().kid?'on':''}" data-a="pk" data-v="1">${t('kid')}</button><button class="b ${me().kid?'':'on'}" data-a="pk" data-v="">${t('adult')}</button></div><div class="seg"><button class="b" data-a="add">${t('add')}</button><button class="b" style="color:var(--red)" data-a="del">${t('del')}</button></div></div>
 <div class="t card"><h2>${t('sK')}</h2>${PREVIEW||!MIC?`<p>${t('sKn')}</p>`:`<label class="chk"><input type="checkbox" id="ki" data-c="ki" ${S.ki?'checked':''}>${t('sKt')}</label><p class="ai" role="status"></p><label class="chk"><input type="checkbox" id="kv" data-c="kv" ${S.kv===false?'':'checked'}>${t('sKv')}</label>`}<p class="dim">${t('sKx')}</p></div>
 <div class="t card"><h2>${t('sQ')}</h2><p>${t('sQx')}</p><p class="dim">TTS: Supertonic 3 (Supertone), Piper edon (Shqip). ${PREVIEW?'':'Tasmee model by Golden Quran (github.com/Golden-Quran/tasmee-engine), CC BY-SA 4.0. ONNX Runtime Web (MIT).'}</p><p class="dim">${t('teach')}</p></div>${nav()}`}};
const DEMO=()=>{const keep=me;let h='';const z={I:{}};LES.slice(0,12).forEach((l,i)=>{l.it.forEach((x,j)=>{if(i<3||(i==3&&j<2))z.I[x.id]={b:2}})});const o=S.P,c=S.cur;S.P=[z];S.cur=0;h=LES.slice(0,12).map(l=>tile(l,'div')).join('');S.P=o;S.cur=c;return h};

/* ---------- Lerntyp: gemessen, nicht gefragt ---------- */
const acc=([a,n]=[0,0])=>(a+2)/(n+3);
const weakest=()=>['h','s','r','w'].sort((a,b)=>acc(me().C[a])-acc(me().C[b]))[0];
function ev(){const E=me().E,k=['h','s','r','w'].sort((a,b)=>acc(E[b])-acc(E[a])),min=12,miss=k.reduce((s,x)=>s+Math.max(0,min-(E[x]||[0,0])[1]),0);
 if(miss)return{s:'early',n:Math.max(5,Math.ceil(miss/5)*5)};return acc(E[k[0]])-acc(E[k[1]])<.08?{s:'tie'}:{s:'best',k:k[0]}}
// Einstieg für Neues: wer bisher besser hängen blieb, kommt öfter dran, die anderen bleiben im Spiel
function lead(av){const E=me().E;let b=-1,r=av[0];for(const k of shuf(av)){const[a,n]=E[k]||[0,0],m=acc([a,n]),sd=Math.sqrt(m*(1-m)/(n+3)),x=m+sd*1.2*(Math.random()+Math.random()+Math.random()-1.5);if(x>b){b=x;r=k}}return r}
const chans=i=>i.k=='J'?['s','r','w']:['h','s','r','w'];
function chan(i,not){const a=chans(i).filter(c=>!not.includes(c)),l=a.length?a:chans(i),w=l.map(c=>1.35-acc(me().C[c]));let x=Math.random()*w.reduce((s,v)=>s+v,0);for(let j=0;j<l.length;j++)if((x-=w[j])<0)return l[j];return l[0]}

/* ---------- Übungsrunde ---------- */
function session(l){if(l.k=='S')return sura(l);const P=me(),fresh=l.it.filter(i=>box(i.id)<2),its=(fresh.length?fresh:shuf(l.it).sort((a,b)=>P.I[a.id].d-P.I[b.id].d)).slice(0,l.k=='L'?5:4),q=[],used={};
 const ask=i=>{const c=chan(i,used[i.id]||=[]);used[i.id].push(c);return{k:'q',i,c}};
 if(l.rule&&!P.R[l.id])q.push({k:'rule',l});
 const r2=[];its.forEach((i,n)=>{if(!P.I[i.id])q.push({k:'intro',i,c:lead(chans(i))});if(n%2)r2.push(i);q.push(ask(i));if(n%2)q.push(ask(its[n-1]))});
 const rest=shuf(its.flatMap((i,n)=>n%2||n==its.length-1?[i]:[]).map(ask));q.push(...rest);
 if('aiu'.includes(l.id)&&l.id.length==1)for(let n=0;n<2;n++)q.splice(q.length-n*2,0,{k:'syl',l});
 due(l).slice(0,4).forEach((id,n)=>q.splice(Math.min(q.length,3+n*3),0,ask(BYID[id])));
 shuf(its).slice(0,2).filter(i=>i.k!='J').forEach(i=>q.push({k:'say',i}));
 Q={l,q,n:0,ok:0,all:0,pts:{},total:q.length};new Set(q.filter(x=>x.i&&x.i.k!='J').map(x=>file(x.i))).forEach(whole);if(auto())whole('s/'+S.lang+'.mp3');step()}
function step(){hush();const x=Q.q[Q.n];if(!x)return finish();Q.x=x;Q.st={};app.className='task';app.innerHTML=`<div class="row"><button class="ic" data-a="quit" aria-label="${t('close')}">${I.x}</button><div class="bar"><i style="width:${Q.n/Q.q.length*100}%"></i></div></div>`+TASK[x.k](x);window.scrollTo(0,0);after(x)}
const head=(s,sub)=>`<div class="row"><div class="sp"><h2>${esc(s)}</h2>${sub?`<p style="color:var(--soft)">${esc(sub)}</p>`:''}</div><button class="ic" style="font-size:22px" data-a="instr" aria-label="${t('instr')}" ${canSay()?'':'hidden'}>${I.play}</button></div>`;
async function after(x){center();if($('canvas'))trace.init($('canvas'),x.i.c);const n=Q.n,here=()=>Q&&Q.n==n&&!Q.st.done;
 if(auto()){await wait(120);if(!here()||!await say(cardKeys(x))||!here())return}
 if((x.k=='q'&&x.c=='h')||(x.k=='intro'&&x.c!='h'&&x.i.k!='J'))if(!Q.st.heard){const ok=await snd(x.i);if(ok&&here()&&x.k=='intro'&&x.i.k=='L'&&auto())say(['T'+x.i.c])}}
function commit(){if(!Q||Q.saved)return;Q.saved=true;const P=me();for(const id in Q.pts){const r=P.I[id]||={b:0,d:0,l:'h',n:0},p=Q.pts[id];if(p>=2)r.b=Math.min(5,Math.max(2,r.b+1));else if(p<0)r.b=1;else if(r.b<1)r.b=1;else if(r.b>=2&&p<1)r.b=2;r.d=Date.now()+WAIT[r.b]*DAY-36e5*4}save()}
function finish(){commit();const l=Q.l,a=Q.ok,b=Q.all;Q=null;app.className='';setTimeout(center);app.innerHTML=`<div class="sum">${tile(l,'div')}<h1>${t('done')}</h1><p>${t('res',{a,b})}</p><button class="go" data-a="open" data-v="${(part(l)<1?l:curL()).id}">${t('next')}</button><button class="b" style="color:var(--on);border-color:var(--soft)" data-a="nav" data-v="home">${t('home')}</button></div>`}

/* Ergebnis einer Aufgabe buchen */
function score(ok,c){const x=Q.x,P=me();Q.all++;if(ok)Q.ok++;const ch=P.C[c]||=[0,0];ch[1]++;if(ok)ch[0]++;if(!x.i)return;const id=x.i.id,r=P.I[id]||={b:0,d:0,l:c,n:0};
 if(r.n<5&&r.l!=null){const e=P.E[r.l]||=[0,0];e[1]++;if(ok)e[0]++}r.n++;Q.pts[id]=(Q.pts[id]||0)+(ok?1:-1);
 if(!ok&&!x.re){const c2=chan(x.i,[c]);Q.q.splice(Math.min(Q.q.length,Q.n+3),0,{k:'q',i:x.i,c:c2,re:1})}save()}
const face=i=>i.k=='L'?`<span class="ar">${i.c}</span>`:i.k=='J'?`<span class="ar">${bare(i.w[0])}</span>`:`<span class="ar">${i.w[0]}</span>`;
const read=i=>i.k=='L'?name(i.c):i.k=='J'?[...bare(i.w[0])].map(c=>c=='ا'?'ā':c=='أ'?'ʾ':lat(c)).join(' · '):tl(i.w[0],i.end);
const ref=i=>i.k=='W'?(([s,a])=>`${t('inQ')} ${s}:${a}`)(i.w[1].split('-'))+(i.w[2]>1?', '+t('cnt',{n:i.w[2]}):''):'';
function feedback(ok,c,quiet){if(Q.st.done)return;Q.st.done=1;score(ok,c);const i=Q.x.i,d=document.createElement('div');d.className='t fb';d.setAttribute('role','status');
 d.innerHTML=`<span style="color:var(--${ok?'blue':'red'})">${ok?I.ok:I.x}</span><p><b>${t(ok?'right':'wrong')}</b>${i?`<br>${esc(read(i))}${i.k=='W'?`<br><small>${esc(ref(i))}</small>`:i.k=='L'&&!ok?`<br><small>${esc(TIP[i.c][li()])}</small>`:''}`:Q.x.ans&&!ok?`<br>${esc(Q.x.ans)}`:''}</p>${i?face(i):''}<button class="go" data-a="next">${t('next')}</button>`;app.append(d);app.style.setProperty('--fb',d.offsetHeight+'px');app.classList.add('done');center();$('.go',d).focus({preventScroll:true});if(i&&i.k!='J'&&!quiet)snd(i)}
const near=(a,b)=>{const A=new Set(bare(a)),B=bare(b);return[...B].filter(c=>A.has(c)).length-Math.abs(bare(a).length-B.length)};
function others(i,n=3){if(i.k=='L'){const f=FAM.find(f=>f.includes(i.c))||'',seen=LES.slice(0,7).filter(l=>l==i.les||l.it.some(x=>me().I[x.id])).flatMap(l=>[...l.g]),pool=[...new Set([...shuf([...f].filter(c=>seen.includes(c)||i.les.g.includes(c))),...(TWIN[i.c]&&seen.includes(TWIN[i.c])?[TWIN[i.c]]:[]),...shuf(seen),...shuf([...ALL])])].filter(c=>c!=i.c);return pool.slice(0,n).map(c=>BYID['L:'+c])}
 const key=x=>i.k=='J'?bare(x.w[0]):x.w[0],k=LES.indexOf(i.les),pool=LES.slice(8,k+1).concat(i.k=='J'?[i.les]:[]).flatMap(l=>l.it).filter(x=>x.w&&!!x.end==!!i.end&&key(x)!=key(i)),u=[];
 for(const x of shuf(pool).sort((a,b)=>near(i.w[0],b.w[0])-near(i.w[0],a.w[0])))if(!u.some(y=>key(y)==key(x))&&u.length<n+2)u.push(x);return shuf(u).slice(0,n)}
const optHTML=o=>`<div class="opts${o.length==3?' three':''}">${o.map((h,n)=>`<button class="o" data-a="opt" data-v="${n}">${h}</button>`).join('')}</div>`;
const parts=i=>`<div class="parts">${(i.k=='J'?[...bare(i.w[0])]:units(i.w[0]).map(u=>u.b+u.m)).map(u=>`<span class="ar">${u}</span>`).join('')}</div>`;
const sbtn=(a,l,v='')=>`<button class="b" data-a="${a}" data-v="${v}">${I.play}${l}</button>`;
const TASK={
rule(x){const[h,b]=RULES[x.l.rule][li()],lines=b.split('|').map(s=>esc(s).replace(/[\u0600-\u06ff]+( [\u0600-\u06ff]+)*/g,m=>`<span class="ar" style="font-size:1.6em;line-height:1.3">${m}</span>`)),hk={a:'َ',i:'ِ',u:'ُ'}[x.l.id];
 const sy=hk?`<p class="dim">${t('table')}</p><div class="grid">${[...ALL].slice(1).concat('ء').map(c=>`<button data-a="flip" data-v="${c+hk}"><span class="ar">${c+hk}</span></button>`).join('')}</div>`:'';
 const ex=x.l.k=='W'?`<div class="f">${x.l.it.slice(0,2).map(i=>`<button class="b" data-a="hear" data-v="${i.id}">${I.play}<span class="ar">${i.w[0]}</span>${esc(read(i))}</button>`).join('')}</div>`:x.l.id=='join'?`<div class="f" style="justify-content:center"><span class="ar" style="font-size:54px">ك ت ب</span><span style="font-size:30px">=</span><span class="ar" style="font-size:54px">كتب</span></div>`:'';
 return head(h)+`<div class="t info">${lines.length>1?`<ul>${lines.map(l=>`<li>${l}</li>`).join('')}</ul>`:`<p>${lines[0]}</p>`}${ex}${sy}</div><button class="go stick" data-a="ruleok">${t('next')}</button>`},
intro(x){const i=x.i,c=x.c,L=i.k=='L';let st;
 if(c=='h')st=`<div class="t stage" id="st"><button class="play" style="font-size:54px" data-a="reveal" aria-label="${t('listen')}">${I.play}</button><p>${t('tapL')}</p></div>`;
 else if(c=='s')st=L?`<div class="t stage"><span class="ar big">${i.c}</span>${famRow(i.c)}</div>`:`<div class="t stage">${parts(i)}<span class="ar word">${i.k=='J'?bare(i.w[0]):i.w[0]}</span></div>`;
 else if(c=='r')st=`<div class="t stage"><b style="font-size:34px">${esc(read(i))}</b><span class="ar ${L?'big':'word'}" style="${L?'font-size:96px':''}">${L?i.c:i.k=='J'?bare(i.w[0]):i.w[0]}</span>${L?`<p>${esc(TIP[i.c][li()])}</p>`:''}</div>`;
 else st=L?`<div class="t"><canvas></canvas></div>`:build(i,true);
 return head(t('i'+c.toUpperCase()))+st+`<div id="more" ${c=='h'?'hidden':''}>${more(i,c)}</div><button class="go stick" data-a="introok">${t('next')}</button>`},
q(x){const i=x.i,L=i.k=='L';
 if(x.c=='h'){const o=shuf([i,...others(i)]);x.o=o.map(y=>y==i);return head(t('qH'))+`<div class="t stage"><button class="play" style="font-size:54px" data-a="snd" aria-label="${t('listen')}">${I.play}</button></div>`+optHTML(o.map(face))}
 if(x.c=='s'){const o=shuf([i,...others(i)]);x.o=o.map(y=>y==i);if(L){const p=pick(JOIN(i.c)?['a','m','e']:['e']);return head(t('qSL'))+`<div class="t stage"><span class="ar big">${i.c}</span></div>`+optHTML(o.map(y=>`<span class="ar">${form(y.c,p=='a'&&!JOIN(y.c)?'e':p)}</span>`))}
  return head(t('qSW'))+`<div class="t stage">${parts(i)}</div>`+optHTML(o.map(face))}
 if(x.c=='r'){const st=`<div class="t stage"><span class="ar ${L?'big':'word'}">${L?i.c:i.k=='J'?bare(i.w[0]):i.w[0]}</span></div>`;
  if(me().kid&&i.k!='J'){const o=shuf([i,...others(i,2)]);x.o=o.map(y=>y==i);x.au=o;return head(t('qRA'))+st+optHTML(o.map(()=>`<span class="au">${I.play}</span>`))+`<button class="go" data-a="chk" disabled>${t('check')}</button>`}
  const r=read(i),f=i.k=='W'?altTl(i.w[0],i.end):others(i).map(read),o=shuf([r,...f]);x.o=o.map(y=>y==r);return head(t(L?'qRL':'qR'))+st+optHTML(o.map(esc))}
 if(L)return head(t('qWL'),t('hWL'))+`<div class="t"><canvas></canvas></div><div class="row"><button class="b t" data-a="wipe">${t('clear')}</button><span class="sp" id="tm"></span><button class="go" data-a="trc">${t('check')}</button></div>`;
 return head(t('qWW'))+build(i)},
syl(x){const cs=[...ALL].slice(1),hk=[['a','َ'],['i','ِ'],['u','ُ']].slice(0,'aiu'.indexOf(x.l.id)+1),c=pick(cs),h=pick(hk),a=lat(c)+h[0],o=new Set([a]);for(const v of shuf(['a','i','u']))if(o.size<3)o.add(lat(c)+v);o.add(lat(TWIN[c]||'ب')+h[0]);x.ans=a;const q=shuf([...o]);x.o=q.map(y=>y==a);
 return head(t('qR'))+`<div class="t stage"><span class="ar big">${c+h[1]}</span></div>`+optHTML(q.map(esc))},
say(x){const i=x.i;return head(t('qY'))+`<div class="t stage"><span class="ar ${i.k=='L'?'big':'word'}">${i.k=='L'?i.c:i.w[0]}</span></div>${voiceBox(i,'')}`}};
const famRow=c=>{const f=FAM.find(f=>f.includes(c));return f?`<p class="dim">${t('fam')}</p><div class="parts" style="gap:22px">${[...f].map(y=>`<span class="ar" style="font-size:44px;${y==c?'':'opacity:.45'}">${y}</span>`).join('')}</div>`:''};
function more(i,c){const L=i.k=='L';if(!L)return`<div class="t info"><div class="f">${c=='h'?`<span class="ar">${i.k=='J'?bare(i.w[0]):i.w[0]}</span>`:''}<b>${esc(read(i))}</b>${i.k=='J'?'':sbtn('snd',t('listen'))}</div>${i.k=='W'?`<p class="dim">${esc(ref(i))}</p>`:''}</div>`;
 const a=D.anc[i.c];return`<div class="t info"><div class="f">${c=='h'?`<span class="ar" style="font-size:84px">${i.c}</span>`:''}<b style="font-size:24px">${esc(name(i.c))}</b>${sbtn('snd',t('listen'))}</div>${c=='r'?'':`<p>${esc(TIP[i.c][li()])}</p>`}
 <div class="f"><span class="ar" style="word-spacing:.5em">${JOIN(i.c)?`${form(i.c,'a')} ${form(i.c,'m')} ${form(i.c,'e')}`:form(i.c,'e')}</span><span class="dim">${t(JOIN(i.c)?'forms':'noconn')}</span></div><button class="b" data-a="anc" data-v="${i.c}" style="justify-self:start">${I.play}<span class="ar">${a[0]}</span><span class="dim">${t('inQ')}</span></button></div>`}
/* Wort aus Buchstaben legen */
function build(i,easy){const u=i.k=='J'?[...bare(i.w[0])]:units(i.w[0]).map(x=>x.b+x.m),p=[...u];if(!easy)for(const o of others(i,4)){const z=(i.k=='J'?[...bare(o.w[0])]:units(o.w[0]).map(x=>x.b+x.m)).find(x=>!p.includes(x));if(z&&p.length<Math.max(4,u.length+1))p.push(z)}
 Q.st={u,at:0,err:0,easy};return`<div class="t stage" style="min-height:160px">${easy?`<span class="ar" style="font-size:44px;color:var(--dim)">${i.k=='J'?bare(i.w[0]):i.w[0]}</span>`:i.k=='J'?`<b style="font-size:26px">${esc(read(i))}</b>`:sbtn('snd',esc(read(i)))}<div class="slot"><span class="ar word" id="slot" style="line-height:1.5"></span></div></div><div class="tiles">${shuf(p).map(x=>`<button data-a="put" data-v="${x}"><span class="ar">${x}</span></button>`).join('')}</div>`}
/* Buchstaben nachfahren */
const trace={async init(cv,c){this.c=null;try{await document.fonts.load('100px Qalam',c)}catch(e){}if(!cv.isConnected)return;const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),W=cv.width=r.width*d|0,H=cv.height=r.height*d|0,g=cv.getContext('2d'),m=document.createElement('canvas');m.width=W;m.height=H;const k=m.getContext('2d',{willReadFrequently:true});
 let fs=H*.8;k.direction='rtl';k.textBaseline='alphabetic';const set=()=>{k.font=fs+'px Qalam'};set();let b=k.measureText(c),w=b.actualBoundingBoxLeft+b.actualBoundingBoxRight,h=b.actualBoundingBoxAscent+b.actualBoundingBoxDescent;fs*=Math.min(W*.66/w,H*.68/h);set();b=k.measureText(c);w=b.actualBoundingBoxRight+b.actualBoundingBoxLeft;h=b.actualBoundingBoxAscent+b.actualBoundingBoxDescent;
 const x=W/2-w/2+b.actualBoundingBoxLeft,y=H/2-h/2+b.actualBoundingBoxAscent;k.fillStyle='#000';k.fillText(c,x,y);const cs=getComputedStyle(cv);Object.assign(this,{cv,g,m,W,H,d,c,s:[],fails:0,pen:Math.max(16*d,Math.min(W,H)*.07),line:cs.getPropertyValue('color')});this.draw();
 const P=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*d,(e.clientY-r.top)*d]};cv.onpointerdown=e=>{if(Q.st.done)return;cv.setPointerCapture(e.pointerId);this.s.push([P(e)]);this.draw();e.preventDefault()};cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){this.s[this.s.length-1].push(P(e));this.draw()}}},
 ink(g,w){g.lineWidth=w;g.lineCap=g.lineJoin='round';for(const s of this.s){g.beginPath();g.moveTo(...s[0]);if(s.length==1)g.lineTo(s[0][0]+.1,s[0][1]);for(const p of s.slice(1))g.lineTo(...p);g.stroke()}},
 draw(){const{g,W,H,m}=this;g.clearRect(0,0,W,H);g.globalAlpha=.2;const q=document.createElement('canvas');q.width=W;q.height=H;const z=q.getContext('2d');z.drawImage(m,0,0);z.globalCompositeOperation='source-in';z.fillStyle=this.line;z.fillRect(0,0,W,H);g.drawImage(q,0,0);g.globalAlpha=1;g.strokeStyle=getComputedStyle(this.cv.parentNode).getPropertyValue('color');this.ink(g,this.pen*.62)},
 judge(){const f=200/Math.max(this.W,this.H),w=this.W*f|0,h=this.H*f|0,A=c=>{const x=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=x[i*4+3]>90;return o},mk=fn=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});fn(x);return A(c)};
 const T=mk(x=>x.drawImage(this.m,0,0,w,h)),U=mk(x=>{x.scale(f,f);this.ink(x,this.pen*1.8)}),N=mk(x=>{x.scale(f,f);this.ink(x,2/f)}),R=Math.ceil(this.pen*f*.75),near=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(T[y*w+x])for(let b=Math.max(0,y-R);b<=Math.min(h-1,y+R);b++)for(let a=Math.max(0,x-R);a<=Math.min(w-1,x+R);a++)near[b*w+a]=1;
 const seen=new Uint8Array(w*h);let cov=1;for(let s=0;s<T.length;s++)if(T[s]&&!seen[s]){let n=0,c=0;const st=[s];seen[s]=1;while(st.length){const p=st.pop();n++;c+=U[p];for(const z of[p-1,p+1,p-w,p+w])if(z>=0&&z<T.length&&T[z]&&!seen[z]){seen[z]=1;st.push(z)}}if(n>5)cov=Math.min(cov,c/n)}
 let o=0,n=0;for(let i=0;i<N.length;i++)if(N[i]){n++;if(!near[i])o++}return{cov,out:n?o/n:1}}};

/* ---------- Vorlesen, Aufnehmen, KI ---------- */
const rec={},recB={};
const voiceBox=(i,k)=>`<div class="t info" data-box="${i.id}"><div class="f">${MIC?`<button class="b" data-a="rec" data-v="${i.id}">${I.mic}${t('rec')}</button><button class="b" data-a="mine" data-v="${i.id}" ${rec[i.id]?'':'hidden'}>${I.play}${t('mine')}</button>`:''}<button class="b" data-a="hear" data-v="${i.id}">${I.play}${t('model')}</button></div><div class="ai" role="status"></div>${i.k=='S'?`<label class="chk"><input type="checkbox" id="can-${i.id}" data-c="can" data-v="${i.id}" ${box(i.id)>=2?'checked':''}>${t('can')}</label>`:`<div class="f" style="gap:8px"><span style="flex:1 0 100%">${t('self')}</span><button class="b" data-a="self" data-v="1">${t('yes')}</button><button class="b" data-a="self" data-v="">${t('no')}</button></div>`}</div>`;
let mr=null;
async function record(btn){const id=btn.dataset.v,bx=btn.closest('[data-box]'),ai=$('.ai',bx);if(mr){mr.stop();return}hush();whole('s/'+S.lang+'.mp3');let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){ai.textContent=t('micNo');return}
 const ch=[];mr=new MediaRecorder(st);mr.ondataavailable=e=>ch.push(e.data);const end=setTimeout(()=>mr&&mr.stop(),id[0]=='S'?40000:7000);btn.classList.add('on');btn.lastChild.textContent=t('stop');ai.textContent='';
 mr.onstop=async()=>{clearTimeout(end);const type=mr.mimeType;mr=null;st.getTracks().forEach(x=>x.stop());btn.classList.remove('on');btn.lastChild.textContent=t('rec');const b=new Blob(ch,{type});if(rec[id])URL.revokeObjectURL(rec[id]);rec[id]=URL.createObjectURL(b);recB[id]=b;const m=$('[data-a=mine]',bx);if(m)m.hidden=false;
  if(!ai.isConnected)return;const L=BYID[id].k=='L';if(S.ki&&!L)return judge(b,BYID[id],bx,ai);
  // Ohne Prüfung: sagen, warum, und beide Aufnahmen nacheinander abspielen
  ai.innerHTML=L?`<p>${t('aiL')}</p>`:`<p>${t('aiOff')}</p><button class="b" data-a="kion" data-v="${id}" style="justify-self:start">${t('kiOn')}</button>`;await wait(300);if(ai.isConnected&&(S.kv===false||await say(['vK']))&&await play(rec[id])){await wait(350);if(ai.isConnected&&!mr)ACT.hear(id)}};mr.start()}
function playUrl(u){hush();au.src=u;au.onended=null;au.play().catch(()=>{})}
/* Aussprachehilfe: ein Koran-Modell auf dem Gerät (pruefer.js). Keine Aufnahme verlässt das Gerät. */
let wk=null,wn=0;const wq={};
function pruefer(m,prog){if(!wk){wk=new Worker('pruefer.js');wk.onmessage=e=>{const d=e.data;if(d.p!=null){for(const k in wq)wq[k].prog&&wq[k].prog(d.p);return}const q=wq[d.id];delete wq[d.id];if(q)d.ok?q.res(d.h):q.rej(Error(d.f))};wk.onerror=()=>{for(const k in wq){wq[k].rej(Error('worker'));delete wq[k]}wk=null}}
 return new Promise((res,rej)=>{const id=++wn;wq[id]={res,rej,prog};wk.postMessage({id,...m},m.pcm?[m.pcm.buffer]:[])})}
async function pcm16(blob){const A=new(window.AudioContext||webkitAudioContext)(),b=await A.decodeAudioData(await blob.arrayBuffer());A.close();const O=new OfflineAudioContext(1,Math.ceil(b.duration*16000),16000),s=O.createBufferSource();s.buffer=b;s.connect(O.destination);s.start();return(await O.startRendering()).getChannelData(0)}
// erwartete Laute eines einzelnen Worts, in der Schreibweise des Modells
const lautsoll=(w,end)=>{let o='';const H={a:'َ',i:'ِ',u:'ُ'},G={a:'ا',i:'ۦ',u:'ۥ'},q=sounds(w,end);if(q[0]&&q[0].v)o='ء';else if(HZ.includes(units(w)[0].b))o='ء';for(const x of q)if(x.v)o+=H[x.v]+(x.l?G[x.v].repeat(2):'');else if(x.c!='-')o+=x.c;return o};
// Korrektur zum Anhören: Ansage in der Sprache der App, Buchstaben und Wörter nur aus echten Aufnahmen
const kvl={};
async function korrektur(id){const u=kvl[id],i=BYID[id];if(!u)return;if(typeof u=='string')return say([u]);const S1=i.k=='S',[s,n]=S1?i.id.slice(2).split('-').map(Number):[],nm=c=>play('n/'+c.charCodeAt(0).toString(16).padStart(4,'0')+'.mp3'),pause=async()=>{const k=tok;await wait(180);return k==tok};
 const vor=u.map((f,x)=>()=>[...(S1?[()=>say(['vW']),()=>verse(s,n,f.wort),pause]:[]),...(f.art=='C'?[()=>say(['vH']),()=>nm(f.ist),pause,()=>say(['vS']),()=>nm(f.soll),...(x?[]:[pause,()=>say(['T'+f.soll])])]:f.art=='V'?[()=>say([(f.l?'vl':'v')+f.soll])]:f.art=='L'?[()=>say(['vL'])]:[()=>say([f.art=='D'?'vD':'vX']),()=>nm(f.soll)]),pause]).flatMap(f=>f());
 for(const tu of[...vor,...(S1?[]:[()=>say(['vM']),()=>snd(i),pause]),()=>say(['vN'])])if(!await tu())return}
async function judge(blob,i,bx,ai){ai.textContent=t('aiWait');const S1=i.k=='S',sag=u=>{kvl[i.id]=u;if(S.kv!==false)korrektur(i.id)};try{const pcm=await pcm16(blob);let e=0;for(const x of pcm)e+=x*x;if(Math.sqrt(e/pcm.length)<.003){ai.textContent=t('aiUnclear');sag('vUn');return}
 const h=await pruefer({pcm},p=>{if(ai.isConnected)ai.textContent=t('kiLoad')+' '+Math.round(p*100)+' %'});if(!ai.isConnected)return;
 let soll,gr,ws;if(S1){const v=+i.id.split('-')[1];[soll,gr]=SOLL[i.les.s+':'+v];ws=i.les.v[v-1][0]}else{soll=lautsoll(i.w[0],i.end);gr=[soll.length];ws=[i.w[0]]}
 const u=Vergleich(soll,gr,h,!S1),b=$$('p button',bx);if(S1)b.forEach(x=>x.classList.remove('er'));
 if(u.unklar){ai.textContent=t('aiUnclear');sag('vUn');return}if(!u.fehler.length){ai.innerHTML=`<p class="row" style="color:var(--blue)">${I.ok}<b>${t('aiOk')}</b></p>`;sag('vOk');return}
 const zeig=f=>{const V0={a:'َ',i:'ِ',u:'ُ'},L=c=>`<b class="ar">${c}</b>`,n=c=>(PAT[c]?name(c):lat(c)),silbe=(v,l)=>L((f.nach||'ـ')+V0[v]+(l?{a:'ا',i:'ي',u:'و'}[v]:''))+' '+lat(f.nach)+(l?LONG[v]:v);
  return f.art=='C'?[t('kC'),L(f.ist)+' '+n(f.ist),L(f.soll)+' '+n(f.soll),TIP[f.soll]?esc(TIP[f.soll][li()]):'']:f.art=='V'?[t('kC'),silbe(f.ist),silbe(f.soll,f.l),'']:f.art=='L'?[t('kL'),'',silbe(f.soll,1),'']:f.art=='D'?[t('kD'),'',L(f.soll+'ّ')+' '+n(f.soll),'']:[t('kX'),'',L(f.soll||'')+' '+n(f.soll),'']};
 const ge=new Set,liste=[];for(const f of u.fehler){if(S1&&b[f.wort])b[f.wort].classList.add('er');if(liste.length<2&&!ge.has(f.wort+f.art+f.soll)){ge.add(f.wort+f.art+f.soll);liste.push(f)}}
 ai.innerHTML=liste.map(f=>{const[m,a,c,tip]=zeig(f);return`<p>${S1?`<b class="ar">${ws[f.wort]}</b><br>`:''}${m.replace('{a}',()=>a).replace('{b}',()=>c)}${tip?`<br><small>${tip}</small>`:''}</p>`}).join('')+`<button class="b" data-a="kvh" data-v="${i.id}" style="justify-self:start">${I.play}${t('kvH')}</button><p class="dim">${t('kH')}</p>`;sag(liste)}catch(e){if(ai.isConnected)ai.textContent=t('aiErr')}}

/* ---------- Suren ---------- */
function sura(l){hush();V='sura';Q=null;app.className='';const num=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
 app.innerHTML=`<div class="row"><button class="ic" data-a="nav" data-v="home" aria-label="${t('close')}">${I.x}</button><h1 class="sp">${SN[l.s]}</h1><span class="ar" style="font-size:38px;line-height:1.4">${SA[l.s]}</span></div><p style="color:var(--soft)">${t('tapw')}</p><button class="go" data-a="sall" data-v="${l.id}">${t('ply')}</button>`+
 l.v.map(([w],n)=>`<section class="t vers" data-n="${n+1}"><p class="ar">${w.map((x,j)=>`<button class="ar" data-a="sw" data-v="${l.s}-${n+1}-${j}">${x}</button>`).join(' ')} <span style="white-space:nowrap;color:var(--turq)">۝${num(n+1)}</span></p>${voiceBox(l.it[n],'')}</section>`).join('')+`<button class="b" style="color:var(--on);border-color:var(--soft)" data-a="nav" data-v="home">${t('home')}</button>`;window.scrollTo(0,0)}
async function verse(s,n,j){const[w,g]=D.S.find(x=>x[0]==s)[1][n-1],b=$$(`[data-n="${n}"] p button`),mark=k=>b.forEach((e,i)=>e.classList.toggle('hi',i==k));let r;if(j!=null){mark(j);r=await play(`v/${s}-${n}.mp3`,g[j][0],g[j][1]+60)}else r=await play(`v/${s}-${n}.mp3`,0,0,ms=>mark(g.findIndex(x=>ms>=x[0]&&ms<x[1])));b.forEach((e,i)=>{if(j==null||i==j)e.classList.remove('hi')});return r}

/* ---------- Bedienung ---------- */
const fresh=(n,k)=>({id:Date.now(),n,kid:k,I:{},C:{},E:{},R:{}});
const ACT={
nav:v=>show(v),lang(v){const n=$('#nm')&&$('#nm').value;S.lang=v;save();show(V);if(n)$('#nm').value=n},
kid(v){kid=!!v;$$('[data-a=kid]').forEach(b=>b.classList.toggle('on',!!b.dataset.v==kid))},
create(){S.P.push(fresh($('#nm').value.trim()||t(kid?'kid':'adult'),kid));S.cur=S.P.length-1;save();session(LES[0])},
add(){show('who')},swap(){S.cur=(S.cur+1)%S.P.length;save();show('home')},person(v){S.cur=+v;save();show('set')},pk(v){me().kid=!!v;save();show('set')},
del(v,b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent=t('del2');return}S.P.splice(S.cur,1);S.cur=0;save();show(S.P.length?'set':'who')},
open:v=>session(LES.find(l=>l.id==v)),quit(){commit();show('home')},next(){Q.n++;step()},
instr(){if(talk)return hush();const x=Q.x;say([...cardKeys(x),...(x.k=='intro'&&x.i.k=='L'&&!$('#more').hidden?['T'+x.i.c]:[])])},
snd(){Q.st.heard=1;snd(Q.x.i)},hear(v){BYID[v].k=='S'?verse(+v.slice(2).split('-')[0],+v.split('-')[1]):snd(BYID[v])},anc:v=>anchor(v),
flip(v,b){b.innerHTML=b.dataset.o?b.dataset.o:`<span>${esc(tl(v)||v)}</span>`;b.dataset.o=b.dataset.o?'':`<span class="ar">${v}</span>`},
ruleok(){me().R[Q.x.l.id]=1;save();ACT.next()},
introok(){const x=Q.x,r=me().I[x.i.id]||={b:0,d:0,n:0};r.l=x.c;save();ACT.next()},
async reveal(){Q.st.heard=1;const x=Q.x,ok=await snd(x.i);if(!Q||Q.x!=x)return;$('#more').hidden=false;center();if(ok&&auto()&&x.i.k=='L')say(['T'+x.i.c])},
opt(v,b){const x=Q.x;if(Q.st.done)return;if(x.au){Q.st.sel=+v;Q.st.heard=1;$$('.o').forEach(o=>o.classList.toggle('sel',o==b));$('[data-a=chk]').disabled=false;snd(x.au[v]);return}
 mark(+v);feedback(x.o[v],x.k=='syl'?'r':x.c)},
chk(v,b){b.remove();mark(Q.st.sel);feedback(Q.x.o[Q.st.sel],'r')},
put(v,b){const s=Q.st,i=Q.x.i;if(s.done||s.at>=s.u.length)return;if(v!=s.u[s.at]){s.err++;b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),500);return}s.at++;b.classList.add('used');$('#slot').textContent=s.u.slice(0,s.at).join('')+(s.at<s.u.length&&JOIN(s.u[s.at-1][0])?'\u200d':'');center();if(s.at==s.u.length){if(s.easy)i.k!='J'&&snd(i);else feedback(s.err==0,'w')}},
wipe(){trace.s=[];trace.draw();$('#tm').textContent=''},
trc(v,b){if(!trace.c||!trace.s.length)return;const j=trace.judge(),ok=j.cov>=.62&&j.out<=.25;if(ok){b.parentNode.remove();return feedback(true,'w')}if(++trace.fails>2){b.parentNode.remove();return feedback(false,'w')}$('#tm').textContent=t(j.out>.25?'tOut':'tMiss')},
self(v){const x=Q.x,r=me().I[x.i.id]||={b:0,d:0,n:0,l:'r'};Q.pts[x.i.id]=(Q.pts[x.i.id]||0)+(v?.5:-.5);save();ACT.next()},
rec:(v,b)=>record(b),kvh:v=>korrektur(v),kion(v,b){const bx=b.closest('[data-box]');hush();S.ki=true;save();judge(recB[v],BYID[v],bx,$('.ai',bx))},mine:v=>playUrl(rec[v]),
async sall(v){const l=LES.find(x=>x.id==v);for(let n=1;n<=l.v.length;n++){const e=$(`[data-n="${n}"]`);if(!e)return;e.scrollIntoView({block:'center',behavior:'smooth'});if(!await verse(l.s,n))return}},
sw(v){const[s,n,j]=v.split('-').map(Number);verse(s,n,j)}};
function mark(v){$$('.o').forEach((o,n)=>{if(Q.x.o[n])o.classList.add('ok');else if(n==v)o.classList.add('no');o.classList.remove('sel')})}
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b.dataset.v,b)});
app.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='nm')ACT.create();if(Q&&/^[1-4]$/.test(e.key)&&e.target.tagName!='INPUT'){const o=$$('.o')[e.key-1];if(o)o.click()}});
app.addEventListener('change',e=>{const c=e.target.dataset.c;if(c=='voice'){S.voice=e.target.checked;save()}if(c=='kv'){S.kv=e.target.checked;save()}if(c=='ki'){S.ki=e.target.checked;save();const o=$('.card .ai');o.textContent='';if(S.ki){const b=e.target;o.textContent=t('kiLoad');pruefer({},p=>{o.textContent=t('kiLoad')+' '+Math.round(p*100)+' %'}).then(()=>{o.textContent=t('kiDa')}).catch(()=>{S.ki=false;save();b.checked=false;o.textContent=t('kiNo')})}}if(c=='can'){const r=me().I[e.target.dataset.v]||={b:0,d:0,n:0,l:'r'};r.b=e.target.checked?2:1;save()}});
// Ton auf dem iPhone beim ersten Antippen freischalten
document.addEventListener('click',()=>{if(!au.src){au.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';au.play().catch(()=>{})}},{capture:true,once:true});
window.__test={korrektur,kvl,lautsoll,sounds,tl,altTl,name,LES,get S(){return S},set S(v){S=v},get Q(){return Q},show,session,trace,BYID,ev,lead};
try{localStorage.removeItem('kl-key')}catch(e){}   // früherer API-Schlüssel, wird nicht mehr gebraucht
const boot=d=>{const l=d&&LES.find(x=>x.id==d.l);if(S.P.length&&l)session(l);else show(S.P.length?(d&&VIEW[d.v]?d.v:'home'):'who');cloud.init()},hot=window.claude&&claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({v:V,l:Q?Q.l.id:''}));
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
// Claudes Stimme
(async()=>{let x=null;try{x=window.claude&&claude.use?await claude.use('tts'):null}catch(e){}ctts=x||null;if(x){x.onState(e=>setTalk(e.state!='idle'));
 if(x.languages)clang=await x.languages().catch(()=>null);const slot=document.getElementById('snd');if(x.soundButton){if(x.onSound)x.onSound(e=>{const was=sbOn;sbOn=e.on;speaker();if(e.on&&!was&&Q)say(cardKeys(Q.x))});sb=await x.soundButton(slot,{tone:'dark'}).catch(()=>false)}}
 document.body.classList.toggle('sb',sb);speaker();if(V=='set'&&!Q)show('set')})();
if(!PREVIEW&&(location.protocol=='https:'||location.hostname=='localhost')&&'serviceWorker'in navigator){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l);const alt=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alt&&!Q&&!mr&&V!='who')location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{})}
}
