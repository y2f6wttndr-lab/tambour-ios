/* TAMBOUR·5 — moteur sans interface
 * Pistes 1–4 : batterie (rendu hors ligne, cache, Web Worker) — repris de TAMBOUR·4.
 * Pistes 5–8 : VOIX, FM, ANIMAUX, NAPPES en temps réel (AudioWorklet), polyphoniques, jouables au clavier MIDI.
 * Modules sonores (moteur/modules.js) : TB-303 (pistes 5–8), ÉCHANTILLONS (toutes les pistes) ; chaque piste choisit son moteur (TB.setType).
 * Effets de TAMBOUR·4 : BBD stéréo, réverb à convolution, compresseur/drive/limiteur master, + compresseur de bus batterie.
 * Effets de jeu (STRAWBERRY / VANILLA) sur un bus à part : chaque piste (et les retours delay/réverb) y est envoyée ou non (S.kit.pfxs).
 * Mastering intelligent (S.kit.mstr) : préréglage + 4 macros → EQ adaptative, colle, saturation, image, sonie visée, limiteur.
 * Morphing : chaque piste peut avoir un son B (S.kit.mb, autre moteur possible) joué en même temps que son son A ; S.kit.mx dose le mélange.
 * Séquenceur de TAMBOUR·4 (Div, Mult, longueurs, modes, proba, odds, ratchets, locks, groove, shuffle) + durée de gate par pas.
 * API : TB.init(), TB.noteOn(piste, note, vélocité), TB.noteOff(piste, note), TB.setParam(piste, nom, valeur), TB.play(), TB.stop(),
 *       TB.random.style(piste, style), TB.random.full(piste), TB.midi.enable(), TB.render(secondes) → AudioBuffer, TB.wav(buffer) → Blob.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const TB=(()=>{
'use strict';
const DSP=TB_DRUM_DSP(),ALG=DSP.ALGOS,AI=DSP.AI,STY=TB_STYLES;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,clone=o=>JSON.parse(JSON.stringify(o)),R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
const NV=8,KIND=['drum','drum','drum','drum','voix','fm','animal','nappe'],NAMES=['KICK','TOM','SNARE','HATS','VOIX','FM','ANIMAUX','NAPPES'];
const DIVS=[1,2,4,4/3,3/2],MULS=[1,2,3,4,8],PROBS=[100,90,50,25,10],ODDS=[[1,1],[1,2],[1,3],[1,4],[3,4],[7,8],[1,8]];
const GROOVE=[[1,.55,.75,.55,.9,.55,.75,.6,1,.55,.75,.55,.9,.6,.8,.65],[.6,.8,1,.75,.6,.85,1,.75,.6,.8,1,.75,.6,.85,1,.8],[1,.6,.7,1,.6,.7,1,.6,.8,.6,1,.6,.7,1,.6,.85]];
const BBDDIV=[1/8,1/4,3/8,1/2,3/4,1,1.5,2],LFOS=[8,4,2,1,.5,.25,.125];
const DPN=['tune','decay','p1','p2','cutoff','drive','send','level'];
const NOTEMAP={35:0,36:0,41:1,43:1,45:1,47:1,48:1,50:1,37:2,38:2,39:2,40:2,42:3,44:3,46:3,49:3,51:3,52:4,53:5,54:6,55:7};
const FTYPES=['LP','HP','BP','COMB','COMB-','MS20','LP24'];
const GROUPS=['HOLD','TRILL','1+1','1+2','1+3','2+2','2+4','3+3','3+9','4+4','6+6','8+8','16+16','32+32'];
const AMODES=['CMOS','PULSE','WHSTL','WING','GLOTT'];
// noms des boutons ANIMAL selon le mode (pages CREATURE / HABITS de JIANT)
const ALABELS={CMOS:[['mode','touch','couple','cap'],['hyst','rate','cgroup','fm']],PULSE:[['mode','click','q','size'],['detune','rate','group','temp']],
 WHSTL:[['mode','press','chaos','size'],['sweep','rate','group','temp']],WING:[['mode','buzz','drift','size'],['dopplr','rate','group','temp']],GLOTT:[['mode','mouth','rough','size'],['sweep','rate','group','air']]};
const VLABELS={off:[['vowel','vowel2','talk','shift'],['buzz','breath','reso','rand']],words:[['pos','theme','artic','shift'],['buzz','breath','reso','loop']]};

/* ============================ PARAMÈTRES PAR DÉFAUT ============================ */
function common(){return{gain:1,tune:0,pan:0,img:1,vel:.8,atk:.005,dec:.3,sus:1,rel:.3,envDest:0,envAmt:0,a2:.01,d2:.4,s2:0,r2:.3,
 lfoRate:5,lfoWave:0,lfoMode:0,lfoFade:0,lfoDest:0,lfoDepth:0,lfoPhase:0,ftype:0,cut:18000,res:0,keytrk:0,
 vmode:0,poly:8,glide:0,prio:0,uniN:4,uniDet:12,mods:[{src:0,dst:'',amt:0},{src:0,dst:'',amt:0}]};}
const op=STY.op;
const DEFS={
 voix:()=>Object.assign(common(),{vowel:.45,vowel2:.1,talk:0,shift:0,buzz:.5,breath:.1,reso:.5,rand:.2,lang:0,lyric:0,text:'',cons:.5,pos:0,artic:.7,loop:0,theme:0,atk:.02,rel:.25}),
 animal:()=>Object.assign(common(),{mode:0,press:.7,chaos:.1,size:0,sweep:0,rate:4,group:0,temp:22,touch:0,couple:0,cap:.25,hyst:.35,fm:20,cgroup:0,
  click:1,q:.7,detune:.1,buzz:.5,drift:.3,dopplr:.3,mouth:.5,rough:.1,air:.2,atk:.005,rel:.12}),
 nappe:()=>Object.assign(common(),{eng:0,chord:3,inv:0,spread:0,uni:5,det:16,width:.85,sub:0,mid:.2,tex:.4,evo:.3,evoAmt:.4,fbreath:.25,chorus:.3,
  atk:.08,dec:.6,sus:.9,rel:.5,cut:5000,res:.15,envAmt:.25,poly:4}),
 fm:()=>Object.assign(common(),{alg:0,bright:1,ks:.3,atk:.001,dec:1,sus:1,rel:.3,
  ops:[op({ratio:1,lvl:.9,d:.8,s:.5}),op({ratio:2,lvl:.5,d:.3,s:.2,vel:.6}),op({ratio:3,lvl:.3,d:.4,s:.2}),op({ratio:1,lvl:.25,fb:.3,d:.3,s:.1})]})};
// [modules] réglages par défaut des modules : réglages communs + ceux du module
const MODS=(typeof TB_MODULES!='undefined')?TB_MODULES:{};
for(const id in MODS)DEFS[id]=()=>Object.assign(common(),MODS[id].defaults?MODS[id].defaults():{});
const ROOTS={voix:57,fm:48,animal:72,nappe:60},TNAMES={voix:'VOIX',fm:'FM',animal:'ANIMAUX',nappe:'NAPPES'};
const modOf=t=>MODS[t]||null,playerOf=i=>{const m=MODS[S.kit.v[i].type];return m&&m.player?m.player:null;};
// hauteur d'un algorithme de batterie → valeur du potard Tune
const tuneOfHz=(a,hz)=>{const[lo,hi]=ALG[a].rg||[200,2000];return clamp(Math.log(hz/lo)/Math.log(hi/lo));};
// [interface] insert de chaque piste (EQ, filtre + LFO, grain, drive, compresseur, sortie) : valeurs 0..1 ou −1..1, neutres par défaut
const FXDEF={lo:0,mid:0,mf:.5,hi:0,flt:0,res:.25,lfr:.5,lfd:0,bits:0,sr:0,drv:0,cmp:0,crel:.35,out:.5},fxDef=()=>Object.assign({},FXDEF);
// envoi aux effets de jeu (8 pistes + retours delay/réverb), mastering, couches B du morphing : ajoutés aux anciens kits
const mstrDef=()=>({on:1,pre:0,m0:.5,m1:.5,m2:.5,m3:.5}),pfxpDef=()=>({mix:.8,att:.35,hum:.5,sw:1});
function fixKit(k){if(k&&k.v){k.v.forEach(kv=>{kv.fx=Object.assign(fxDef(),kv.fx||{});});
 const ps=Array.isArray(k.pfxs)?k.pfxs:[];k.pfxs=Array.from({length:9},(_,j)=>ps[j]==null?1:ps[j]);k.mstr=Object.assign(mstrDef(),k.mstr||{});
 k.mb=Array.from({length:NV},(_,j)=>Array.isArray(k.mb)&&k.mb[j]?k.mb[j]:null);k.mx=Array.from({length:NV},(_,j)=>Array.isArray(k.mx)?clamp(+k.mx[j]||0):0);
 k.mb.forEach(b=>{if(b)b.fx=Object.assign(fxDef(),b.fx||{});});k.pfxp=Object.assign(pfxpDef(),k.pfxp||{});}return k;}
