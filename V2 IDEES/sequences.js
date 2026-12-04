/* ============================ SÉQUENCEUR ============================ */
const trk=Array.from({length:NV},()=>({tick:0,next:0,lk:null})),master={tick:0,next:0,c0:0,cyc:0};let timer=null,playing=0,auHook=null,muHook=null;
const base16=()=>60/S.bpm/4;
const listeners=[];function emit(e){for(const f of listeners)try{f(e)}catch(x){}}
function stepTrack(i,T,r){const dur=base16()*DIVS[T.div]/MULS[T.mul],len=Math.max(1,T.len),k=r.tick%len;let pos;
 if(T.mode==0)pos=k;else if(T.mode==1)pos=len-1-k;else if(T.mode==2){const per=Math.max(1,2*len-2),q=r.tick%per;pos=q<len?q:per-q;}else pos=Math.floor(R()*len);
 const pass=Math.floor(r.tick/len);let t=r.next;if(r.tick%2==1)t+=S.pat.shuf*.5*dur;
 const st=T.s[pos];emit({t,type:'pos',v:i,pos,d:dur});
 // [interface] courbes d'automation : le crochet programme les réglages des synthés dans le pas et rend les verrous des batteries
 const al=auHook?auHook(i,pos,t,dur):null,mh=muHook?muHook(i,pos):null,muted=mh==null?T.mute:mh;
 if(st.on&&!muted){const[N,Dd]=ODDS[st.odds];
  if(pass%Dd<N&&R()*100<PROBS[st.pr]){let vel=st.acc?1:.72;
   if(T.grv&&S.pat.grv>0){const g=S.pat.galgo==3?R():GROOVE[S.pat.galgo][pos%16];vel*=1-S.pat.grv*(1-g)*.8;}
   if(KIND[i]=='drum'){const lk=al?Object.assign(al,st.lk||{}):st.lk;curLock[i]=lk;const dn=stepNote(i,S.kit.v[i],st.nt||0);for(let j=0;j<st.rat;j++)drumHit(i,t+j*dur/st.rat,vel*(j?.85:1),lk,dn);}
   else{const kv=S.kit.v[i],n=stepNote(i,kv,st.nt||0);
    // locks : valeurs envoyées au début du pas, puis rétablies au pas suivant
    if(r.lk){for(const x in r.lk)post(i,{y:'p',k:x,v:getByPath(kv.p,x),t:t-.0005});r.lk=null;}
    if(st.lk){for(const x in st.lk)post(i,{y:'p',k:x,v:st.lk[x],t:t-.0004});r.lk=st.lk;}
    const gd=Math.max(.02,(st.gt||1)*dur*.92);
    for(let j=0;j<st.rat;j++){const tj=t+j*dur/st.rat;post(i,{y:'on',n,v:vel*(j?.85:1),t:tj});post(i,{y:'off',n,t:tj+(st.rat>1?dur/st.rat*.8:gd)});}
    emit({t,type:'on',v:i,n});}}}
 r.tick++;r.next+=dur;}
/* ============================ 16 SÉQUENCES ============================ */
// S.bank[k] : motif complet (pas, courbes, gamme, transposition, shuffle) ; S.slot : séquence en cours (−1 = aucune)
// Les modifications de la séquence en cours sont gardées dans son emplacement quand on change de séquence.
let pend=-1;
function bankFix(){if(!Array.isArray(S.bank)||S.bank.length!==16)S.bank=Array.from({length:16},(_,k)=>S.bank&&S.bank[k]||null);if(S.slot==null)S.slot=-1;}
function storeSlot(k){bankFix();S.bank[k]=clone(S.pat);S.slot=k;emit({type:'slot',k});}
function clearSlot(k){bankFix();S.bank[k]=null;if(S.slot===k)S.slot=-1;if(pend===k)pend=-1;emit({type:'slot',k});}
function blankFrom(p){const n=newPat();n.ton=clone(p.ton||n.ton);n.tr=p.tr|0;n.shuf=p.shuf;n.grv=p.grv;n.galgo=p.galgo;n.t.forEach((T,i)=>{const o=p.t[i];T.len=o.len;T.div=o.div;T.mul=o.mul;T.mode=o.mode;T.grv=o.grv;});return n;}
function swapPat(k){bankFix();if(S.slot>=0)S.bank[S.slot]=clone(S.pat);const src=S.bank[k]||(S.bankNew==1?blankFrom(S.pat):S.pat),np=clone(src);
 np.t.forEach((T,i)=>{T.mute=S.pat.t[i].mute;});S.pat=np;if(!S.bank[k])S.bank[k]=clone(np);S.slot=k;
 H.u=[];H.r=[];H.cur=hsnap();emit({type:'slot',k,swap:1});}
function loadSlot(k,go){bankFix();if(playing){pend=k;emit({type:'slot',k,pend:1});return;}swapPat(k);if(go)play();}
function nextBar(){const q=master.tick%16;return master.next+(q?16-q:0)*base16();}
function onCycle(t){master.cyc++;const kv=S.kit.v[4];if(kv.p.lang>0&&kv.p.loop>0&&master.cyc%kv.p.loop==0)post(4,{y:'syl',i:0,t});}
function sched(hz){hz=hz==null?ctx.currentTime+.16:hz;if(!O)postPfxCfg();
 if(pend>=0){const tb=nextBar();if(tb<hz){schedTo(tb);const k=pend;pend=-1;swapPat(k);trk.forEach(r=>{r.tick=0;r.next=tb;r.lk=null});master.c0=master.tick;master.cyc=0;emit({type:'slot',k,t:tb});}}
 schedTo(hz);}
function schedTo(hz){
 while(master.next<hz){const cyc=16*Math.ceil(Math.max(...S.pat.t.map(x=>x.len))/16);
  const mt=master.tick-master.c0;if(mt>0&&mt%cyc==0)onCycle(master.next);if(master.tick%4==0){emit({t:master.next,type:'beat'});if(!O&&METRO.mode&&(METRO.mode==1||recFlag))click(master.next,master.tick%16==0);}master.tick++;master.next+=base16();}
 S.pat.t.forEach((T,i)=>{const r=trk[i];let guard=0;while(r.next<hz&&guard++<4096)stepTrack(i,T,r);});
 if(!O){lfoAdvance(ctx.currentTime);applyCont(ctx.currentTime);}}
