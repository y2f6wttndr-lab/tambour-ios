/* TAMBOUR·5 — moteur · Transport : programmation (sched), lecture, arrêt, horloge des effets, tempo.
 * Morceau du moteur : assemblé avec les autres dans www/moteur/moteur.js par « node outils/assembler.js » (voir sources/moteur/LISEZMOI.md).
 */
function nextBar(){const q=master.tick%16;return master.next+(q?16-q:0)*base16();}
// [LANCEMENT] quand le pattern demandé part : 0 LIBRE (au pas suivant, sans revenir au début), 1 au temps suivant (sans revenir au début),
// 2 / 3 / 4 = à la prochaine mesure, 2 mesures, 4 mesures (le pattern repart du début), 5 = à la fin du pattern en cours
const LAUNCH_N=['LIBRE','1 TEMPS','1 MESURE','2 MESURES','4 MESURES','FIN DU PATTERN'];
function launchAt(){const m=S.launch==null?2:S.launch|0,cyc=16*Math.ceil(Math.max(...S.pat.t.map(x=>x.len))/16),q=[1,4,16,32,64,cyc][m]||16,
 rel=m===5?master.c0:0,r=((master.tick-rel)%q+q)%q;return master.next+(r?q-r:0)*base16();}
function onCycle(t){master.cyc++;const kv=S.kit.v[4];if(kv.p.lang>0&&kv.p.loop>0&&master.cyc%kv.p.loop==0)post(4,{y:'syl',i:0,t});}
function sched(hz){hz=hz==null?ctx.currentTime+.16:hz;if(!O)postPfxCfg();
 if(pend>=0){const tb=launchAt();if(tb<hz){schedTo(tb);const k=pend;pend=-1;swapPat(k);if((S.launch==null?2:S.launch|0)>=2){trk.forEach(r=>{r.tick=0;r.next=tb;r.lk=null;r.cp=0;r.cs=0;r.cyc=0;r.con=0});master.c0=master.tick;master.cyc=0;}emit({type:'slot',k,t:tb});}}
 schedTo(hz);}
function schedTo(hz){
 while(master.next<hz){const cyc=16*Math.ceil(Math.max(...S.pat.t.map(x=>x.len))/16);
  const mt=master.tick-master.c0;if(mt>0&&mt%cyc==0)onCycle(master.next);if(master.tick%4==0){emit({t:master.next,type:'beat'});if(!O&&METRO.mode&&(METRO.mode==1||recFlag))click(master.next,master.tick%16==0);}master.tick++;master.next+=base16();}
 S.pat.t.forEach((T,i)=>{const r=trk[i];let guard=0;while(r.next<hz&&guard++<4096)stepTrack(i,T,r);});
 if(!O){lfoAdvance(ctx.currentTime);applyCont(ctx.currentTime);arpSched(hz);}}
function begin(t0){trk.forEach(r=>{r.tick=0;r.next=t0;r.lk=null;r.cp=0;r.cs=0;r.cyc=0;r.con=0});master.tick=0;master.c0=0;master.cyc=0;master.next=t0;
 lfoAdvance(ctx.currentTime);if(S.kit.lfo.sync)lfoSt.ph=-(t0-lfoSt.t)*lfoHz();}
function prime(){for(let v=0;v<4;v++){if(LAST.has(v)||S.kit.v[v].type!='drum')continue;const T=S.pat.t[v],st=T.s.slice(0,T.len).find(x=>x.on);if(!st)continue;const kv=S.kit.v[v],P={algo:kv.algo,mode:kv.mode,nt:st.nt||0,q:S.quant};for(const k of RK)P[k]=clamp(kv.p[k]);getBuf(v,P,false);}}
async function play(){await init();if(playing)stop();prime();begin(ctx.currentTime+.08);playing=1;arpResync();timer=setInterval(()=>sched(),25);sched();postClk();}
function stop(){playing=0;clearInterval(timer);timer=null;allOff();curLock.fill(null);if(pend>=0){const k=pend;pend=-1;swapPat(k);}postClk();arpEnsure();}
// [interface] tempo et origine de la grille pour les effets calés sur le tempo (effets de jeu, LFO des inserts)
const pfxCfg=()=>Object.assign(pfxpDef(),S.kit.pfxp||{},{shuf:S.pat.shuf||0});let pfxSig='';
function postPfxCfg(){if(!G||!G.pfx)return;const c=pfxCfg(),s=JSON.stringify(c);if(G===LIVE&&s===pfxSig)return;if(G===LIVE)pfxSig=s;G.pfx.port.postMessage({y:'cfg',cf:c});if(G.djfx)G.djfx.port.postMessage({y:'cfg',cf:c});}
function postClk(){if(!G||O||!ctx)return;const run=playing?1:0,t0=run?master.next-master.tick*base16():ctx.currentTime,m={y:'clk',bpm:S.bpm,t0,run,shuf:S.pat.shuf||0};
 if(G.pfx)G.pfx.port.postMessage(m);if(G.djfx)G.djfx.port.postMessage(m);for(const V of G.V)if(V.ins)V.ins.port.postMessage(m);}
function resyncTrack(i){if(!playing)return;const T=S.pat.t[i],r=trk[i],k=DIVS[T.div]/MULS[T.mul],p=master.tick-master.c0;r.tick=Math.max(0,Math.ceil(p/k-1e-6));r.next=master.next+(r.tick*k-p)*base16();r.cs=r.tick;}
function setBpm(b){S.bpm=clamp(b,20,420);applyParamsSoon();postClk();}