function drumDef(id,mode,filt,p){return{type:'drum',algo:AI[id],mode,filt,choke:0,poly:1,style:'',char:'',fx:fxDef(),
 p:Object.assign({tune:.5,decay:.4,p1:.5,p2:.5,click:0,punch:0,pcurve:.5,sat:0,noise:0,ndec:.3,ncol:.6,crush:0,var:0,velb:0,pan:0,cutoff:1,drive:0,send:0,level:.8},p)};}
function synthDef(kind,root,mix){return{type:kind,root,mix:Object.assign({drive:0,send:0,level:.7},mix),p:DEFS[kind](),fx:fxDef()};}
const defKit=()=>({v:[
 drumDef('fold',1,0,{tune:tuneOfHz(AI.fold,57.7),decay:.42,p1:.25,p2:.45,cutoff:1,drive:.2,send:0,level:.85}),
 drumDef('complex',0,0,{tune:.42,decay:.35,p1:.3,p2:.35,cutoff:.9,drive:.1,send:.3,level:.7}),
 drumDef('reso',0,0,{tune:.5,decay:.32,p1:.6,p2:.4,cutoff:1,drive:.15,send:.15,level:.75}),
 drumDef('nhat',1,2,{tune:.5,decay:.22,p1:.6,p2:0,cutoff:.55,drive:0,send:.1,level:.6}),
 synthDef('voix',57,{send:.3,level:.65}),synthDef('fm',48,{drive:.25,send:.05,level:.7}),
 synthDef('animal',72,{send:.35,level:.55}),synthDef('nappe',60,{send:.4,level:.5})],
 bbd:{time:.45,fb:.4,tone:.5,ret:.6,mrate:.3,mdepth:.2,sync:1},rev:{size:.45,damp:.5,pre:.15,ret:.35},
 mst:{thr:.3,amt:.35,drive:.1,vol:.8},bus:{thr:.25,amt:.3},
 lfo:{rate:.45,shape:0,sync:1,dest:[0,0,0,5,0,0,0,0],depth:[0,0,0,.3,0,0,0,0]},
 pfxs:[1,1,1,1,1,1,1,1,1],mstr:mstrDef(),pfxp:pfxpDef(),mb:Array(NV).fill(null),mx:Array(NV).fill(0)});
const newStep=()=>({on:0,acc:0,rat:1,pr:0,odds:0,lk:null,nt:0,gt:1});
const newTrack=()=>({s:Array.from({length:64},newStep),mode:0,div:0,mul:0,len:16,mute:0,grv:1});
const newPat=()=>({t:Array.from({length:NV},newTrack),shuf:0,grv:0,galgo:0,ton:{on:0,root:0,sc:0,drums:1}});
function demoPat(){const p=newPat(),on=(t,i,o={})=>Object.assign(p.t[t].s[i],{on:1},o);
 [0,4,8,12].forEach(i=>on(0,i));on(0,10,{pr:2});on(0,14,{odds:1});
 on(1,3,{rat:2});on(1,7);on(1,10,{acc:1,rat:3,pr:2});p.t[1].len=12;
 on(2,4,{acc:1});on(2,12,{acc:1});on(2,15,{pr:3});
 for(let i=0;i<16;i++)on(3,i,i%2?{pr:3}:(i%4==2?{acc:1}:{}));
 on(4,6,{nt:0,gt:2});on(4,14,{nt:3,pr:1,gt:2});
 [[0,0],[3,0],[6,12],[8,0],[11,7],[14,10]].forEach(([i,n])=>on(5,i,{nt:n,acc:i%8==0?1:0,gt:.8}));
 on(6,9,{pr:2,gt:4});on(7,0,{nt:0,gt:7.5});on(7,8,{nt:5,gt:7.5});
 p.shuf=.12;p.grv=.35;return p;}
let S={bpm:120,quant:0,kit:defKit(),pat:demoPat(),midi:{mode:0,target:4,drumCh:10,pbr:2,vcurve:1,zone:1,zb:36},bank:null,slot:-1,bankNew:0};

/* ============================ HISTORIQUE ============================ */
const H={u:[],r:[],cur:null};
const hsnap=()=>JSON.stringify({kit:S.kit,pat:S.pat});
function commit(){const s=hsnap();if(H.cur==null){H.cur=s;return;}if(s===H.cur)return;H.u.push(H.cur);if(H.u.length>80)H.u.shift();H.r=[];H.cur=s;}
function act(fn){commit();const r=fn();commit();return r;}
function restore(str){const o=JSON.parse(str);S.kit=fixKit(o.kit);S.pat=o.pat;H.cur=str;pushAllParams();applyParams();}
function undo(){commit();if(!H.u.length)return false;H.r.push(H.cur);restore(H.u.pop());return true;}
function redo(){commit();if(!H.r.length)return false;H.u.push(H.cur);restore(H.r.pop());return true;}

/* ============================ CONTEXTE AUDIO ============================ */
let ctx=null,G=null,SR=48000,LIVE=null,O=null,wkReady=new WeakMap();
const nodes=Array(NV).fill(null),nodesB=Array(NV).fill(null);let quietP=0;
// le module est fabriqué à partir du texte de la fonction : blob (https, localhost) puis data: (fichier ouvert en local, file://)
let WKSRC=null,WKURL=null;
async function loadWorklet(c){if(wkReady.get(c))return;if(!c.audioWorklet)throw new Error('AudioWorklet indisponible (navigateur trop ancien ou page non sécurisée)');
 // [interface] le module est préparé une seule fois (les aperçus du son en créent un contexte à chaque fois)
 const src=WKSRC||(WKSRC='('+TB_SYNTH_WORKLET.toString()+')('+(typeof TB_MODULES_DSP=='function'?TB_MODULES_DSP():'null')+');');let err=null;
 if(!WKURL)WKURL=URL.createObjectURL(new Blob([src],{type:'application/javascript'}));
 try{await c.audioWorklet.addModule(WKURL);wkReady.set(c,1);}catch(e){err=e;}
 if(!wkReady.get(c)){try{await c.audioWorklet.addModule('data:application/javascript;charset=utf-8,'+encodeURIComponent(src));wkReady.set(c,1);}catch(e){err=e;}}
 // [interface] dernier recours : le même module en fichier (pages hébergées dont la politique de sécurité refuse blob: et data:)
 if(!wkReady.get(c)){const f=(typeof self!='undefined'&&self.TB_WORKLET_URL)||'moteur/tb-synth-module.js';try{await c.audioWorklet.addModule(f);wkReady.set(c,1);}catch(e){throw new Error('Chargement du moteur temps réel impossible : '+(err&&err.message)+' / '+e.message);}}}