function begin(t0){trk.forEach(r=>{r.tick=0;r.next=t0;r.lk=null});master.tick=0;master.c0=0;master.cyc=0;master.next=t0;
 lfoAdvance(ctx.currentTime);if(S.kit.lfo.sync)lfoSt.ph=-(t0-lfoSt.t)*lfoHz();}
function prime(){for(let v=0;v<4;v++){if(LAST.has(v)||S.kit.v[v].type!='drum')continue;const T=S.pat.t[v],st=T.s.slice(0,T.len).find(x=>x.on);if(!st)continue;const kv=S.kit.v[v],P={algo:kv.algo,mode:kv.mode,nt:st.nt||0,q:S.quant};for(const k of RK)P[k]=clamp(kv.p[k]);getBuf(v,P,false);}}
async function play(){await init();if(playing)stop();prime();begin(ctx.currentTime+.08);playing=1;timer=setInterval(()=>sched(),25);sched();postClk();}
function stop(){playing=0;clearInterval(timer);timer=null;allOff();curLock.fill(null);if(pend>=0){const k=pend;pend=-1;swapPat(k);}postClk();}
// [interface] tempo et origine de la grille pour les effets calés sur le tempo (effets de jeu, LFO des inserts)
const pfxCfg=()=>Object.assign(pfxpDef(),S.kit.pfxp||{},{shuf:S.pat.shuf||0});let pfxSig='';
function postPfxCfg(){if(!G||!G.pfx)return;const c=pfxCfg(),s=JSON.stringify(c);if(G===LIVE&&s===pfxSig)return;if(G===LIVE)pfxSig=s;G.pfx.port.postMessage({y:'cfg',cf:c});}
function postClk(){if(!G||O||!ctx)return;const run=playing?1:0,t0=run?master.next-master.tick*base16():ctx.currentTime,m={y:'clk',bpm:S.bpm,t0,run,shuf:S.pat.shuf||0};
 if(G.pfx)G.pfx.port.postMessage(m);for(const V of G.V)if(V.ins)V.ins.port.postMessage(m);}
function resyncTrack(i){if(!playing)return;const T=S.pat.t[i],r=trk[i],k=DIVS[T.div]/MULS[T.mul],p=master.tick-master.c0;r.tick=Math.max(0,Math.ceil(p/k-1e-6));r.next=master.next+(r.tick*k-p)*base16();}
function setBpm(b){S.bpm=clamp(b,20,420);applyParamsSoon();postClk();}

/* ============================ TONALITÉ ============================ */
// une note racine (0 = do … 11 = si) et une gamme ; à la lecture, chaque note des pistes mélodiques est ramenée sur la gamme
const TONAL=[{n:'Majeur',s:'MAJ',i:[0,2,4,5,7,9,11]},{n:'Mineur',s:'MIN',i:[0,2,3,5,7,8,10]},{n:'Mineur harm.',s:'MIN H',i:[0,2,3,5,7,8,11]},{n:'Dorien',s:'DOR',i:[0,2,3,5,7,9,10]},
 {n:'Phrygien',s:'PHRY',i:[0,1,3,5,7,8,10]},{n:'Lydien',s:'LYD',i:[0,2,4,6,7,9,11]},{n:'Mixolydien',s:'MIXO',i:[0,2,4,5,7,9,10]},{n:'Penta maj.',s:'PENT+',i:[0,2,4,7,9]},{n:'Penta min.',s:'PENT−',i:[0,3,5,7,10]},
 {n:'Blues',s:'BLUES',i:[0,3,5,6,7,10]},{n:'Hijaz',s:'HIJAZ',i:[0,1,4,5,7,8,10]},{n:'Japonaise',s:'JAP',i:[0,1,5,7,8]},{n:'Par tons',s:'TONS',i:[0,2,4,6,8,10]},{n:'Chromatique',s:'CHROM',i:[0,1,2,3,4,5,6,7,8,9,10,11]}];
const NOTES_FR=['DO','DO♯','RÉ','MI♭','MI','FA','FA♯','SOL','LA♭','LA','SI♭','SI'];
const TON=()=>{const p=S.pat;if(!p.ton)p.ton={on:0,root:0,sc:0,drums:1};return p.ton;};
// note la plus proche dans la gamme (à égalité : la plus grave)
function snapAbs(n){const T=TON();if(!T.on)return n;const sc=(TONAL[T.sc]||TONAL[0]).i,r=T.root|0,rel=n-r,o=Math.floor(rel/12),pc=rel-o*12;
 let best=0,bd=99;for(const d of sc.concat([12]))for(const x of[d,d-12]){const dd=Math.abs(pc-x);if(dd<bd){bd=dd;best=x;}}return r+o*12+best;}
const inKey=n=>{const T=TON();if(!T.on)return true;const sc=(TONAL[T.sc]||TONAL[0]).i,pc=((n-(T.root|0))%12+12)%12;return sc.includes(pc);};
// hauteur de base d'une piste de batterie (note MIDI, avec décimales)
function drumNote(i){const kv=S.kit.v[i];if(kv.type!='drum')return 60;const A=ALG[kv.algo],[lo,hi]=A.rg||[200,2000],f=lo*Math.pow(hi/lo,kv.p.tune);return 69+12*Math.log2(f/440);}
// accorde les batteries : leur hauteur de base passe sur la note de la gamme la plus proche (à la demande, annulable)
function tuneDrums(){if(!TON().on)return;for(let i=0;i<NV;i++){const kv=S.kit.v[i];if(kv.type!='drum'||ALG[kv.algo].mul)continue;
 const A=ALG[kv.algo],[lo,hi]=A.rg||[200,2000],m=snapAbs(Math.round(drumNote(i))),f=440*Math.pow(2,(m-69)/12);kv.p.tune=clamp(Math.log(f/lo)/Math.log(hi/lo));}applyParams();}