function sp(p,v,tc){const t=ctx.currentTime;try{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{const x=p.value;p.cancelScheduledValues(t);p.setValueAtTime(x,t);}}catch(e){}p.setTargetAtTime(v,t,tc||.012);}
function curve(k){const n=2048,c=new Float32Array(n),d=Math.tanh(k);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(k*x)/d;}return c;}
function mkDrive(c){const i=c.createGain(),dry=c.createGain(),pre=c.createGain(),sh=c.createWaveShaper(),wet=c.createGain(),o=c.createGain();
 sh.curve=curve(3);sh.oversample='2x';wet.gain.value=0;i.connect(dry);dry.connect(o);i.connect(pre);pre.connect(sh);sh.connect(wet);wet.connect(o);
 return{i,o,set(d){sp(dry.gain,1-d);sp(pre.gain,(1+d*12)/3);sp(wet.gain,d*.8)}};}
// compresseur sans anticipation (worklet tb-dyn) : mêmes AudioParams que DynamicsCompressorNode, sans les 6 ms de retard
function mkDyn(c,clip){const n=new AudioWorkletNode(c,'tb-dyn',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{clip:!!clip}});
 for(const k of['threshold','knee','ratio','attack','release'])n[k]=n.parameters.get(k);return n;}
function buildGraph(c){const g=()=>c.createGain(),sum=g(),comp=mkDyn(c),mk=g(),md=mkDrive(c),vol=g(),an=c.createAnalyser();
 comp.attack.value=.015;comp.release.value=.35;comp.knee.value=8;an.fftSize=1024;
 const lim=mkDyn(c,true);lim.threshold.value=-1.5;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.12;
 // [interface] effets de jeu (16) : bus à part ; seules les pistes envoyées (et les retours, si demandé) y passent, puis tout rejoint le master
 const fxIn=g(),pfx=new AudioWorkletNode(c,'tb-pfx',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{on:Array.from(PFX.on),x:Array.from(PFX.x),bpm:S.bpm,cf:pfxCfg()}});fxIn.connect(pfx);pfx.connect(sum);
 // mastering intelligent après le compresseur et le drive master ; le volume général vient ensuite (il ne fausse pas la sonie visée)
 const mst=new AudioWorkletNode(c,'tb-mst',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{p:mstrParams()}});
 mst.port.onmessage=(e)=>{if(G&&G.mst===mst)MSTR.st=e.data;};
 sum.connect(comp);comp.connect(mk);mk.connect(md.i);md.o.connect(mst);mst.connect(vol);vol.connect(lim);lim.connect(an);an.connect(c.destination);
 // bus batterie : compresseur dédié aux pistes 1–4 ; un second, aux mêmes réglages, pour celles qui passent par les effets de jeu
 const bus=g(),bcomp=mkDyn(c),bmk=g();bcomp.attack.value=.006;bcomp.release.value=.12;bcomp.knee.value=4;bus.connect(bcomp);bcomp.connect(bmk);bmk.connect(sum);
 const busF=g(),bcompF=mkDyn(c),bmkF=g();bcompF.attack.value=.006;bcompF.release.value=.12;bcompF.knee.value=4;busF.connect(bcompF);bcompF.connect(bmkF);bmkF.connect(fxIn);
 // retours delay + réverb : directs ou par les effets de jeu
 const rb=g(),retD=g(),retF=g();rb.connect(retD);retD.connect(sum);rb.connect(retF);retF.connect(fxIn);
 // BBD stéréo
 const bin=g(),bhp=c.createBiquadFilter(),dl=c.createDelay(3),lp=c.createBiquadFilter(),sat=c.createWaveShaper(),fb=g(),ret=g(),mo=c.createOscillator(),mg=g();
 bhp.type='highpass';bhp.frequency.value=90;lp.type='lowpass';sat.curve=curve(.6);
 const pL=c.createStereoPanner(),pR=c.createStereoPanner(),dl2=c.createDelay(3),lp2=c.createBiquadFilter(),sat2=c.createWaveShaper(),fb2=g(),mg2=g(),ret2=g();
 pL.pan.value=-.55;pR.pan.value=.55;lp2.type='lowpass';sat2.curve=curve(.6);
 bin.connect(bhp);bhp.connect(dl);dl.connect(lp);lp.connect(sat);sat.connect(fb);fb.connect(dl);sat.connect(ret);ret.connect(pL);pL.connect(rb);
 bhp.connect(dl2);dl2.connect(lp2);lp2.connect(sat2);sat2.connect(fb2);fb2.connect(dl2);sat2.connect(ret2);ret2.connect(pR);pR.connect(rb);
 mo.connect(mg);mg.connect(dl.delayTime);mo.connect(mg2);mg2.connect(dl2.delayTime);mo.start();
 // pistes
 // pistes : son A (inp) et son B du morphing (inB) dosés par xA / xB, puis la tranche de la piste ; sortie directe (dry) ou vers les effets de jeu (wet)
 const V=Array.from({length:NV},(_,i)=>{const inp=g(),inB=g(),xA=g(),xB=g(),dr=mkDrive(c),send=g(),lvl=g(),pan=c.createStereoPanner(),scp=c.createAnalyser(),dry=g(),wet=g();scp.fftSize=512;let flt=null;
  xB.gain.value=0;wet.gain.value=0;inp.connect(xA);inB.connect(xB);
  if(KIND[i]=='drum'){flt=c.createBiquadFilter();flt.Q.value=.707;xA.connect(flt);xB.connect(flt);flt.connect(dr.i);}else{xA.connect(dr.i);xB.connect(dr.i);}
  const ins=new AudioWorkletNode(c,'tb-ins',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{p:clone((S.kit.v[i]&&S.kit.v[i].fx)||FXDEF),bpm:S.bpm,t0:0}});
  pan.pan.value=[0,-.22,.06,.28,0,0,0,0][i];dr.o.connect(ins);ins.connect(send);send.connect(bin);ins.connect(lvl);lvl.connect(pan);pan.connect(dry);pan.connect(wet);dry.connect(KIND[i]=='drum'?bus:sum);wet.connect(KIND[i]=='drum'?busF:fxIn);pan.connect(scp);
  return{inp,inB,xA,xB,flt,dr,ins,send,lvl,pan,scp,dry,wet,cur:[],curB:[],fxs:''};});
 const rpre=c.createDelay(.5),conv=c.createConvolver(),rhp=c.createBiquadFilter(),rret=g();rhp.type='highpass';rhp.frequency.value=120;
 bin.connect(rhp);rhp.connect(rpre);rpre.connect(conv);conv.connect(rret);rret.connect(rb);
 return{c,sum,comp,mk,md,vol,pfx,fxIn,mst,an,lim,bcomp,bmk,bcompF,bmkF,retD,retF,dl,lp,fb,ret,mo,mg,dl2,lp2,fb2,mg2,pR,ret2,rpre,conv,rret,irk:'',V,last:Array.from({length:NV},()=>({}))};}
function use(g){G=g;ctx=g.c;SR=ctx.sampleRate;}
const revLen=x=>.3+x*x*5.2;
function makeIR(size,damp){const L=revLen(size),n=Math.ceil(L*SR),b=ctx.createBuffer(2,n,SR);
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/n,a=.08+.9*Math.pow(1-damp,.7)*(1-t*damp);lp+=Math.max(.02,a)*((R()*2-1)-lp);d[i]=lp*Math.pow(1-t,2.2+size*.6)*(i<SR*.004?i/(SR*.004):1);}}
 return b;}
function bbdTime(){const B=S.kit.bbd;return clamp(B.sync?BBDDIV[Math.min(7,Math.floor(B.time*8))]*60/S.bpm:.02*Math.pow(100,B.time),.01,2.4);}
function applyParams(){if(!G)return;const K=S.kit,B=K.bbd,ms=K.mst,T=ctx.currentTime,R2=K.rev;
 sp(G.rret.gain,R2.ret*R2.ret*1.6);sp(G.rpre.delayTime,R2.pre*.25);const k=Math.round(R2.size*50)+','+Math.round(R2.damp*50);if(k!==G.irk){G.irk=k;G.conv.buffer=makeIR(R2.size,R2.damp);}
 K.v.forEach((kv,i)=>{const V=G.V[i];if(V.flt){V.flt.type=kv.type=='drum'?['lowpass','bandpass','highpass'][kv.filt||0]:'lowpass';if(kv.type!='drum')sp(V.flt.frequency,Math.min(20000,SR*.45));}
  if(kv.type!='drum'){V.dr.set(kv.mix.drive);sp(V.send.gain,kv.mix.send*kv.mix.send);sp(V.lvl.gain,kv.mix.level*kv.mix.level*1.2);}
  if(V.ins&&kv.fx){const f=JSON.stringify(kv.fx);if(f!==V.fxs){V.fxs=f;V.ins.port.postMessage({y:'P',p:kv.fx});}}
  const se=K.pfxs[i]?1:0;if(O){V.wet.gain.value=se;V.dry.gain.value=1-se;}else{sp(V.wet.gain,se);sp(V.dry.gain,1-se);}morphGains(i);});
 {const se=K.pfxs[8]?1:0;if(O){G.retF.gain.value=se;G.retD.gain.value=1-se;}else{sp(G.retF.gain,se);sp(G.retD.gain,1-se);}}
 sp(G.dl.delayTime,bbdTime());sp(G.dl2.delayTime,Math.min(2.9,bbdTime()*1.012+.013));sp(G.fb.gain,B.fb*.9);sp(G.fb2.gain,B.fb*.9);
 sp(G.lp.frequency,600*Math.pow(15,B.tone));sp(G.lp2.frequency,600*Math.pow(15,B.tone)*.92);sp(G.ret.gain,B.ret*1.1);sp(G.ret2.gain,B.ret*1.1);
 sp(G.mo.frequency,.05*Math.pow(160,B.mrate));sp(G.mg.gain,B.mdepth*.006);sp(G.mg2.gain,-B.mdepth*.006);
 const r=1+ms.amt*11;G.comp.threshold.setTargetAtTime(-ms.thr*40,T,.02);G.comp.ratio.setTargetAtTime(r,T,.02);
 sp(G.mk.gain,Math.pow(10,ms.thr*40*(1-1/r)*.45/20));G.md.set(ms.drive);sp(G.vol.gain,ms.vol*ms.vol*1.1);
 const bu=K.bus,br=1+bu.amt*7;for(const[bc,bm]of[[G.bcomp,G.bmk],[G.bcompF,G.bmkF]]){bc.threshold.setTargetAtTime(-bu.thr*36,T,.02);bc.ratio.setTargetAtTime(br,T,.02);sp(bm.gain,Math.pow(10,bu.thr*36*(1-1/br)*.4/20));}
 postMst();postPfxCfg();
 G.last.forEach(l=>{for(const x in l)delete l[x]});applyCont(ctx.currentTime);}
// latence demandée : 'min' (le plus petit tampon que le navigateur accepte), 'normale' ('interactive'), 'stable' ('balanced', pour les machines qui craquent)
const LATK='tambour5.latence';function latPref(){try{return localStorage.getItem(LATK)||'min';}catch(e){return'min';}}
function setLatPref(v){try{localStorage.setItem(LATK,v);}catch(e){}}
async function init(){if(LIVE)return TB;const AC=window.AudioContext||window.webkitAudioContext;let c;const lh=latPref();try{c=new AC({latencyHint:lh=='min'?0:lh=='stable'?'balanced':'interactive'});}catch(e){c=new AC({latencyHint:'interactive'});}
 await loadWorklet(c);LIVE=buildGraph(c);use(LIVE);lfoSt.t=ctx.currentTime;syncKinds();for(let i=0;i<NV;i++)if(KIND[i]!='drum'&&!playerOf(i))mkNode(i);for(let i=0;i<NV;i++)syncNodeB(i);applyParams();
 for(const id in MODS)if(MODS[id].player&&MODS[id].player.init)try{MODS[id].player.init(API);}catch(e){console.warn(e);}
 if(ctx.state!='running')await ctx.resume().catch(()=>{});return TB;}
function mkNode(i,events){const kv=S.kit.v[i];const n=new AudioWorkletNode(ctx,'tb-synth',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{kind:kv.type,params:clone(kv.p),events:events||[]}});
 n.connect(G.V[i].inp);n._kind=kv.type;if(!O)nodes[i]=n;return n;}
// [modules] un module « player » (échantillons) reçoit les messages des notes au lieu du worklet, aussi pendant un rendu hors ligne
function post(i,m){if(quietP)return;if(m&&S.kit.mb[i]&&((m.y=='on'&&S.kit.mx[i]>.01)||m.y=='off'||m.y=='all'||m.y=='sus'||m.y=='pb'))routeB(i,m);const pl=playerOf(i);if(pl){if(ctx)pl.msg(i,O&&m.t==null?Object.assign({},m,{t:0}):m,API);return;}if(O){if(m.t==null)m=Object.assign({},m,{t:0});O.ev[i].push(m);return;}const n=nodes[i];if(n)n.port.postMessage(m);}

/* ============================ MORPHING : son B joué en même temps que le son A ============================ */
// S.kit.mb[i] : son B de la piste (n'importe quel moteur du worklet ou la batterie), déclenché par les mêmes notes que le son A ;
// S.kit.mx[i] : dosage A/B (loi −4,5 dB : 0 = A seul, 0,5 = les deux, 1 = B seul) ; niveaux A et B rapprochés automatiquement.
// Le son B n'est déclenché qu'au-dessus de 1 % (aucun calcul en trop quand le fader est sur A) ; sa polyphonie est limitée à 4 voix.
function typesB(){const L=['drum','voix','fm','animal','nappe'];for(const id in MODS)if(!MODS[id].player&&MODS[id].dsp)L.push(id);return L;}
const lvlOf=kv=>kv?(kv.type=='drum'?(kv.p.level==null?.8:kv.p.level):(kv.mix&&kv.mix.level!=null?kv.mix.level:.7)):.7;
function morphGains(i){if(!G)return;const V=G.V[i],B=S.kit.mb[i],x=B?clamp(S.kit.mx[i]||0):0;
 const la=Math.max(.05,lvlOf(S.kit.v[i])),lf=B?clamp(Math.pow(lvlOf(B)/la,2),.05,4):0,a=B?Math.pow(Math.cos(x*Math.PI/2),1.5):1,b=B?Math.pow(Math.sin(x*Math.PI/2),1.5)*lf:0;
 if(O){V.xA.gain.value=a;V.xB.gain.value=b;}else{sp(V.xA.gain,a,.03);sp(V.xB.gain,b,.03);}}
const rootA=i=>KIND[i]=='drum'?60:(S.kit.v[i].root||60);
function postB(i,m){if(O){if(m.t==null)m=Object.assign({},m,{t:0});O.evB[i].push(m);return;}const n=nodesB[i];if(n)n.port.postMessage(m);}
function routeB(i,m){const B=S.kit.mb[i];if(!B||!ctx)return;const rel=m.n!=null?m.n-rootA(i):0;
 if(B.type=='drum'){if(m.y=='on')drumHitB(i,Math.max(m.t==null?ctx.currentTime:m.t,ctx.currentTime),m.v==null?1:m.v,rel);return;}
 if(m.y=='on'||m.y=='off'){const o=Object.assign({},m);o.n=Math.max(0,Math.min(127,Math.round((B.root||60)+rel)));postB(i,o);}else postB(i,Object.assign({},m));}