function setTonal(o){const T=TON();Object.assign(T,o||{});T.root=((T.root|0)%12+12)%12;T.sc=clamp(T.sc|0,0,TONAL.length-1);if(T.on&&T.drums&&o&&('root' in o||'sc' in o||'on' in o||'drums' in o))tuneDrums();emit({type:'ton'});return T;}
// note jouée par un pas : piste mélodique → gamme ; batterie → décalage ramené sur la gamme à partir de sa hauteur de base
// transposition de toute la séquence (pistes 5 à 8), en demi-tons ; avec la tonalité, la note racine suit
const TR=()=>S.pat.tr|0;
function transpose(d){d=Math.round(d)|0;const v=clamp(TR()+d,-48,48),dd=v-TR();if(!dd)return v;S.pat.tr=v;const T=TON();if(T.on&&dd%12)setTonal({root:T.root+dd});emit({type:'ton'});return v;}
function stepNote(i,kv,nt){if(!TON().on)return KIND[i]=='drum'?nt:kv.root+nt+TR();
 if(KIND[i]=='drum'){if(!nt)return 0;const b=Math.round(drumNote(i));return snapAbs(b+nt)-b;}return snapAbs(kv.root+nt+TR());}

/* ============================ ALÉATOIRE ============================ */
const SCALES=[[0,3,5,7,10],[0,2,3,5,7,8,10],[0,2,4,7,9],[0,2,3,7,8]];
function applyRanges(i,r,keepBase,w){const kv=S.kit.v[i];const p=keepBase?kv.p:Object.assign(DEFS[kv.type](),{});
 for(const k in r){const x=STY.wval(r[k],k,w);if(k=='root'){kv.root=x;continue;}setByPath(p,k,x);}kv.p=p;}
function styles(i){const md=modOf(S.kit.v[i].type);if(md)return{styles:Object.keys(md.styles||{}).map(k=>({id:k,n:md.styles[k].n}))};const t=KIND[i];const m=t=='drum'?STY.DRUM:t=='voix'?STY.VSTY:t=='animal'?STY.ASTY:t=='nappe'?STY.NSTY:STY.FSTY;
 const o=Object.keys(m).map(k=>({id:k,n:m[k].n}));return t=='drum'?{styles:o,caracteres:Object.keys(STY.CHAR).map(k=>({id:k,n:STY.CHAR[k].n}))}:{styles:o};}
// style : clé du style (vide = un style au hasard) · w : élargissement des plages (1 = le style tel quel, 2+ = très varié mais reconnaissable)
function randStyle(i,style,ch,w){const kv=S.kit.v[i],t=kv.type;w=w||1.35;
 const md=modOf(t);if(md){if(md.random){const ks=Object.keys(md.styles||{});md.random(kv,style&&md.styles&&md.styles[style]?style:(ks.length?pick(ks):''),w,R);}pushParams(i);emit({type:'kit',v:i});return kv;}
 if(t=='drum'){STY.genDrum(kv,style,ch,ALG,w);applyParams();emit({type:'kit',v:i});return kv;}
 const M=t=='voix'?STY.VSTY:t=='animal'?STY.ASTY:t=='nappe'?STY.NSTY:STY.FSTY;if(!M[style])style=pick(Object.keys(M));
 if(t=='voix'){const s=STY.VSTY[style];applyRanges(i,s.r,false,w);
  if(kv.p.lang>0&&kv.p.lyric==0){const W=STY.WORDS[kv.p.lang];kv.p.text=Array.from({length:2+R()*3|0},()=>pick(W)).join(' ');}}
 else if(t=='animal'){const s=STY.ASTY[style],name=pick(s.pre);presetAnimal(i,name,true);
  const p=kv.p,j=(s.j||.25)*w;for(const k of['press','chaos','sweep','cap','touch','couple','q','detune','buzz','drift','dopplr','mouth','rough','air'])if(typeof p[k]=='number')p[k]=k=='sweep'||k=='hyst'?clamp(p[k]+(R()*2-1)*j*.4,-1,1):clamp(p[k]+(R()*2-1)*j*.3);
  p.rate*=Math.pow(2,(R()*2-1)*j);p.size=Math.round(p.size+(R()*2-1)*j*8);if(p.mode==0)p.fm=clamp(p.fm+(R()*2-1)*j*10,0,100);kv.style=style;}
 else if(t=='nappe'){const s=STY.NSTY[style];applyRanges(i,s.r,false,w);if(w>1.6){kv.p.chord=R()*15|0;kv.p.inv=R()*3|0;if(R()<.4)kv.p.spread=R();}}
 else{const s=STY.FSTY[style];const o=s.f();kv.p=Object.assign(DEFS.fm(),o);kv.p.ops=o.ops;if(s.root)kv.root=s.root;
  if(w>1.1){const f=w-1;for(const q of kv.p.ops){q.lvl=clamp(q.lvl*rr(1-.45*f,1+.45*f));q.d=Math.max(.01,q.d*Math.pow(2,(R()*2-1)*f*1.2));q.r=Math.max(.01,q.r*Math.pow(2,(R()*2-1)*f));q.det=clamp((q.det||0)+(R()*2-1)*6*f,-20,20);
   if(R()<.25*f)q.ratio=pick([.5,1,2,3,4,5,7,1.41,2.76,3.5]);if(R()<.2*f)q.fb=clamp((q.fb||0)+R()*.5);}kv.p.ops[0].lvl=Math.max(.6,kv.p.ops[0].lvl);kv.p.bright=clamp(rr(.7,1.4),.5,1.5);}}
 kv.style=style||'';pushParams(i);emit({type:'kit',v:i});return kv;}