function hitB(i,t,vel,rel){const B=S.kit.mb[i];if(!B)return;if(B.type=='drum'){drumHitB(i,t,vel,rel);return;}
 const n=Math.max(0,Math.min(127,Math.round((B.root||60)+rel)));postB(i,{y:'on',n,v:clamp(vel),t});postB(i,{y:'off',n,t:t+Math.max(.08,base16()*.9)});}
function drumHitB(v,t,vel,nt){const B=S.kit.mb[v],P={algo:B.algo,mode:B.mode,nt:nt||0,q:S.quant};for(const k of RK)P[k]=clamp(B.p[k]);
 const gb=getBuf(v+NV,P,!!(playing&&!O)),src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=gb.b;if(gb.r!==1)src.playbackRate.value=gb.r;
 g.gain.value=clamp(vel,0,1.5);src.connect(g);g.connect(G.V[v].inB);src.start(t);
 const cur=G.V[v].curB,poly=Math.max(1,B.poly|0);while(cur.length>=poly){const c=cur.shift();c.g.gain.setTargetAtTime(0,t,.004);try{c.src.stop(t+.04)}catch(e){}}
 cur.push({src,g});src.onended=()=>{const k=cur.findIndex(x=>x.src===src);if(k>=0)cur.splice(k,1);};}
const paramsB=B=>{const p=clone(B.p);if(!(p.poly<=4))p.poly=4;return p;};
function mkNodeB(i,events){const B=S.kit.mb[i];const n=new AudioWorkletNode(ctx,'tb-synth',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{kind:B.type,params:paramsB(B),events:events||[]}});
 n.connect(G.V[i].inB);n._kind=B.type;if(!O)nodesB[i]=n;return n;}
function syncNodeB(i){if(!ctx||O||!LIVE||G!==LIVE)return;const B=S.kit.mb[i],n=nodesB[i],wk=!!(B&&B.type!='drum');
 if(n&&(!wk||n._kind!==B.type)){try{n.port.postMessage({y:'all'});n.disconnect();}catch(e){}nodesB[i]=null;}
 if(wk){if(!nodesB[i])mkNodeB(i);else nodesB[i].port.postMessage({y:'P',p:paramsB(B)});}
 // batterie B : son préparé tout de suite (sinon le 1er coup le calculerait pendant la lecture)
 if(B&&B.type=='drum')setTimeout(()=>{const b=S.kit.mb[i];if(!b||b.type!='drum'||!ctx)return;const P={algo:b.algo,mode:b.mode,nt:0,q:S.quant};for(const k of RK)P[k]=clamp(b.p[k]);try{getBuf(i+NV,P,false);}catch(e){}},0);
 morphGains(i);}
function setB(i,o){if(o&&!typesB().includes(o.type))return false;const was=S.kit.mb[i];S.kit.mb[i]=o?clone(o):null;if(S.kit.mb[i])S.kit.mb[i].fx=Object.assign(fxDef(),S.kit.mb[i].fx||{});
 if(!o)S.kit.mx[i]=0;else if(!was&&!(S.kit.mx[i]>0))S.kit.mx[i]=.5;syncNodeB(i);emit({type:'kit',v:i});return true;}
function setMorphX(i,x){S.kit.mx[i]=clamp(x);morphGains(i);}
// échanger A et B : le son B devient le son de la piste (pour le modifier), le dosage s'inverse (même mélange à l'oreille)
function swapB(i){const A=S.kit.v[i],B=S.kit.mb[i];if(!B)return false;if(B.type!==A.type&&!typesOf(i).some(x=>x.id===B.type))return false;if(!typesB().includes(A.type))return false;
 const fx=A.fx;S.kit.v[i]=clone(B);S.kit.v[i].fx=Object.assign(fxDef(),fx||{});S.kit.mb[i]=clone(A);S.kit.mx[i]=1-clamp(S.kit.mx[i]||0);
 syncKinds();pushParams(i);syncNodeB(i);applyParams();emit({type:'kit',v:i});return true;}
// son B au hasard, du moteur demandé (par défaut celui du B actuel, sinon celui de la piste)
function randB(i,type){const keep=S.kit.v[i],cur=S.kit.mb[i],TB_=typesB();type=type||(cur?cur.type:keep.type);if(!TB_.includes(type))type=TB_.includes(keep.type)?keep.type:'voix';
 let base;if(type===keep.type)base=clone(keep);else if(cur&&cur.type===type)base=clone(cur);else if(type=='drum')base=clone(defKit().v[R()*4|0]);else{const m=modOf(type);base=synthDef(type,m&&m.root!=null?m.root:ROOTS[type]||60,{});}
 let out=null;quietP=1;try{S.kit.v[i]=base;if(type===keep.type)randStyle(i,keep.style||null,'',1.7);else randFull(i);out=clone(S.kit.v[i]);}finally{S.kit.v[i]=keep;quietP=0;pushParams(i);applyParams();}
 setB(i,out);return S.kit.mb[i];}
function copyB(i,j){const o=S.kit.v[j];if(!o||!typesB().includes(o.type))return false;return setB(i,o);}

/* ============================ MASTERING INTELLIGENT ============================ */
// préréglages de mixage : cibles d'équilibre (dB par bande, relatives aux médiums), 4 macros propres à chaque préréglage → réglages du DSP tb-mst
const MPRE=[
 {n:'ÉQUILIBRÉ',m:['INTENSITÉ','CHALEUR','AIR','SONIE'],f:(a,b,c,d)=>({tB:[1,-1,0,-5],auto:.25+.55*a,rng:3+4*a,st:[0,(b-.5)*3,0,(c-.5)*6],thr:-10-12*a,ra:1.5+1.5*a,at:.02,rl:.2,kn:6,cmix:.55+.3*a,schp:90,drv:.05+.45*b,smix:.6,wid:1+.3*(c-.5),mono:120,monoA:.8,lu:-16+9*d,ceil:-1,lrl:.08})},
 {n:'PUNCH',m:['PUNCH','GRAVE','CLAQUE','SONIE'],f:(a,b,c,d)=>({tB:[2,-1.5,.5,-6],auto:.45,rng:5,st:[(b-.5)*8,0,(c-.5)*6,(c-.5)*2],thr:-14-8*a,ra:2+2.5*a,at:.03+.02*a,rl:.12,kn:4,cmix:.5+.35*a,schp:110,drv:.15+.2*a,smix:.5,wid:1.05,mono:130,monoA:.9,lu:-16+9*d,ceil:-1,lrl:.06})},
 {n:'CLUB',m:['SUB','PRESSION','LARGEUR','BRILLANCE'],f:(a,b,c,d)=>({tB:[3,-2,0,-4],auto:.5,rng:5,st:[(a-.5)*8,-1,0,(d-.5)*6],thr:-14-10*b,ra:2.5+2.5*b,at:.01,rl:.08,kn:4,cmix:.7+.25*b,schp:120,drv:.1+.3*d,smix:.5,wid:1+.6*c,mono:90+110*a,monoA:1,lu:-12+5*b,ceil:-.8,lrl:.05})},
 {n:'LO-FI CHAUD',m:['CHALEUR','USURE','POMPE','SONIE'],f:(a,b,c,d)=>({tB:[1,1.5,0,-10],auto:.4,rng:6,st:[0,1.5*b,0,-10*b],thr:-16-8*c,ra:2.5+5*c,at:.005,rl:.2+.4*c,kn:6,cmix:.45+.45*c,schp:60,drv:.3+.6*a,smix:.6+.3*a,wid:1-.5*b,mono:150,monoA:.6+.4*b,lu:-18+9*d,ceil:-1.2,lrl:.12})},
 {n:'AMBIENT',m:['ESPACE','DOUCEUR','PROFONDEUR','DYNAMIQUE'],f:(a,b,c,d)=>({tB:[0,-1,-.5,-4],auto:.35,rng:4,st:[(c-.5)*6,(c-.5)*3,-3*b,-4*b],thr:-24+8*d,ra:1.2+1.8*(1-d),at:.04,rl:.35,kn:10,cmix:.3+.5*(1-d),schp:80,drv:.05,smix:.3,wid:1+.8*a,mono:80,monoA:.5,lu:-16-4*d,ceil:-1,lrl:.15})},
 {n:'RADIO',m:['FORCE','CLARTÉ','GRAVE','LIMITE'],f:(a,b,c,d)=>({tB:[1,-2,1,-4],auto:.55,rng:5,st:[(c-.5)*6,-2*b,(b-.5)*6,(b-.5)*3],thr:-16-8*a,ra:3+3*a,at:.008,rl:.1,kn:4,cmix:.8+.15*a,schp:100,drv:.2+.3*a,smix:.6,wid:1.1,mono:140,monoA:.9,lu:-11+4*d,ceil:-1,lrl:.05})}];
const MSTR={st:null};
function mstrParams(){const M=Object.assign(mstrDef(),S.kit.mstr||{}),P=MPRE[M.pre|0]||MPRE[0],o=P.f(clamp(M.m0),clamp(M.m1),clamp(M.m2),clamp(M.m3));o.on=M.on?1:0;o.ag=1;return o;}
let mstSig='';
function postMst(){if(!G||!G.mst)return;const o=mstrParams(),s=JSON.stringify(o);if(!O&&s===mstSig&&G===LIVE)return;if(G===LIVE)mstSig=s;G.mst.port.postMessage({y:'P',p:o});}

/* ============================ BATTERIE : rendu et cache ============================ */
const CACHE=new Map(),LAST=new Map(),PEND=new Set();let WK=null;
try{if(typeof Worker!='undefined'&&typeof Blob!='undefined'){const src='const D=('+TB_DRUM_DSP.toString()+')();onmessage=e=>{const d=e.data;let o;try{o=D.render(d.P,d.sr);}catch(err){o=new Float32Array(1);}postMessage({key:d.key,v:d.v,nt:d.P.nt||0,sr:d.sr,o},[o.buffer]);};';
 WK=new Worker(URL.createObjectURL(new Blob([src],{type:'application/javascript'})));
 WK.onmessage=e=>{const d=e.data;PEND.delete(d.key);putBuf(d.key,d.v,d.nt,d.o,d.sr);};WK.onerror=()=>{WK=null;PEND.clear();};}}catch(e){WK=null;}
function mkBuf(d,sr){const b=new AudioBuffer({numberOfChannels:1,length:Math.max(1,d.length),sampleRate:sr});b.copyToChannel(d,0);return b;}
function putBuf(key,v,nt,d,sr){const b=mkBuf(d,sr);CACHE.set(key,b);if(CACHE.size>400)CACHE.delete(CACHE.keys().next().value);if(v!=null&&!O)LAST.set(v,{b,nt});return b;}
const RK=['tune','decay','p1','p2','click','punch','pcurve','sat','noise','ndec','ncol','crush'];
function getBuf(v,P,async){const id=ALG[P.algo].id,noisy=!['fold','wt','simple','complex','zap','bbox'].includes(id)||P.noise>0;
 const key=[SR,P.algo,P.mode,P.q,...RK.map(k=>Math.round((P[k]||0)*400)),P.nt||0,noisy?(R()*2|0):0].join(',');
 let b=CACHE.get(key);if(b){CACHE.delete(key);CACHE.set(key,b);if(!O)LAST.set(v,{b,nt:P.nt||0});return{b,r:1};}
 if(async&&WK&&!O){const L=LAST.get(v);if(L){if(!PEND.has(key)){PEND.add(key);WK.postMessage({key,v,P,sr:SR});}return{b:L.b,r:Math.pow(2,((P.nt||0)-L.nt)/12)};}}
 return{b:putBuf(key,v,P.nt||0,DSP.render(P,SR),SR),r:1};}
const VAR=[[0,0,0],[.6,.4,-.08],[-.5,-.3,.05],[.25,-.5,-.12]];
function drumHit(v,t,vel,lk,nt=0){const kv=S.kit.v[v];if(S.kit.mb[v]&&ctx&&S.kit.mx[v]>.01)hitB(v,Math.max(t,ctx.currentTime),vel,nt);
 if(kv.type!='drum'){const pl=playerOf(v);t=Math.max(t,ctx.currentTime);if(pl)pl.hit(v,t,vel,nt,API);emit({t,type:'hit',v});return;}
 const L=S.kit.lfo,P={algo:kv.algo,mode:kv.mode,nt,q:S.quant};
 for(const k of RK){let x=(lk&&lk[k]!=null)?lk[k]:kv.p[k];const di=DPN.indexOf(k);if(di>=0&&L.dest[v]==di+1)x+=lfoVal(t)*L.depth[v]*.5;P[k]=clamp(x);}
 if(lk&&lk.algo!=null){P.algo=lk.algo;P.mode=lk.mode||0;}
 if(kv.p.var>0){const o=VAR[R()*4|0],w=kv.p.var;P.tune=clamp(P.tune+o[0]*w*.03);P.decay=clamp(P.decay+o[1]*w*.08);vel*=1+o[2]*w*1.5;}
 const gb=getBuf(v,P,!!(playing&&!O)),src=ctx.createBufferSource(),g=ctx.createGain();t=Math.max(t,ctx.currentTime);
 src.buffer=gb.b;if(gb.r!==1)src.playbackRate.value=gb.r;g.gain.value=clamp(vel,0,1.5);src.connect(g);
 let out=g;if(kv.p.velb>0){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=800*Math.pow(24,1-kv.p.velb*(1-clamp(vel)));g.connect(f);out=f;}
 if(kv.p.pan){const pn=ctx.createStereoPanner();pn.pan.value=kv.p.pan;out.connect(pn);out=pn;}
 out.connect(G.V[v].inp);src.start(t);
 const cur=G.V[v].cur,poly=Math.max(1,kv.poly|0),cut=(c,rl)=>{c.g.gain.setTargetAtTime(0,t,rl);try{c.src.stop(t+rl*8)}catch(e){}};
 while(cur.length>=poly)cut(cur.shift(),.004);
 if(kv.choke)for(let j=0;j<4;j++)if(j!=v&&S.kit.v[j].choke==kv.choke){const cj=G.V[j].cur;while(cj.length)cut(cj.shift(),.006);}
 cur.push({src,g});src.onended=()=>{const k=cur.findIndex(x=>x.src===src);if(k>=0)cur.splice(k,1);};
 emit({t,type:'hit',v});}

/* ============================ LFO (pistes batterie) ============================ */
const lfoSt={ph:0,t:0};
function lfoHz(){const L=S.kit.lfo;return L.sync?(S.bpm/60)/LFOS[Math.min(6,Math.floor(L.rate*7))]:.1*Math.pow(200,L.rate);}
function lfoAdvance(now){lfoSt.ph+=(now-lfoSt.t)*lfoHz();lfoSt.t=now;}
function lfoVal(t){const ph=lfoSt.ph+(t-lfoSt.t)*lfoHz(),f=ph-Math.floor(ph),s=S.kit.lfo.shape*4,i=Math.floor(s),fr=s-i;
 const h=Math.sin(Math.floor(ph)*12.9898)*43758.5453,sh=(h-Math.floor(h))*2-1,W=[Math.sin(2*Math.PI*f),1-4*Math.abs(f-.5),2*f-1,f<.5?1:-1,sh];
 return i>=4?sh:W[i]*(1-fr)+W[i+1]*fr;}