function randFull(i,style,ch){const kv=S.kit.v[i],t=kv.type;
 if(modOf(t)){const md=modOf(t);if(md.random)md.random(kv,style||'',2.3,R);pushParams(i);emit({type:'kit',v:i});return kv;}
 if(t=='drum'){const fam=ALG[kv.algo].fam,st=style||(STY.DRUM[kv.style]?kv.style:STY.DRUM[fam]?fam:'');
  if(st)return randStyle(i,st,ch||(R()<.45?pick(Object.keys(STY.CHAR)):''),2.3);return randStyle(i,null,ch);}
 const M=t=='voix'?STY.VSTY:t=='animal'?STY.ASTY:t=='nappe'?STY.NSTY:STY.FSTY,st=style||(M[kv.style]?kv.style:'');
 if(st)return randStyle(i,st,null,2.3);
 const p=DEFS[t]();const u=(a,b)=>rr(a,b);
 if(t=='voix')Object.assign(p,{vowel:R(),vowel2:R(),talk:R(),shift:u(-1,1),buzz:R(),breath:R()*.8,reso:R(),rand:R(),lang:R()<.4?1+(R()*3|0):0,lyric:R()<.3?1+(R()*8|0):0,artic:R(),cons:R(),vmode:R()*4|0,uniN:2+(R()*4|0),uniDet:u(4,25),glide:R()<.4?u(0,.2):0,atk:u(.005,.3),rel:u(.1,1)});
 else if(t=='animal')Object.assign(p,{mode:R()*5|0,press:u(.4,1),chaos:R()*.6,size:Math.round(u(-12,12)),sweep:u(-1,1),rate:.05*Math.pow(800,R()),group:R()*14|0,temp:u(10,35),touch:R()*.5,couple:R()*.6,cap:R(),hyst:u(-1,1),fm:u(0,50),cgroup:R()<.4?R():0,click:R(),q:R(),detune:R()*.6,buzz:R(),drift:R(),dopplr:R(),mouth:R(),rough:R(),air:R()*.7});
 else if(t=='nappe')Object.assign(p,{eng:R()*4|0,chord:R()*15|0,inv:R()*3|0,spread:R()<.3?R():0,uni:1+(R()*8|0),det:u(0,35),width:R(),sub:R()<.4?R():0,mid:R()*.5,tex:R(),evo:R(),evoAmt:R(),fbreath:R()*.7,chorus:R()*.7,atk:u(.01,1.5),rel:u(.2,2.5),cut:200*Math.pow(70,R()),res:R()*.6,envAmt:u(-.3,.6),ftype:R()<.75?0:pick([1,2,5,6])});
 else{Object.assign(p,{alg:R()*8|0,bright:u(.5,1.5),ks:R()*.6});p.ops=p.ops.map(o=>op({ratio:pick([.5,1,1,2,3,4,5,7,1.41,2.76]),det:u(-10,10),lvl:u(.1,.9),a:R()<.8?.001:u(.01,.5),d:u(.05,2),s:R()*.8,r:u(.05,1),fb:R()<.4?R()*.7:0,vel:R()*.8,wave:R()<.7?0:R()*4|0}));p.ops[0].lvl=u(.7,1);}
 kv.p=p;kv.style='';pushParams(i);emit({type:'kit',v:i});return kv;}
// [interface] son tiré au hasard dans le style, rendu sans toucher la piste ni l'historique (son B du morphing)
function randClone(i,style,ch){const keep=clone(S.kit.v[i]);randStyle(i,style||S.kit.v[i].style||null,ch,1.7);const out=clone(S.kit.v[i]);S.kit.v[i]=keep;pushParams(i);applyParams();return out;}
function randKit(group,style,ch){const lo=group==1?4:0,hi=group==1?8:group==0?4:8;for(let i=lo;i<hi;i++)style?randStyle(i,style,ch):randFull(i);}
// motif aléatoire : chaque tirage choisit un caractère (grille, euclidien, épars, dense, cassé) et une densité très variable,
// pour que deux tirages ne se ressemblent pas ; les notes viennent de la gamme choisie (ou d'une gamme au hasard)
const FEEL=['grille','grille','euclide','epars','dense','casse'];
function euclid(k,n,rot){const a=[];for(let j=0;j<n;j++)a.push((Math.floor((j+1)*k/n)-Math.floor(j*k/n))?1:0);return a.map((_,j)=>a[((j+rot)%n+n)%n]);}
function tonalScale(){const T=TON();return T.on?(TONAL[T.sc]||TONAL[0]).i.slice():null;}
function genTrack(v,sc,dens,feel,genre){const T=S.pat.t[v];sc=sc||tonalScale()||pick(SCALES);dens=dens==null?rr(.4,1.6):dens;feel=feel||pick(FEEL);genre=genre||pick(GENRES);
 T.s=Array.from({length:64},newStep);const len=T.len,nt=k=>sc[((k%sc.length)+sc.length)%sc.length]+12*Math.floor(k/sc.length);
 const E=feel=='euclide'?euclid(Math.max(1,Math.round(len*rr(.12,v==3?.75:.5))),len,R()*len|0):null;
 const mot=Array.from({length:4},()=>R()*sc.length*1.6|0);// petite cellule mélodique répétée et variée
 const D=feel=='epars'?dens*.45:feel=='dense'?dens*1.7:feel=='casse'?dens*1.1:dens;
 for(let j=0;j<len;j++){const q=j%16,beat=q%4==0,e8=q%2==0,st=T.s[j];let p=0;
  if(E)p=E[j]?1:0;
  else switch(v){
   case 0:p=genre=='quatre'?(beat?1:q==14?.25:.06):genre=='casse'?([0,10].includes(q)?1:[3,6,11,14].includes(q)?.35:.06):genre=='lent'?(q==0?1:q==11?.6:.05):(q==0?1:beat?.5:e8?.2:.12);break;
   case 1:p=beat?.12:e8?.22:.18;break;
   case 2:p=genre=='lent'?(q==8?1:.05):(q==4||q==12)?.95:(q==14||q==7||q==9||q==15)?.25:.06;break;
   case 3:p=genre=='lent'?(e8?.6:.25):e8?.85:.5;break;
   case 4:p=beat?.25:.12;break;case 5:p=beat?.55:e8?.38:.28;break;case 6:p=beat?.1:.06;break;
   case 7:p=q==0?(j%32==0?1:.6):q==8?.18:0;break;}
  if(feel=='casse'&&R()<.25)p=1-p;
  if(R()>=Math.min(1,p*(E?1:D)))continue;st.on=1;
  if(v==0)st.acc=q==0&&R()<.6?1:0;
  else if(v==2){st.acc=(q==4||q==12)?1:0;st.pr=(q==4||q==12)?0:(R()<.5?2:0);st.rat=R()<.1?2:1;}
  else if(v==3){st.acc=q%4==2&&R()<.6?1:0;st.rat=R()<.12?pick([2,3,4]):1;st.pr=!e8&&R()<.35?pick([1,2]):0;}
  else if(v==1){st.nt=pick([0,0,3,5,7,-5,12]);st.rat=R()<.08?2:1;}
  else if(v==4){st.nt=nt(R()<.6?mot[j%4]:R()*sc.length*1.5|0);st.pr=R()<.3?2:0;st.gt=pick([1,1,2,3]);}
  else if(v==5){st.nt=nt(R()<.55?mot[(j>>1)%4]:R()*sc.length*1.3|0)+(R()<.15?-12:R()<.12?12:0);st.acc=beat&&R()<.5?1:0;st.gt=pick([.5,.8,1,2]);}
  else if(v==6){st.pr=R()<.5?2:0;st.gt=pick([1,2,4]);st.nt=R()<.4?nt(R()*sc.length|0):0;}
  else if(v==7){st.nt=pick([0,0,sc[2]||5,sc[3]||7,-(12-(sc[sc.length-1]||10))]);st.gt=q==0?pick([7.5,15.5]):3.5;}}
 if(!T.s.slice(0,len).some(x=>x.on)){const j=v==2&&len>4?4:v==6||v==4?(len>8?8:0):0;T.s[j].on=1;}}
const GENRES=['droit','quatre','casse','lent'];
const POLY=[16,16,16,12,8,6,5,7,10,32,24];
function genAll(poly,grp){const sc=tonalScale()||pick(SCALES),d=rr(.45,1.5),ge=pick(GENRES),fe=R()<.3?'euclide':null;for(let v=0;v<NV;v++){if(grp!=null&&Math.floor(v/4)!=grp)continue;const T=S.pat.t[v];if(poly)T.len=v==0?16:pick(POLY);genTrack(v,sc,d*rr(.65,1.4),fe||(R()<.6?'grille':pick(FEEL)),ge);T.mute=0;}if(poly)for(let i=0;i<NV;i++)resyncTrack(i);}
function doubleSeq(){for(let v=0;v<NV;v++){const T=S.pat.t[v],L=T.len;if(L>=64)continue;const nl=Math.min(64,L*2);for(let j=L;j<nl;j++)T.s[j]=clone(T.s[j-L]);
 if(T.au)for(const id in T.au){const a=T.au[id],q=a.length/64;for(let j=L*q;j<nl*q;j++)a[j]=a[j-L*q];}T.len=nl;}for(let i=0;i<NV;i++)resyncTrack(i);}
function clearAll(){for(let v=0;v<NV;v++)S.pat.t[v].s=Array.from({length:64},newStep);}

/* ============================ PRESETS ============================ */
function presetAnimal(i,name,noPush){const kv=S.kit.v[i],pr=STY.APRE[name];if(!pr||kv.type!='animal')return false;const p=DEFS.animal();for(const k in pr){if(k=='root')kv.root=pr.root;else p[k]=pr[k];}kv.p=p;kv.preset=name;if(!noPush)pushParams(i);return true;}
function presetVoix(i,name){const kv=S.kit.v[i],pr=STY.VPRE[name];if(!pr||kv.type!='voix')return false;kv.p=Object.assign(DEFS.voix(),pr);kv.preset=name;pushParams(i);return true;}
function presets(kind){const m=modOf(kind);if(m)return Object.keys(m.presets||{});return kind=='animal'?Object.keys(STY.APRE):kind=='voix'?Object.keys(STY.VPRE):[];}
function presetModule(i,name){const kv=S.kit.v[i],m=modOf(kv.type),pr=m&&m.presets&&m.presets[name];if(!pr)return false;Object.assign(kv.p,clone(pr));kv.preset=name;pushParams(i);emit({type:'kit',v:i});return true;}

/* ============================ MIDI ============================ */
const midi={acc:null,status:'MIDI inactif',inputs:[],log:null,learn:null,
 async enable(){if(!navigator.requestMIDIAccess){midi.status='Web MIDI indisponible ici (Chrome, Edge, Opera : oui · Safari, iPad, iPhone : non)';return false;}
  try{midi.acc=await navigator.requestMIDIAccess({sysex:false});}catch(e){midi.status='Accès MIDI refusé ('+(e&&e.name||e)+')';return false;}
  midi.acc.onstatechange=midi.bind;midi.bind();midi.status='MIDI actif';return true},
 bind(){if(!midi.acc)return;midi.inputs=[];midi.acc.inputs.forEach(inp=>{inp.onmidimessage=e=>midi.on(e.data,inp.name);midi.inputs.push(inp.name);});if(midi.log)midi.log('Entrées : '+(midi.inputs.join(', ')||'aucune'));},
 // routage : canal 10 = batterie GM ; mode 0 (Omni) → piste cible ; mode 1 → canal n = piste n
 route(ch,note){const M=S.midi;if(ch==M.drumCh&&NOTEMAP[note]!=null)return{i:NOTEMAP[note],gm:1};if(M.mode==1&&ch>=1&&ch<=NV)return{i:ch-1};return{i:M.target};},
 on(d,src){const st=d[0]&0xF0,ch=(d[0]&15)+1;if(midi.log)midi.log(`${src} · ch${ch} · ${[...d].map(x=>x.toString(16).padStart(2,'0')).join(' ')}`);
  if(!ctx)return;if(ctx.state!='running')ctx.resume();
  if(st==0x90&&d[2]>0){const r=midi.route(ch,d[1]),vel=Math.pow(d[2]/127,S.midi.vcurve);
   if(r.gm){if(KIND[r.i]=='drum')drumHit(r.i,ctx.currentTime,vel,null,0);else noteOn(r.i,S.kit.v[r.i].root,vel);}else noteOn(r.i,d[1],vel);return;}
  if(st==0x80||(st==0x90&&d[2]==0)){const r=midi.route(ch,d[1]);if(!r.gm)noteOff(r.i,d[1]);else if(KIND[r.i]!='drum')noteOff(r.i,S.kit.v[r.i].root);return;}
  const r=midi.route(ch,-1),i=r.i,kv=S.kit.v[i];
  if(st==0xE0){const v=((d[2]<<7)|d[1])/8192-1;post(i,{y:'pb',v:v*S.midi.pbr});return;}
  if(st==0xB0){const c=d[1],x=d[2]/127;
   if(midi.learn){midi.learn(c,x);return;}
   if(c==1)post(i,{y:'mw',v:x});else if(c==64)post(i,{y:'sus',v:x>=.5?1:0});
   else if(c==7){if(kv.type=='drum')setParam(i,'level',x);else setParam(i,'mix.level',x);}
   else if(c==74){if(kv.type=='drum')setParam(i,'cutoff',x);else setParam(i,'cut',20*Math.pow(1000,x));}
   else if(c==71){if(kv.type!='drum')setParam(i,'res',x*.95);}
   else if(c==120||c==123)allOff();}}};