const curLock=Array(NV).fill(null);
function effP(v,p,t){const lk=curLock[v];let x=(lk&&lk[p]!=null)?lk[p]:S.kit.v[v].p[p];const L=S.kit.lfo;if(L.dest[v]==DPN.indexOf(p)+1)x+=lfoVal(t)*L.depth[v]*.5;return clamp(x);}
function applyCont(now){if(!G)return;for(let v=0;v<4;v++){if(S.kit.v[v].type!='drum')continue;const V=G.V[v],L=G.last[v],c=20*Math.pow(1000,effP(v,'cutoff',now)),d=effP(v,'drive',now),s=effP(v,'send',now),l=effP(v,'level',now);
 if(L.c==null||Math.abs(L.c-c)>.5){O?V.flt.frequency.setValueAtTime(Math.min(c,SR*.45),now):sp(V.flt.frequency,Math.min(c,SR*.45));L.c=c;}
 if(L.d!==d){V.dr.set(d);L.d=d;}if(L.s!==s){sp(V.send.gain,s*s);L.s=s;}if(L.l!==l){sp(V.lvl.gain,l*l*1.2);L.l=l;}}}

/* ============================ PISTES SYNTHÉ ============================ */
function noteOn(i,note,vel=1,t){if(!ctx)return;t=t==null?ctx.currentTime:t;
 if(KIND[i]=='drum'){drumHit(i,t,vel,null,note-60);return;}post(i,{y:'on',n:note,v:clamp(vel),t});emit({t,type:'on',v:i,n:note});}
function noteOff(i,note,t){if(!ctx||KIND[i]=='drum')return;post(i,{y:'off',n:note,t:t==null?ctx.currentTime:t});}
function allOff(){for(let i=4;i<NV;i++)post(i,{y:'all'});for(const id in MODS){const pl=MODS[id].player;if(pl&&pl.allOff&&ctx)pl.allOff(API);}}
function setByPath(o,k,v){const ks=k.split('.');if(ks.length==2){const m=ks[0].match(/^op(\d)$/);if(m){o.ops[+m[1]-1][ks[1]]=v;return;}o[ks[0]][ks[1]]=v;return;}o[k]=v;}
function getByPath(o,k){const ks=k.split('.');if(ks.length==2){const m=ks[0].match(/^op(\d)$/);if(m)return o.ops[+m[1]-1][ks[1]];return o[ks[0]][ks[1]];}return o[k];}
function setParam(i,k,v,t){const kv=S.kit.v[i];
 if(k.startsWith('fx.')){if(!kv.fx)kv.fx=fxDef();const f=k.slice(3);kv.fx[f]=v;const V=G&&G.V[i];if(V&&V.ins&&!O){V.ins.port.postMessage({y:'p',k:f,v});V.fxs=JSON.stringify(kv.fx);}return;}
 if(kv.type=='drum'){if(['algo','mode','filt','choke','poly'].includes(k))kv[k]=v;else kv.p[k]=v;applyParams();return;}
 if(k.startsWith('mix.')){kv.mix[k.slice(4)]=v;applyParams();return;}
 if(k=='root'){kv.root=v;return;}
 setByPath(kv.p,k,v);if(k=='mods')post(i,{y:'P',p:clone(kv.p)});else post(i,t!=null?{y:'p',k,v,t}:{y:'p',k,v});}
function getParam(i,k){const kv=S.kit.v[i];if(k.startsWith('fx.'))return(kv.fx||FXDEF)[k.slice(3)];if(kv.type=='drum')return k in kv?kv[k]:kv.p[k];if(k.startsWith('mix.'))return kv.mix[k.slice(4)];if(k=='root')return kv.root;return getByPath(kv.p,k);}
function pushParams(i){if(KIND[i]!='drum')post(i,{y:'P',p:clone(S.kit.v[i].p)});}
function pushAllParams(){syncKinds();for(let i=4;i<NV;i++)pushParams(i);for(let i=0;i<NV;i++)syncNodeB(i);}
// [modules] moteur de chaque piste : KIND (famille), NAMES (nom des pistes 5–8) et nœud du worklet suivent le son de la piste
function syncKinds(){for(let i=0;i<NV;i++){const kv=S.kit.v[i];if(i>=4){KIND[i]=kv.type;NAMES[i]=TNAMES[kv.type]||(modOf(kv.type)&&(modOf(kv.type).court||modOf(kv.type).n))||kv.type.toUpperCase();}syncNode(i);}}
function syncNode(i){if(!ctx||O||!LIVE||G!==LIVE||i<4)return;const kv=S.kit.v[i],wk=!playerOf(i),n=nodes[i];
 if(n&&(!wk||n._kind!==kv.type)){try{n.port.postMessage({y:'all'});n.disconnect();}catch(e){}nodes[i]=null;}
 if(wk&&!nodes[i])mkNode(i);}
// moteurs possibles pour une piste : batterie (1–4) ou synthés (5–8), plus les modules qui y vont
function typesOf(i){const drum=i<4,L=drum?[{id:'drum',n:'BATTERIE'}]:['voix','fm','animal','nappe'].map(id=>({id,n:TNAMES[id]}));
 for(const id in MODS){const m=MODS[id],pz=m.pistes||'synthe';if(pz=='toutes'||(drum?pz=='batterie':pz=='synthe'))L.push({id,n:m.n});}return L;}
function setType(i,type){const kv=S.kit.v[i];if(kv.type===type||!typesOf(i).some(x=>x.id===type))return false;
 let nk;const lvl=kv.type=='drum'?{drive:kv.p.drive||0,send:kv.p.send||0,level:kv.p.level==null?.7:kv.p.level}:clone(kv.mix||{drive:0,send:0,level:.7});
 if(type=='drum'){nk=clone(defKit().v[i]);Object.assign(nk.p,{drive:lvl.drive,send:lvl.send,level:lvl.level});}
 else{const m=modOf(type),mix=kv.type=='drum'?Object.assign({drive:0},m&&m.mix||{},{level:lvl.level,send:lvl.send}):lvl;nk=synthDef(type,m&&m.root!=null?m.root:ROOTS[type]||60,mix);}
 nk.fx=Object.assign(fxDef(),kv.fx||{});const pl=playerOf(i);if(pl&&pl.allOff&&ctx)pl.allOff(API,i);
 S.kit.v[i]=nk;syncKinds();pushParams(i);applyParams();emit({type:'kit',v:i});return true;}