/* ============================ [interface] MÉTRONOME ============================ */
// mode 0 = arrêt, 1 = toujours, 2 = pendant l'enregistrement ; clic direct vers la sortie (ni effets ni export WAV), accent sur le 1er temps
const METRO={mode:0,vol:.6};let recFlag=0,CLK=null;
function clickBufs(){const mk=(f,len)=>{const n=Math.round(SR*len),b=ctx.createBuffer(1,n,SR),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/SR;d[i]=Math.sin(2*Math.PI*f*t)*Math.exp(-t*90)*(i<24?i/24:1);}return b;};CLK=[mk(1200,.05),mk(2100,.06)];}
function click(t,acc){if(!ctx||!ctx.destination)return;if(!CLK)clickBufs();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=CLK[acc?1:0];g.gain.value=METRO.vol*(acc?1:.7)*.8;s.connect(g);g.connect(ctx.destination);s.start(t);s.onended=()=>{s.disconnect();g.disconnect();};}

/* ============================ [interface] EFFETS DE JEU ============================ */
const PFXN=['CRUSH','PITCH','REVERB','STUTTER','FILTER','REVERSE','DIRTY','COMPRESSOR','COMB','RING','CUTTER','TALKBOX','VIBROFLANGE','DUB','TEMPO DELAY','GATE'];
const PFX={on:Array(16).fill(0),x:Array(16).fill(.5)};
function pfxSet(k,on,x){k=k|0;if(k<0||k>15)return;const m={y:'fx',k};if(x!=null){PFX.x[k]=clamp(x);m.x=PFX.x[k];}if(on!=null){PFX.on[k]=on?1:0;m.on=PFX.on[k];}
 if(G&&G.pfx&&!O)G.pfx.port.postMessage(m);emit({type:'pfx',k});}
function pfxKill(){PFX.on.fill(0);if(G&&G.pfx&&!O)G.pfx.port.postMessage({y:'kill'});emit({type:'pfx',k:-1});}
/* ============================ [interface] APERÇU D'UN SON (portrait pour l'écran d'édition) ============================ */
// batterie : rendu direct du coup ; synthés : une note de 0,7 s rendue hors ligne (n'interrompt pas la lecture)
// [stabilité] le code du worklet tourne aussi dans un Worker (compilé une seule fois) : un aperçu ne crée plus de contexte audio hors ligne,
// qui prenait le processeur au son en direct, et le rendu d'un coup de batterie ne bloque plus l'écran
let PVW=null,PVN=0;const PVQ=new Map();
function pvWorker(){if(PVW!==null)return PVW;PVW=false;
 try{if(typeof Worker=='undefined'||typeof Blob=='undefined')return PVW;
  const src='const D=('+TB_DRUM_DSP.toString()+')();const WS='+JSON.stringify(wkSrc())+';const REGS={};\n'+
   'function reg(sr){if(REGS[sr])return REGS[sr];self.sampleRate=sr;self.currentTime=0;self.currentFrame=0;'+
   'self.AudioWorkletProcessor=class{constructor(){this.port={postMessage(){},onmessage:null};}};const R={};self.registerProcessor=(n,c)=>{R[n]=c;};(0,eval)(WS);return REGS[sr]=R;}\n'+
   'function synth(d){const R=reg(d.sr),P=new R["tb-synth"]({processorOptions:{kind:d.kind,params:d.params,events:d.events}}),n=Math.ceil(d.sec*d.sr),o=new Float32Array(n),L=new Float32Array(128),Rr=new Float32Array(128),outs=[[L,Rr]],ins=[[]];'+
   'for(let i=0;i<n;i+=128){self.sampleRate=d.sr;self.currentTime=i/d.sr;self.currentFrame=i;L.fill(0);Rr.fill(0);P.process(ins,outs,{});const m=Math.min(128,n-i);for(let k=0;k<m;k++)o[i+k]=(L[k]+Rr[k])*.5;}return o;}\n'+
   'onmessage=e=>{const d=e.data;try{const o=d.y=="drum"?D.render(d.P,d.sr):synth(d);postMessage({id:d.id,o,sr:d.sr},[o.buffer]);}catch(err){postMessage({id:d.id,err:String(err&&err.message||err)});}};';
  const w=new Worker(URL.createObjectURL(new Blob([src],{type:'application/javascript'})));
  w.onmessage=e=>{const d=e.data,q=PVQ.get(d.id);if(!q)return;PVQ.delete(d.id);if(d.err){console.warn('aperçu (Worker) : '+d.err);PVW=false;q.fb();}else q.res({d:d.o,sr:d.sr});};
  w.onerror=e=>{PVW=false;for(const q of PVQ.values())q.fb();PVQ.clear();};PVW=w;}catch(e){PVW=false;}return PVW;}
async function preview(i,o={}){const kv=S.kit.v[i],sr=o.sr||22050,sec=o.sec||.7,pl=playerOf(i);
 if(pl&&pl.preview)return pl.preview(i,{sr,sec},API);
 const w=pvWorker();if(w){const nt=o.note||kv.root,id=++PVN,m=kv.type=='drum'?{id,y:'drum',sr,P:Object.assign({algo:kv.algo,mode:kv.mode,nt:0,q:S.quant},Object.fromEntries(RK.map(k=>[k,clamp(kv.p[k])])))}:
  {id,y:'synth',sr,sec,kind:kv.type,params:clone(kv.p),events:[{y:'on',n:nt,v:.85,t:0},{y:'off',n:nt,t:sec*.62}]};
  return new Promise((res,rej)=>{PVQ.set(id,{res,fb:()=>previewOld(i,{sr,sec,note:o.note}).then(res,rej)});w.postMessage(m);});}
 return previewOld(i,o);}
async function previewOld(i,o={}){const kv=S.kit.v[i],sr=o.sr||22050,sec=o.sec||.7;
 if(kv.type=='drum'){const P={algo:kv.algo,mode:kv.mode,nt:0,q:S.quant};for(const k of RK)P[k]=clamp(kv.p[k]);return{d:DSP.render(P,sr),sr};}
 const c=new OfflineAudioContext(1,Math.ceil(sec*sr),sr);await loadWorklet(c);const nt=o.note||kv.root;
 const nd=new AudioWorkletNode(c,'tb-synth',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{kind:kv.type,params:clone(kv.p),events:[{y:'on',n:nt,v:.85,t:0},{y:'off',n:nt,t:sec*.62}]}});
 nd.connect(c.destination);const b=await c.startRendering();return{d:b.getChannelData(0),sr};}
// morphing : réglages appliqués sans entrée d'historique (le geste se valide à la fin)
function morphSet(i,o){const kv=S.kit.v[i];if(!o||o.type!==kv.type)return;
 if(kv.type=='drum'){for(const k of['algo','mode','filt'])if(o[k]!=null)kv[k]=o[k];Object.assign(kv.p,o.p);}
 else{kv.p=o.p;if(o.mix)Object.assign(kv.mix,o.mix);if(o.root!=null)kv.root=o.root;pushParams(i);}
 if(o.fx)kv.fx=Object.assign(kv.fx||fxDef(),o.fx);applyParamsSoon();}
function hasNotes(i){const T=S.pat.t[i];for(let k=0;k<T.len;k++)if(T.s[k].on)return true;return false;}

/* ============================ RENDU HORS LIGNE + WAV ============================ */
// TB.render(secondes, {pattern:true|false, fn:(api)=>{...}, sr}) → AudioBuffer. Aucun besoin d'interface.
async function render(sec,opt={}){const sr=opt.sr||48000,c=new OfflineAudioContext(2,Math.ceil(sec*sr),sr);await loadWorklet(c);
 const prevG=G,prevPlaying=playing,saveT=trk.map(r=>({...r})),saveM={...master},saveL={...lfoSt};
 const g=buildGraph(c);use(g);O={ev:Array.from({length:NV},()=>[])};lfoSt.t=0;lfoSt.ph=0;
 try{applyParams();
  if(opt.pattern){begin(.05);playing=1;sched(sec);playing=prevPlaying;}
  if(opt.fn)opt.fn({noteOn:(i,n,v,t)=>noteOn(i,n,v,t),noteOff:(i,n,t)=>noteOff(i,n,t),hit:(i,t,v=1,nt=0)=>drumHit(i,t,v,null,nt),setParam:(i,k,v,t)=>setParam(i,k,v,t),post:(i,m)=>post(i,m)});
  for(let i=0;i<NV;i++)if(KIND[i]!='drum'&&!playerOf(i)){const ev=O.ev[i].slice().sort((a,b)=>a.t-b.t);mkNode(i,ev);}
  O=null;const buf=await c.startRendering();return buf;}
 finally{O=null;if(prevG)use(prevG);else{G=null;ctx=null;}trk.forEach((r,i)=>Object.assign(r,saveT[i]));Object.assign(master,saveM);Object.assign(lfoSt,saveL);}}
function wav(buf){const ch=buf.numberOfChannels,n=buf.length,sr=buf.sampleRate,b=new ArrayBuffer(44+n*ch*2),v=new DataView(b);let o=0;
 const w=s=>{for(let i=0;i<s.length;i++)v.setUint8(o++,s.charCodeAt(i));},u32=x=>{v.setUint32(o,x,true);o+=4;},u16=x=>{v.setUint16(o,x,true);o+=2;};
 w('RIFF');u32(36+n*ch*2);w('WAVE');w('fmt ');u32(16);u16(1);u16(ch);u32(sr);u32(sr*ch*2);u16(ch*2);u16(16);w('data');u32(n*ch*2);
 const D=[...Array(ch)].map((_,k)=>buf.getChannelData(k));for(let i=0;i<n;i++)for(let k=0;k<ch;k++){const x=Math.max(-1,Math.min(1,D[k][i]));v.setInt16(o,x<0?x*32768:x*32767,true);o+=2;}
 return new Blob([b],{type:'audio/wav'});}
function meter(){if(!G)return-120;const a=new Float32Array(G.an.fftSize);G.an.getFloatTimeDomainData(a);let s=0;for(const x of a)s+=x*x;return 10*Math.log10(s/a.length+1e-12);}
// [interface] analyse par piste : forme d'onde et niveau (dB) de la piste i
const SCB=new Float32Array(2048);
function scope(i,arr){if(!G||!G.V[i].scp)return null;const a=arr||SCB;G.V[i].scp.getFloatTimeDomainData(a);return a;}
function level(i){const a=scope(i);if(!a)return-120;let s=0;for(let k=0;k<a.length;k++)s+=a[k]*a[k];return 10*Math.log10(s/a.length+1e-12);}
// [interface] commande directe d'une piste synthé : 'pb' (demi-tons), 'mw' (0..1), 'sus' (0/1), 'all'
function ctl(i,y,v){if(KIND[i]=='drum')return;post(i,{y,v});}
function stats(buf){let pk=0,s2=0,nan=0,n=0;for(let k=0;k<buf.numberOfChannels;k++){const d=buf.getChannelData(k);for(let i=0;i<d.length;i++){const x=d[i];if(x!==x){nan++;continue;}const a=Math.abs(x);if(a>pk)pk=a;s2+=x*x;n++;}}
 return{peak:+pk.toFixed(3),rmsDb:+(10*Math.log10(s2/Math.max(1,n)+1e-12)).toFixed(1),nan};}