function setFx(path,v){const[a,b]=path.split('.');S.kit[a][b]=v;applyParams();}
// noms des boutons selon le mode (pour la future interface et les contrôleurs)
function labels(i){const kv=S.kit.v[i],m=modOf(kv.type);if(m&&m.labels)return typeof m.labels=='function'?m.labels(kv):m.labels;if(kv.type=='animal')return ALABELS[AMODES[kv.p.mode|0]];if(kv.type=='voix')return kv.p.lang>0?VLABELS.words:VLABELS.off;
 if(kv.type=='drum')return[['algo','mode','tune','decay'],['p1','p2','click','noise']];if(kv.type=='fm')return[['alg','op1.ratio','op2.ratio','op2.lvl'],['op3.lvl','op4.lvl','op4.fb','bright']];return[['eng','chord','det','uni'],['cut','res','evo','chorus']];}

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
function sched(hz){hz=hz==null?ctx.currentTime+.12:hz;if(!O)postPfxCfg();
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
async function play(){await init();if(playing)stop();prime();begin(ctx.currentTime+.08);playing=1;timer=setInterval(()=>sched(),20);sched();postClk();}
function stop(){playing=0;clearInterval(timer);timer=null;allOff();curLock.fill(null);if(pend>=0){const k=pend;pend=-1;swapPat(k);}postClk();}
// [interface] tempo et origine de la grille pour les effets calés sur le tempo (effets de jeu, LFO des inserts)
const pfxCfg=()=>Object.assign(pfxpDef(),S.kit.pfxp||{},{shuf:S.pat.shuf||0});let pfxSig='';
function postPfxCfg(){if(!G||!G.pfx)return;const c=pfxCfg(),s=JSON.stringify(c);if(G===LIVE&&s===pfxSig)return;if(G===LIVE)pfxSig=s;G.pfx.port.postMessage({y:'cfg',cf:c});}
function postClk(){if(!G||O||!ctx)return;const run=playing?1:0,t0=run?master.next-master.tick*base16():ctx.currentTime,m={y:'clk',bpm:S.bpm,t0,run,shuf:S.pat.shuf||0};
 if(G.pfx)G.pfx.port.postMessage(m);for(const V of G.V)if(V.ins)V.ins.port.postMessage(m);}
function resyncTrack(i){if(!playing)return;const T=S.pat.t[i],r=trk[i],k=DIVS[T.div]/MULS[T.mul],p=master.tick-master.c0;r.tick=Math.max(0,Math.ceil(p/k-1e-6));r.next=master.next+(r.tick*k-p)*base16();}
function setBpm(b){S.bpm=clamp(b,20,420);applyParams();postClk();}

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
 else if(t=='nappe')Object.assign(p,{eng:R()*4|0,chord:R()*15|0,inv:R()*3|0,spread:R()<.3?R():0,uni:1+(R()*8|0),det:u(0,35),width:R(),sub:R()<.4?R()*.6:0,mid:R()*.5,tex:R(),evo:R(),evoAmt:R(),fbreath:R()*.7,chorus:R()*.7,atk:u(.01,1.5),rel:u(.2,2.5),cut:200*Math.pow(70,R()),res:R()*.6,envAmt:u(-.3,.6),ftype:R()<.75?0:pick([1,2,5,6])});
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
  midi.acc.onstatechange=midi.bind;midi.bind();midi.status='MIDI actif';return true;},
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
async function preview(i,o={}){const kv=S.kit.v[i],sr=o.sr||22050,sec=o.sec||.7,pl=playerOf(i);
 if(pl&&pl.preview)return pl.preview(i,{sr,sec},API);
 if(kv.type=='drum'){const P={algo:kv.algo,mode:kv.mode,nt:0,q:S.quant};for(const k of RK)P[k]=clamp(kv.p[k]);return{d:DSP.render(P,sr),sr};}
 const c=new OfflineAudioContext(1,Math.ceil(sec*sr),sr);await loadWorklet(c);const nt=o.note||kv.root;
 const nd=new AudioWorkletNode(c,'tb-synth',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{kind:kv.type,params:clone(kv.p),events:[{y:'on',n:nt,v:.85,t:0},{y:'off',n:nt,t:sec*.62}]}});
 nd.connect(c.destination);const b=await c.startRendering();return{d:b.getChannelData(0),sr};}
// morphing : réglages appliqués sans entrée d'historique (le geste se valide à la fin)
function morphSet(i,o){const kv=S.kit.v[i];if(!o||o.type!==kv.type)return;
 if(kv.type=='drum'){for(const k of['algo','mode','filt'])if(o[k]!=null)kv[k]=o[k];Object.assign(kv.p,o.p);}
 else{kv.p=o.p;if(o.mix)Object.assign(kv.mix,o.mix);if(o.root!=null)kv.root=o.root;pushParams(i);}
 if(o.fx)kv.fx=Object.assign(kv.fx||fxDef(),o.fx);applyParams();}
function hasNotes(i){const T=S.pat.t[i];for(let k=0;k<T.len;k++)if(T.s[k].on)return true;return false;}

/* ============================ RENDU HORS LIGNE + WAV ============================ */
// TB.render(secondes, {pattern:true|false, fn:(api)=>{...}, sr}) → AudioBuffer. Aucun besoin d'interface.
async function render(sec,opt={}){const sr=opt.sr||48000,c=new OfflineAudioContext(2,Math.ceil(sec*sr),sr);await loadWorklet(c);
 const prevG=G,prevPlaying=playing,saveT=trk.map(r=>({...r})),saveM={...master},saveL={...lfoSt};
 const g=buildGraph(c);use(g);O={ev:Array.from({length:NV},()=>[]),evB:Array.from({length:NV},()=>[])};lfoSt.t=0;lfoSt.ph=0;
 try{applyParams();
  if(opt.pattern){begin(.05);playing=1;sched(sec);playing=prevPlaying;}
  if(opt.fn)opt.fn({noteOn:(i,n,v,t)=>noteOn(i,n,v,t),noteOff:(i,n,t)=>noteOff(i,n,t),hit:(i,t,v=1,nt=0)=>drumHit(i,t,v,null,nt),setParam:(i,k,v,t)=>setParam(i,k,v,t),post:(i,m)=>post(i,m)});
  for(let i=0;i<NV;i++)if(KIND[i]!='drum'&&!playerOf(i)){const ev=O.ev[i].slice().sort((a,b)=>a.t-b.t);mkNode(i,ev);}
  for(let i=0;i<NV;i++){const B=S.kit.mb[i];if(B&&B.type!='drum'){const ev=O.evB[i].slice().sort((a,b)=>a.t-b.t);mkNodeB(i,ev);}}
  O=null;const buf=await c.startRendering();return buf;}
 finally{O=null;if(prevG)use(prevG);else{G=null;ctx=null;}trk.forEach((r,i)=>Object.assign(r,saveT[i]));Object.assign(master,saveM);Object.assign(lfoSt,saveL);}}
function wav(buf){const ch=buf.numberOfChannels,n=buf.length,sr=buf.sampleRate,b=new ArrayBuffer(44+n*ch*2),v=new DataView(b);let o=0;
 const w=s=>{for(let i=0;i<s.length;i++)v.setUint8(o++,s.charCodeAt(i));},u32=x=>{v.setUint32(o,x,true);o+=4;},u16=x=>{v.setUint16(o,x,true);o+=2;};
 w('RIFF');u32(36+n*ch*2);w('WAVE');w('fmt ');u32(16);u16(1);u16(ch);u32(sr);u32(sr*ch*2);u16(ch*2);u16(16);w('data');u32(n*ch*2);
 const D=[...Array(ch)].map((_,k)=>buf.getChannelData(k));for(let i=0;i<n;i++)for(let k=0;k<ch;k++){const x=Math.max(-1,Math.min(1,D[k][i]));v.setInt16(o,x<0?x*32768:x*32767,true);o+=2;}
 return new Blob([b],{type:'audio/wav'});}
function meter(){if(!G)return-120;const a=new Float32Array(G.an.fftSize);G.an.getFloatTimeDomainData(a);let s=0;for(const x of a)s+=x*x;return 10*Math.log10(s/a.length+1e-12);}
// [interface] analyse par piste : forme d'onde et niveau (dB) de la piste i
const SCB=new Float32Array(512);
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
function save(){try{localStorage.setItem(KEY,toJSON());return true;}catch(e){return false;}}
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
 morph:{x:i=>S.kit.mx[i]||0,set:setMorphX,b:i=>S.kit.mb[i]?clone(S.kit.mb[i]):null,has:i=>!!S.kit.mb[i],types:typesB,setB:(i,o)=>act(()=>setB(i,o)),clear:i=>act(()=>setB(i,null)),
  swap:i=>act(()=>swapB(i)),rand:(i,t)=>act(()=>randB(i,t)),copy:(i,j)=>act(()=>copyB(i,j)),canSwap:i=>{const A=S.kit.v[i],B=S.kit.mb[i];return!!B&&(B.type===A.type||typesOf(i).some(x=>x.id===B.type))&&typesB().includes(A.type);}},
 mastering:{presets:MPRE.map(p=>({n:p.n,m:p.m})),get state(){return MSTR.st},params:mstrParams,reset:()=>{if(G&&G.mst)G.mst.port.postMessage({y:'reset'});}},
 undo,redo,commit,save,load,toJSON,restoreLocal,midi,render,wav,stats,meter,scope,level,ctl,defaults:{kit:defKit,pat:demoPat},DSP};})();
if(typeof self!=='undefined')self.TB=TB;