/* ============================ SAUVEGARDE ============================ */
const KEY='tambour5.v1';
function toJSON(){bankFix();return JSON.stringify({format:'tambour5',version:1,bpm:S.bpm,quant:S.quant,kit:S.kit,pat:S.pat,midi:S.midi,bank:S.bank,slot:S.slot,bankNew:S.bankNew|0});}
function load(str){const j=typeof str=='string'?JSON.parse(str):str;if(!j||!j.kit||!j.pat)throw new Error('Fichier invalide');S.bpm=j.bpm||120;S.quant=j.quant||0;S.kit=fixKit(j.kit);S.pat=j.pat;S.bank=j.bank||null;S.slot=j.slot==null?-1:j.slot;S.bankNew=j.bankNew|0;bankFix();pend=-1;if(j.midi)S.midi=Object.assign(S.midi,j.midi);pushAllParams();applyParams();commit();}
function save(){try{localStorage.setItem(KEY,toJSON());return true;}catch(e){return false;}
}
function restoreLocal(){try{const s=localStorage.getItem(KEY);if(s){load(s);return true;}}catch(e){}return false;}

// [modules] ce que voit un module « player » : contexte et graphe en cours (direct ou rendu hors ligne), état, signal des notes
const API={get ctx(){return ctx},get G(){return G},get S(){return S},get O(){return !!O},emit,clamp,get playing(){return playing}};
syncKinds();commit();
return{get S(){return S},get ctx(){return ctx},get playing(){return playing},NAMES,KIND,ALGOS:ALG,FTYPES,GROUPS,AMODES,CHORDS_N:['Unisson','Octave','Quinte','Majeur','Mineur','Sus2','Sus4','7','Maj7','m7','9','m9','add9','Quartes','Quinte+oct'],
 init,play,stop,setBpm,noteOn,noteOff,allOff,hit:(i,vel=1,nt=0,t)=>{if(ctx)drumHit(i,t==null?ctx.currentTime:t,vel,null,nt);},
 setParam,getParam,setFx,labels,styles,on:f=>listeners.push(f),
 random:{clone:randClone,style:(i,s,c)=>act(()=>randStyle(i,s,c)),full:(i,s,c)=>act(()=>randFull(i,s,c)),kit:(g,s,c)=>act(()=>randKit(g,s,c)),pattern:(i)=>act(()=>genTrack(i)),all:(poly,g)=>act(()=>genAll(poly,g))},
 preset:{animal:(i,n)=>act(()=>presetAnimal(i,n)),voix:(i,n)=>act(()=>presetVoix(i,n)),module:(i,n)=>act(()=>presetModule(i,n)),list:presets},
 seq:{double:()=>act(doubleSeq),clear:()=>act(clearAll),resync:resyncTrack,newStep,demo:()=>act(()=>{S.pat=demoPat();})},
 tonal:{SCALES:TONAL,NOTES:NOTES_FR,get:()=>TON(),set:o=>act(()=>setTonal(o)),snap:snapAbs,inKey,tuneDrums:()=>act(tuneDrums),stepNote:(i,nt)=>stepNote(i,S.kit.v[i],nt)},
 latency:{get:latPref,set:setLatPref},
 transpose:{get:TR,by:d=>act(()=>transpose(d)),reset:()=>act(()=>transpose(-TR()))},
 bank:{get list(){bankFix();return S.bank},get slot(){return S.slot},get pending(){return pend},store:k=>{storeSlot(k);save();},load:(k,go)=>{loadSlot(k,go);save();},clear:k=>{clearSlot(k);save();},nextBar:()=>playing?nextBar():null},
 voice:{get:i=>clone(S.kit.v[i]),set:(i,o)=>act(()=>{const kv=S.kit.v[i];if(!o||(o.type!==kv.type&&!typesOf(i).some(x=>x.id===o.type)))return false;S.kit.v[i]=clone(o);S.kit.v[i].fx=Object.assign(fxDef(),o.fx||{});syncKinds();pushParams(i);applyParams();emit({type:'kit',v:i});return true;})},
 types:typesOf,setType:(i,t)=>act(()=>setType(i,t)),modules:MODS,
 setAutoHook:f=>{auHook=f;},setMuteHook:f=>{muHook=f;},
 metro:{set:o=>{if(o.mode!=null)METRO.mode=o.mode|0;if(o.vol!=null)METRO.vol=clamp(o.vol);},get:()=>({mode:METRO.mode,vol:METRO.vol}),rec:b=>{recFlag=b?1:0;},test:()=>click(ctx?ctx.currentTime+.02:0,true)},RK,FXDEF,
 pfx:{names:PFXN,set:pfxSet,kill:pfxKill,get on(){return PFX.on},get x(){return PFX.x},get sends(){return S.kit.pfxs},send:(i,on)=>{S.kit.pfxs[i]=on?1:0;applyParams();emit({type:'pfxs',k:i});}},preview,morphSet,hasNotes,base16:()=>base16(),
 mastering:{presets:MPRE.map(p=>({n:p.n,m:p.m})),get state(){return MSTR.st},params:mstrParams,reset:()=>{if(G&&G.mst)G.mst.port.postMessage({y:'reset'});}},
 undo,redo,commit,save,load,toJSON,restoreLocal,midi,render,wav,stats,meter,scope,level,ctl,defaults:{kit:defKit,pat:demoPat},DSP};})();
if(typeof self!=='undefined')self.TB=TB;
je veux que tu me fasse une analyse du moteur au dio
