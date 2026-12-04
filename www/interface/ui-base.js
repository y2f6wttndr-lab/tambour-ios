/* TAMBOUR·5 — interface tactile · style « GA-1 » (panneau crème, touches en caoutchouc, écran ambre, ampoules, papier perforé)
 * Les matières sont des images rendues (dossier img/) ; le CSS ne fait que les placer.
 * Licence : GPL-3.0 (voir CREDITS.md). */
:root { --lbl: 'Barlow Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif; --lcd: 'Share Tech Mono', 'Courier New', monospace; --amb: #FFB13D; }
* { -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; height: 100%; background: #16110C; overflow: hidden; }
body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: none; font-family: var(--lbl); overscroll-behavior: none; }
button { font-family: inherit; -webkit-appearance: none; appearance: none; }
img { -webkit-user-drag: none; }

#app { position: absolute; left: 0; top: 0; width: 1180px; height: 820px; transform-origin: 0 0; box-sizing: border-box; padding: 14px 36px; border-radius: 18px; overflow: hidden;
  background: #E2DED6 url(img/panel.jpg) 0 0 / 1180px 820px no-repeat; display: flex; flex-direction: column; gap: 12px; color: #1E1E1E; touch-action: none; }
.vignette { position: absolute; inset: 0; z-index: 4; pointer-events: none; background: radial-gradient(ellipse at 55% 40%, rgba(0,0,0,0) 62%, rgba(30,18,8,.10) 100%); }
.tx-paper { background: #EDE5D2 url(img/papier.jpg) 0 0 / 300px 300px; }

/* ---------- touches ---------- */
.key { position: relative; flex: none; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: transparent; cursor: pointer; touch-action: none; }
.key img { position: absolute; pointer-events: none; transition: transform .05s; }
.key span { position: relative; font: 700 12px var(--lbl); letter-spacing: .07em; color: #2E2924; text-shadow: 0 1px 0 rgba(255,255,255,.35); white-space: nowrap; pointer-events: none; }
.key.on span { color: #3A1E06; text-shadow: 0 1px 0 rgba(255,240,200,.45); }
.key span.ico { font: 700 15px sans-serif; color: #24160A; opacity: .85; }
.key.down img { transform: translateY(1px) scale(.985); filter: brightness(.95); }
.key.down span { transform: translateY(1px); }
.key.tr::after { content: ''; position: absolute; inset: -6px; border-radius: 14px; pointer-events: none; opacity: 0; transition: opacity .12s; mix-blend-mode: screen;
  background: radial-gradient(circle, rgba(255,214,140,.75), rgba(255,160,60,0) 68%); }
.key.tr.lit::after { opacity: 1; }
.key.tr.rec::after { background: radial-gradient(circle, rgba(255,140,110,.8), rgba(255,60,30,0) 68%); }
.key.cap span.ico { font-size: 14px; color: #0E2234; }

/* ---------- barre du haut ---------- */
.top { position: relative; z-index: 2; height: 76px; flex: none; display: flex; align-items: center; gap: 9px; }
.tabs { display: flex; gap: 7px; }
.tubes { position: relative; width: 88px; height: 64px; border-radius: 3px; overflow: hidden; flex: none; box-shadow: 0 0 0 1px rgba(40,30,20,.55), 0 1px 0 1px rgba(255,255,255,.75); }
.tube-glow { position: absolute; inset: 0; mix-blend-mode: screen; opacity: .2; transition: opacity .08s linear;
  background: radial-gradient(ellipse at 28% 62%, rgba(255,150,50,.55), rgba(255,120,30,0) 45%), radial-gradient(ellipse at 72% 62%, rgba(255,150,50,.55), rgba(255,120,30,0) 45%); }
.tube-flicker { position: absolute; inset: 0; mix-blend-mode: screen; background: radial-gradient(ellipse at 50% 55%, rgba(255,170,80,.16), rgba(255,170,80,0) 70%); animation: flicker 3.4s ease-in-out infinite; }
@keyframes flicker { 0%,100% { opacity: 1 } 42% { opacity: .75 } 47% { opacity: .95 } 71% { opacity: .85 } }
.brand { position: relative; width: 128px; height: 60px; flex: none; box-sizing: border-box; padding: 0 11px; display: flex; flex-direction: column; justify-content: center; box-shadow: 0 0 0 1px rgba(60,45,30,.22), 0 2px 3px rgba(0,0,0,.18); }
.brand { overflow: hidden; }
.brand .b1 { font: 800 20px var(--lbl); color: #1C1A18; line-height: 1; opacity: .92; white-space: nowrap; letter-spacing: -.01em; }
.brand .b2 { font: 700 9px var(--lbl); letter-spacing: .22em; color: #2E2B28; margin-top: 3px; opacity: .85; }
.smc-grp { display: flex; align-items: center; gap: 6px; }
.smc-grp .lbl { font: 700 12px var(--lbl); letter-spacing: .14em; color: #1E1E1E; opacity: .9; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.smc-led { width: 7px; height: 7px; border-radius: 50%; background: #4a3f33; box-shadow: inset 0 1px 1px rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.6); }
.smc-led.on { background: #9CF5A6; box-shadow: 0 0 6px #63E27A, 0 1px 0 rgba(255,255,255,.6); }
.transport { display: flex; gap: 6px; align-items: center; }
.lcd { position: relative; box-sizing: border-box; border-radius: 4px; overflow: hidden; background: #0B0907; box-shadow: inset 0 0 6px #000, 0 0 0 2px #2B2B2B, 0 1px 0 2px rgba(255,255,255,.7); }
.bpm { width: 56px; height: 44px; margin-left: 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; touch-action: none; cursor: ns-resize; }
.bpm .k { font: 400 9px var(--lcd); letter-spacing: .2em; color: #C98E3E; }
.bpm .v { font: 400 19px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.6); }
.bpm .beat { position: absolute; right: 4px; top: 4px; width: 4px; height: 4px; border-radius: 50%; background: #3a2610; }
.bpm .beat.on { background: var(--amb); box-shadow: 0 0 5px var(--amb); }
.bpm .glare { position: absolute; inset: 0; background: linear-gradient(165deg, rgba(255,255,255,.12), rgba(255,255,255,0) 40%); pointer-events: none; }
.bpm.touch { box-shadow: inset 0 0 6px #000, 0 0 0 2px #6b4a18, 0 1px 0 2px rgba(255,255,255,.7); }

/* ---------- écrans ---------- */
.screen { position: relative; z-index: 1; flex: 1; min-height: 0; }
.scr { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 12px; }
.scr.hidden { display: none; }
.sec { height: 18px; flex: none; display: flex; align-items: center; gap: 10px; }
.sec-t { font: 700 12px var(--lbl); letter-spacing: .14em; color: #1E1E1E; opacity: .9; white-space: nowrap; }
.rule { flex: 1; height: 1.5px; background: #2A2A2A; opacity: .85; box-shadow: 0 1px 0 rgba(255,255,255,.6); }

/* ---------- écran d'édition (verre ambré) ---------- */
.edit { position: relative; height: 228px; flex: none; }
.ed-inner { position: absolute; left: 10px; top: 10px; width: 1088px; height: 208px; border-radius: 6px; overflow: hidden; box-sizing: border-box; padding: 10px 14px; display: flex; gap: 14px;
  background: radial-gradient(ellipse at 45% 40%, #251A10 0, #0B0806 80%); }
.ed-glass { position: absolute; left: 10px; top: 10px; width: 1088px; height: 208px; border-radius: 6px; pointer-events: none; }
.ed-bezel { position: absolute; left: -14px; top: -14px; width: 1136px; height: 256px; pointer-events: none; }
.ed-left { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ed-head { height: 20px; display: flex; justify-content: space-between; align-items: center; }
.ed-pages { display: flex; align-items: center; gap: 8px; }
.chip { border: 1px solid var(--amb); background: transparent; color: var(--amb); font: 700 11px var(--lbl); letter-spacing: .1em; padding: 1px 8px; border-radius: 2px; text-shadow: 0 0 5px rgba(255,170,60,.7); cursor: pointer; white-space: nowrap; touch-action: none; }
.chip.solid { background: var(--amb); color: #170F06; text-shadow: none; box-shadow: 0 0 10px rgba(255,170,60,.55); font-size: 12px; letter-spacing: .08em; padding: 2px 10px; }
.chip.down { filter: brightness(1.25); }
.chip-a { border: 0; background: transparent; color: var(--amb); font: 700 13px sans-serif; padding: 0 6px; height: 20px; text-shadow: 0 0 5px rgba(255,170,60,.7); cursor: pointer; touch-action: none; }
.lcdt { font: 400 12px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; cursor: pointer; }
canvas.scope { display: block; width: 482px; height: 164px; }
.ed-env { width: 190px; flex: none; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
canvas.env { display: block; width: 190px; height: 164px; border: 1px solid rgba(255,177,61,.6); box-sizing: border-box; }
.ed-knobs { width: 360px; flex: none; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 8px; align-content: center; }
.ak { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 2px 0; border-radius: 4px; touch-action: none; cursor: ns-resize; min-width: 0; }
.ak.touch { background: rgba(255,177,61,.09); }
.ak.empty { opacity: .25; pointer-events: none; }
.ak-svg { filter: drop-shadow(0 0 2.5px rgba(255,170,60,.8)); pointer-events: none; }
.ak-lr { max-width: 84px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font: 400 11px var(--lcd); color: #F2C27A; pointer-events: none; }
.ak-vp { color: #BFE7FF; text-shadow: 0 0 4px rgba(120,210,255,.8); }
.ak-v { font: 400 12px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; pointer-events: none; }

/* ---------- tranches ---------- */
.bottom { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.cols { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); }
.strip { box-sizing: border-box; padding: 0 8px; border-left: 1.5px solid rgba(30,30,30,.5); display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 0; }
.strip:first-child { border-left: none; }
.shead { width: 100%; display: flex; align-items: center; gap: 5px; cursor: pointer; touch-action: none; }
.bulb { position: relative; flex: none; width: 22px; height: 22px; }
.bulb img { position: absolute; left: -8px; top: -8px; width: 38px; height: 38px; pointer-events: none; }
.bulb .bulb-on { opacity: 0; transition: opacity .32s ease-out; }
.snm { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.pl { height: 24px; display: flex; align-items: center; justify-content: center; background: url(img/plate.png) 0 0 / 100% 100%; font: 700 12px var(--lbl); letter-spacing: .06em; color: #ECE9E2; opacity: .96; white-space: nowrap; overflow: hidden; }
.cbar { height: 3px; border-radius: 1px; opacity: .8; }
.sel .pl { color: #FFD58A; text-shadow: 0 0 6px rgba(255,170,60,.85); }
.soloed-out .pl, .muted .pl { opacity: .55; }
.fzone { position: relative; width: 122px; height: 166px; flex: none; box-shadow: 0 0 0 1px rgba(60,40,20,.35), 0 1px 0 1px rgba(255,255,255,.7); touch-action: none; cursor: ns-resize; }
.fcap { position: absolute; left: 31px; width: 60px; height: 40px; pointer-events: none; }
.fzone.touch .fcap { filter: brightness(1.06); }
.fghost { position: absolute; left: 22px; width: 78px; height: 2px; margin-top: -1px; background: #8FD3FF; box-shadow: 0 0 6px #6CC4FF; border-radius: 1px; pointer-events: none; display: none; }
.k4, .k2 { display: grid; grid-template-columns: 58px 58px; gap: 6px; }
.oled { position: relative; overflow: hidden; box-sizing: border-box; background: #050607; border-radius: 4px; box-shadow: inset 0 0 8px #000, 0 0 0 2px #262626, 0 1px 0 2px rgba(255,255,255,.7); flex: none; }
.oled.small { width: 122px; height: 26px; display: flex; align-items: center; gap: 6px; padding: 0 6px; }
canvas.spark { width: 58px; height: 14px; position: relative; filter: drop-shadow(0 0 2px rgba(120,210,255,.9)); }
.otx { position: relative; font: 400 11px var(--lcd); color: #DDF6FF; text-shadow: 0 0 4px rgba(120,210,255,.8); white-space: nowrap; overflow: hidden; }
.otx.row { display: flex; justify-content: space-between; }
.otx.pre { color: #BFE7FF; }
.pix { position: absolute; inset: 0; pointer-events: none; background-image: repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 1px, transparent 1px 2px), repeating-linear-gradient(90deg, rgba(0,0,0,.35) 0 1px, transparent 1px 2px); }
.pix::after { content: ''; position: absolute; inset: 0; background: linear-gradient(160deg, rgba(255,255,255,.1), rgba(255,255,255,0) 40%); }
.kfil { width: 122px; display: flex; align-items: center; gap: 4px; }
.k62 { position: relative; flex: none; width: 62px; height: 62px; touch-action: none; cursor: ns-resize;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 62 62'%3E%3Cpath d='M12.6 49.4L9.8 52.2 M6.3 39.0L2.5 40.3 M5.3 26.9L1.4 26.3 M10.0 15.7L6.7 13.4 M19.2 7.8L17.4 4.3 M31.0 5.0L31.0 1.0 M42.8 7.8L44.6 4.3 M52.0 15.7L55.3 13.4 M56.7 26.9L60.6 26.3 M55.7 39.0L59.5 40.3 M49.4 49.4L52.2 52.2' stroke='%232A2A2A' stroke-width='1.3' stroke-linecap='round' opacity='.85' fill='none'/%3E%3C/svg%3E") 0 0 / 62px 62px; }
.k62 img { position: absolute; left: 0; top: 0; width: 62px; height: 62px; pointer-events: none; }
.rotor { position: absolute; left: 10px; top: 10px; width: 42px; height: 42px; pointer-events: none; }
.rotor i { position: absolute; left: 19.5px; top: 6px; width: 3px; height: 10px; border-radius: 2px; background: #2A1C0C; box-shadow: 0 1px 0 rgba(255,235,190,.5); }
.k62.touch img { filter: brightness(1.04); }
.kl { display: block; font: 700 11px var(--lbl); letter-spacing: .12em; color: #1E1E1E; opacity: .9; }
.kv { display: block; font: 600 11px var(--lbl); color: #4A4A4A; white-space: nowrap; }
/* SMC branché */
.oled.big { width: 122px; height: 82px; padding: 6px 7px; display: flex; flex-direction: column; gap: 3px; }
.strip.sel .oled.big { box-shadow: inset 0 0 8px #000, 0 0 0 2px #262626, 0 0 0 3.5px rgba(255,177,61,.75), 0 0 10px 3px rgba(255,170,60,.35); }
.obar { position: relative; height: 6px; flex: none; background: repeating-linear-gradient(90deg, rgba(221,246,255,.16) 0 4px, transparent 4px 6px); }
.obar-f { height: 6px; background: repeating-linear-gradient(90deg, #DDF6FF 0 4px, transparent 4px 6px); box-shadow: 0 0 5px rgba(120,210,255,.7); }
.tray { position: relative; width: 122px; height: 148px; flex: none; box-shadow: 0 0 0 1px rgba(60,40,20,.35), 0 1px 0 1px rgba(255,255,255,.7); }
.pad { position: absolute; width: 51px; height: 64px; padding: 0; border: 0; background: transparent; border-radius: 9px; cursor: pointer; touch-action: none; }
.pad:nth-of-type(1) { left: 6px; top: 6px; } .pad:nth-of-type(2) { left: 65px; top: 6px; } .pad:nth-of-type(3) { left: 6px; top: 78px; } .pad:nth-of-type(4) { left: 65px; top: 78px; }
.pad img { position: absolute; left: -14px; top: -14px; width: 79px; height: 92px; pointer-events: none; transition: transform .05s; }
.pad .pw, .pad .pr { opacity: 0; transition: opacity .3s ease-out; }
.pad.warm .pw, .pad.red .pr { opacity: 1; transition: opacity .05s; }
.pad.down img { transform: scale(.975); }
.pad span { position: absolute; left: 7px; top: 5px; font: 700 11px var(--lbl); letter-spacing: .06em; color: rgba(255,236,214,.72); pointer-events: none; }
.pad.warm span, .pad.red span { color: rgba(60,20,0,.75); }
.pres { display: flex; flex-direction: column; gap: 4px; align-items: center; }
.smc-mark { margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: 3px; padding-bottom: 2px; }
.smc-mark span { font: 700 10px var(--lbl); letter-spacing: .12em; color: #1E1E1E; opacity: .9; }
.smc-mark .dots { width: 0; height: 12px; border-left: 2px dotted #2A2A2A; }
.smc-mark .arrow { width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 7px solid #2A2A2A; }

/* ---------- séquenceur ---------- */
.scr.seq { gap: 6px; }
.seq-head { height: 62px; flex: none; display: flex; align-items: center; gap: 6px; }
.seq-head .kfil { width: auto; }
.seq-head .pgk { position: relative; }
.seq-head .pgk span { font-size: 10px; letter-spacing: 0; }
.pgled { position: absolute; right: 4px; top: 4px; width: 5px; height: 5px; border-radius: 50%; background: rgba(60,40,20,.25); pointer-events: none; }
.pgk.play .pgled { background: #FFB13D; box-shadow: 0 0 5px rgba(255,160,40,.9); }
.pgk.vide { opacity: .5; }
.vsep { width: 1.5px; height: 40px; background: rgba(30,30,30,.45); box-shadow: 1px 0 0 rgba(255,255,255,.5); margin: 0 2px; }
.seq-body { position: relative; flex: 1; min-height: 0; }
.paper { position: absolute; left: 160px; top: 0; width: 948px; height: 618px; border-radius: 2px;
  background: #E9E1CE url(img/seqpaper.jpg) -6px -4px / 960px 640px;
  box-shadow: 0 0 0 1px rgba(60,40,20,.35), 0 1px 0 1px rgba(255,255,255,.7), inset 0 0 18px rgba(80,50,20,.22); }
.ruler-row { position: relative; height: 14px; display: flex; gap: 10px; align-items: center; }
.ruler-row .sec-t { width: 150px; font-size: 10px; }
.ruler { position: relative; width: 948px; height: 14px; }
.ruler span { position: absolute; top: 1px; width: 52px; text-align: center; font: 700 11px var(--lcd); color: #5A4630; }
.ruler span.m { font-weight: 400; font-size: 9px; opacity: .55; }
.rows { display: flex; flex-direction: column; gap: 4px; }
.srow { position: relative; height: 72px; display: flex; gap: 10px; }
.rleft { width: 150px; flex: none; display: flex; flex-direction: column; justify-content: center; gap: 6px; }
.rinf { display: flex; align-items: center; justify-content: space-between; gap: 3px; }
.rinfo { flex: 1; min-width: 0; font: 600 10.5px/1.25 var(--lbl); color: #3A3A3A; letter-spacing: .03em; white-space: pre; overflow: hidden; text-overflow: ellipsis; cursor: pointer; touch-action: none; }
.srow.auv .rinfo { white-space: normal; color: #6A4512; font-size: 10px; line-height: 1.15; max-height: 36px; }
.auk.has span { color: #A0520E; }
.aulayer { position: absolute; left: 0; top: 0; width: 948px; height: 72px; display: none; pointer-events: none; }
.srow.auv .aulayer { display: block; }
.srow.auv .sb, .srow.auv .stx { display: none; }
.aucv { position: absolute; left: 0; top: 0; width: 948px; height: 72px; border-radius: 3px; }
.auph { position: absolute; left: 0; top: 0; width: 2px; height: 72px; margin-left: -1px; background: #FFE0A0; box-shadow: 0 0 6px rgba(255,170,60,.95); opacity: 0; will-change: transform; }
.auhint { position: absolute; left: 14px; top: 27px; font: 700 10.5px var(--lbl); letter-spacing: .06em; color: rgba(242,194,122,.78); }
.auval { position: absolute; right: 8px; top: 4px; font: 400 10px var(--lcd); color: #FFB13D; text-shadow: 0 0 4px rgba(255,170,60,.6); }
.auval.rec::before { content: '● REC  '; color: #FF6A4A; }
.addl { max-height: 250px; overflow: auto; }
.addl-r { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin: 4px 0; }
.addl-n { width: 100%; font: 700 10px var(--lbl); letter-spacing: .1em; color: #6A5A45; }
.top .tr.rec.lit.blink { animation: recblink 1s steps(2) infinite; }
@keyframes recblink { 50% { filter: brightness(.6); } }
.steps { position: relative; width: 948px; height: 72px; flex: none; touch-action: none; cursor: pointer; }
.sb { position: absolute; top: 2px; width: 52px; height: 52px; pointer-events: none; }
.sb.out { opacity: .26; }
.sb.ph { filter: drop-shadow(0 0 6px rgba(255,190,90,.95)); }
.stx { position: absolute; top: 56px; width: 54px; text-align: center; font: 400 10px var(--lcd); color: #4A3420; pointer-events: none; white-space: nowrap; }
.srow.muted .steps { opacity: .55; }
.srow.sel::before { content: ''; position: absolute; left: 156px; top: 10px; bottom: 10px; width: 3px; border-radius: 2px; background: var(--amb); box-shadow: 0 0 6px rgba(255,170,60,.8); }

/* ---------- réglages ---------- */
.scr.reg { flex-direction: row; gap: 22px; }
.rnav { width: 182px; flex: none; display: flex; flex-direction: column; align-items: center; gap: 12px; padding-top: 10px; }
.ver { width: 170px; margin-top: auto; margin-bottom: 6px; box-sizing: border-box; padding: 8px 11px; display: flex; flex-direction: column; gap: 2px; box-shadow: 0 0 0 1px rgba(60,45,30,.22), 0 2px 3px rgba(0,0,0,.18); }
.ver b { font: 800 18px var(--lbl); } .ver span { font: 600 10px var(--lbl); letter-spacing: .08em; color: #3a352f; }
.rscreen { position: relative; flex: 1; min-width: 0; margin: 10px 10px 10px 0; border-radius: 8px; overflow: hidden;
  background: radial-gradient(ellipse at 40% 30%, #241910 0, #0B0806 85%);
  box-shadow: inset 0 0 24px #000, 0 0 0 3px #161311, 0 0 0 9px #9C968B, 0 0 0 10px rgba(40,30,20,.5), 0 1px 0 10px rgba(255,255,255,.55); }
.rbody { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; padding: 18px 22px 28px; -webkit-overflow-scrolling: touch; touch-action: pan-y; scrollbar-width: thin; scrollbar-color: rgba(255,177,61,.5) transparent; }
.rglass { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(160deg, rgba(255,255,255,.07), rgba(255,255,255,0) 35%); }
.rtitle { display: inline-block; font: 700 14px var(--lbl); letter-spacing: .16em; background: var(--amb); color: #170F06; padding: 2px 12px; margin-bottom: 12px; border-radius: 2px; box-shadow: 0 0 12px rgba(255,170,60,.55); }
.rl { display: flex; align-items: center; gap: 14px; min-height: 40px; border-bottom: 1px solid rgba(255,177,61,.12); padding: 6px 0; flex-wrap: wrap; }
.rl.col { flex-direction: column; align-items: stretch; }
.rk { width: 200px; flex: none; font: 700 12px var(--lbl); letter-spacing: .12em; color: #F2C27A; }
.rk2 { font: 700 11px var(--lbl); letter-spacing: .1em; color: #F2C27A; }
.rv { flex: 1; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.rtxt { font: 400 13px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.55); }
.rnote { font: 400 12px var(--lbl); color: rgba(242,194,122,.7); }
.rpara { font: 400 13px/1.45 var(--lbl); color: rgba(242,194,122,.85); margin: 10px 0; max-width: 820px; }
.rbtn { border: 1px solid var(--amb); background: rgba(255,177,61,.06); color: var(--amb); font: 700 12px var(--lbl); letter-spacing: .08em; padding: 7px 12px; min-height: 34px; border-radius: 3px; text-shadow: 0 0 5px rgba(255,170,60,.55); cursor: pointer; touch-action: none; }
.rbtn.down { background: var(--amb); color: #170F06; text-shadow: none; }
.rbtn.warn { border-color: #FF7A5C; color: #FF9A80; }
.rbtn.x { padding: 4px 10px; min-height: 28px; }
.rscreen .seg { display: flex; flex-wrap: wrap; }
.rscreen .sbtn { border: 1px solid rgba(255,177,61,.6); background: transparent; color: #F2C27A; font: 700 11px var(--lbl); letter-spacing: .06em; padding: 7px 11px; margin: 0 -1px 0 0; min-height: 32px; cursor: pointer; touch-action: none; }
.rscreen .sbtn.on { background: var(--amb); color: #170F06; box-shadow: 0 0 8px rgba(255,170,60,.55); }
.hsw { display: flex; align-items: center; gap: 10px; }
.hs { position: relative; height: 26px; box-sizing: border-box; border: 1px solid rgba(255,177,61,.6); background: repeating-linear-gradient(90deg, rgba(255,177,61,.14) 0 6px, transparent 6px 8px); touch-action: none; cursor: ew-resize; }
.hs i { position: absolute; left: 0; top: 0; bottom: 0; background: repeating-linear-gradient(90deg, var(--amb) 0 6px, transparent 6px 8px); box-shadow: 0 0 6px rgba(255,170,60,.6); }
.sv { font: 400 12px var(--lcd); color: var(--amb); min-width: 76px; }
.stp { display: flex; align-items: center; gap: 8px; }
.stv { min-width: 150px; text-align: center; font: 400 13px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.55); }
.ports { display: flex; flex-direction: column; gap: 6px; }
.port { display: flex; align-items: center; gap: 12px; }
.led { width: 9px; height: 9px; border-radius: 50%; background: #3b2a12; flex: none; }
.led.on { background: var(--amb); box-shadow: 0 0 6px var(--amb); }
.pn { font: 400 13px var(--lcd); color: var(--amb); min-width: 280px; }
.mon { font: 400 12px/1.38 var(--lcd); color: #DDF6FF; text-shadow: 0 0 4px rgba(120,210,255,.6); background: #050607; border: 1px solid rgba(120,210,255,.3); padding: 8px 10px; height: 168px; overflow: hidden; margin: 0; white-space: pre; }
.maps { display: flex; flex-direction: column; margin-top: 8px; }
.mrow { display: grid; grid-template-columns: 250px 1fr 104px 96px 64px 40px; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(255,177,61,.12); font: 400 12px var(--lcd); color: var(--amb); }
.mrow.mh { font: 700 11px var(--lbl); color: #F2C27A; letter-spacing: .1em; }
.mrow.bi .src::after { content: ' · DÉFAUT'; opacity: .6; }
.mrow .tg { color: #FFD9A0; }
.mrow.smc { grid-template-columns: 230px 1fr; font: 400 13px var(--lbl); color: #F2C27A; }
.mrow.smc span:first-child { font: 400 12px var(--lcd); color: var(--amb); }

/* ---------- bulles (papier) ---------- */
.pop { position: absolute; z-index: 20; min-width: 220px; max-width: 560px; box-sizing: border-box; padding: 12px 14px 14px; border-radius: 6px; font-family: var(--lbl); color: #1E1E1E;
  background: #EFE7D5 url(img/papier.jpg) 0 0 / 300px 300px; box-shadow: 0 12px 30px rgba(0,0,0,.45), 0 0 0 1px rgba(60,45,30,.35), inset 0 1px 0 rgba(255,255,255,.7); }
.pop.wide { width: 540px; }
.pop.picker { width: 780px; max-width: 780px; }
.pop-t { font: 800 14px var(--lbl); letter-spacing: .07em; margin-bottom: 4px; }
.pop-v { font: 600 13px var(--lbl); color: #5a4a35; margin-bottom: 4px; }
.pop-m { font: 400 12px var(--lcd); color: #2f5577; }
.pop-s { font: 700 11px var(--lbl); letter-spacing: .12em; color: #5a4630; margin: 8px 0 4px; }
.pop-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
.pop-row .pop-s { margin: 0; }
.pbtn { background: #F6F0E2; border: 1px solid rgba(60,45,30,.45); border-radius: 5px; box-shadow: 0 2px 0 rgba(60,45,30,.35), inset 0 1px 0 #fff; font: 700 12px var(--lbl); letter-spacing: .06em; padding: 8px 12px; min-height: 36px; color: #2E2924; cursor: pointer; touch-action: none; }
.pbtn.down { transform: translateY(1px); box-shadow: 0 1px 0 rgba(60,45,30,.35), inset 0 1px 0 #fff; background: #ECE3CF; }
.pbtn.warn { color: #9a2a14; }
.pop .seg { display: flex; flex-wrap: wrap; gap: 4px; }
.pop .sbtn, .pk-s, .pk-i { background: #F6F0E2; border: 1px solid rgba(60,45,30,.4); border-radius: 4px; font: 700 11px var(--lbl); letter-spacing: .04em; padding: 6px 9px; min-height: 32px; color: #2E2924; cursor: pointer; touch-action: none; }
.pop .sbtn.on, .pk-s.on { background: #FFC96B; border-color: #8a5a10; box-shadow: inset 0 0 6px rgba(255,140,0,.55); }
.pop-big { font: 400 20px var(--lcd); min-width: 64px; text-align: center; }
input.txt { width: 100%; box-sizing: border-box; font: 500 14px var(--lbl); padding: 8px 10px; border: 1px solid rgba(60,45,30,.45); border-radius: 4px; background: #fffaf0; -webkit-user-select: text; user-select: text; touch-action: manipulation; }
.pk { display: flex; gap: 12px; margin-top: 6px; }
.pk-src { width: 150px; flex: none; display: flex; flex-direction: column; gap: 4px; }
.pk-list { flex: 1; height: 560px; overflow-y: auto; touch-action: pan-y; padding-right: 4px; }
.pk-g { display: flex; flex-wrap: wrap; gap: 4px; }
.pk-s { text-align: left; }

/* ---------- bandeau MIDI learn, messages, démarrage ---------- */
#learn { position: absolute; left: 36px; right: 36px; top: 14px; height: 50px; z-index: 30; display: none; align-items: center; justify-content: center; gap: 18px; border-radius: 6px; cursor: pointer;
  background: var(--amb); color: #170F06; font: 800 13px var(--lbl); letter-spacing: .08em; box-shadow: 0 0 18px rgba(255,170,60,.7), 0 4px 10px rgba(0,0,0,.35); animation: pulse 1.1s ease-in-out infinite; }
#learn.vis { display: flex; }
#learn small { font: 700 11px var(--lbl); letter-spacing: .12em; opacity: .7; }
@keyframes pulse { 0%,100% { filter: brightness(1) } 50% { filter: brightness(1.15) } }
#toast { position: absolute; left: 50%; bottom: 24px; z-index: 40; transform: translateX(-50%); padding: 9px 16px; border-radius: 5px; font: 700 13px var(--lbl); letter-spacing: .08em; opacity: 0; pointer-events: none; transition: opacity .25s;
  background: #EFE7D5 url(img/papier.jpg) 0 0 / 300px 300px; box-shadow: 0 8px 22px rgba(0,0,0,.4), 0 0 0 1px rgba(60,45,30,.35); white-space: nowrap; }
#toast.vis { opacity: 1; }
#start { position: absolute; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; background: rgba(22,15,9,.5); transition: opacity .5s; cursor: pointer; }
#start.gone { opacity: 0; pointer-events: none; }
#start .card { width: 440px; box-sizing: border-box; padding: 28px 30px; text-align: center; box-shadow: 0 16px 40px rgba(0,0,0,.5), 0 0 0 1px rgba(60,45,30,.35); border-radius: 4px; }
#start .st1 { font: 800 40px var(--lbl); color: #1C1A18; line-height: 1; }
#start .st0 { font: 700 11px var(--lbl); letter-spacing: .24em; color: #3a352f; margin-top: 6px; }
#start .st2 { display: inline-block; margin-top: 22px; font: 700 14px var(--lbl); letter-spacing: .16em; color: #3A1E06; padding: 8px 16px; border-radius: 4px; background: #FFC96B; box-shadow: 0 2px 0 rgba(60,45,30,.4), 0 0 14px rgba(255,170,60,.6); }
#start .st3 { margin-top: 16px; font: 500 12px/1.4 var(--lbl); color: #4a4036; }

/* ---------- mode léger ---------- */
body.leger .tube-flicker, body.leger #learn { animation: none; }
body.leger .ak-svg, body.leger .sb.ph, body.leger canvas.spark { filter: none; }
body.leger .bulb .bulb-on, body.leger .pad img { transition: none; }

/* ---------- clavier et tonalité ---------- */
.scr.clav { gap: 8px; }
.kb-head { height: 52px; flex: none; display: flex; align-items: center; gap: 6px; }
.kb-oct { min-width: 80px; text-align: center; font: 400 14px var(--lcd); color: var(--amb); background: #0E0A07; border-radius: 3px; padding: 10px 6px; text-shadow: 0 0 5px rgba(255,170,60,.7);
  box-shadow: inset 0 0 8px #000, 0 0 0 1px rgba(40,30,20,.6), 0 1px 0 1px rgba(255,255,255,.6); }
.kb-mid { flex: none; height: 268px; display: flex; gap: 14px; padding: 0 6px; }
.kb-scr { position: relative; margin: 6px 0; padding: 9px 13px; box-sizing: border-box; border-radius: 8px; overflow: hidden; min-width: 0;
  background: radial-gradient(ellipse at 40% 30%, #241910 0, #0B0806 85%);
  box-shadow: inset 0 0 24px #000, 0 0 0 3px #161311, 0 0 0 7px #9C968B, 0 0 0 8px rgba(40,30,20,.5), 0 1px 0 8px rgba(255,255,255,.55); }
.tn-scr { flex: 1.62; } .rec-scr { flex: 1; }
/* onglets ENREGISTREMENT / ARPÈGE du panneau du milieu, et réglages de l'arpège */
.kb-tabs { display: flex; gap: 6px; }
.kb-tab { border: 0; cursor: pointer; touch-action: none; }
.kb-tab.off { background: transparent; color: #F2C27A; box-shadow: inset 0 0 0 1px rgba(255,177,61,.5); }
.arp-body .tn-row { margin: 4px 0; } .arp-body .tn-k { width: 64px; } .arp-body .tn-k.sm { width: auto; margin-left: 6px; }
.arp-body .seg { flex: none; } .arp-body .seg.wrap { flex: 1 1 0; min-width: 0; }
.arp-body .sbtn { min-height: 26px; padding: 3px 6px; }
.kb-t { display: inline-block; font: 700 11px var(--lbl); letter-spacing: .16em; color: #170F06; background: var(--amb); padding: 1px 9px; border-radius: 2px; margin-bottom: 4px; box-shadow: 0 0 10px rgba(255,170,60,.5); }
.tn-row { display: flex; align-items: center; gap: 7px; margin: 5px 0; }
.tn-row.top { align-items: flex-start; }
.tn-k { width: 86px; flex: none; font: 700 10.5px var(--lbl); letter-spacing: .1em; color: #F2C27A; }
.tn-row.top .tn-k { padding-top: 7px; }
.tn-k.sm { width: auto; margin-left: 12px; }
.kb-scr .seg { display: flex; flex-wrap: wrap; gap: 3px; }
.kb-scr .sbtn { border: 1px solid rgba(255,177,61,.55); background: transparent; color: #F2C27A; font: 700 10px var(--lbl); letter-spacing: .02em; padding: 4px 6px; min-height: 30px; min-width: 30px; border-radius: 2px; cursor: pointer; touch-action: none; }
.kb-scr .sbtn.on { background: var(--amb); color: #170F06; box-shadow: 0 0 8px rgba(255,170,60,.55); }
.kb-scr .sbtn.down { background: rgba(255,177,61,.35); }
.tn-strip { display: flex; gap: 3px; }
.tn-c { width: 37px; text-align: center; font: 400 10.5px var(--lcd); padding: 5px 0; border-radius: 2px; color: rgba(242,194,122,.32); border: 1px solid rgba(255,177,61,.14); }
.tn-c.in { color: var(--amb); border-color: rgba(255,177,61,.6); text-shadow: 0 0 5px rgba(255,170,60,.6); }
.tn-c.root { background: var(--amb); color: #170F06; text-shadow: none; }
.tn-strip.off .tn-c { opacity: .45; }
.tn-note { font: 400 11.5px/1.35 var(--lbl); color: rgba(242,194,122,.72); margin-top: 3px; }
.kb-lcd { font: 400 15px var(--lcd); color: var(--amb); min-width: 100px; text-align: center; text-shadow: 0 0 5px rgba(255,170,60,.6); }
.kb-strip { display: grid; grid-template-columns: repeat(16, 1fr); gap: 2px; margin: 6px 0; }
.kb-cell { height: 42px; border: 1px solid rgba(255,177,61,.18); border-radius: 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; touch-action: none; cursor: pointer; overflow: hidden; }
.kb-cell b { font: 400 8px var(--lcd); color: rgba(242,194,122,.4); pointer-events: none; }
.kb-cell span { font: 400 9px var(--lcd); color: var(--amb); white-space: nowrap; pointer-events: none; }
.kb-cell.on { background: rgba(255,177,61,.13); }
.kb-cell.cur { box-shadow: inset 0 0 0 2px var(--amb), 0 0 8px rgba(255,170,60,.5); }
.kb-cell.ph { background: rgba(255,177,61,.38); }
.kb-cell.x { opacity: .22; }
.kbd-case { flex: 1; min-height: 0; position: relative; border-radius: 6px; padding-top: 12px; overflow: hidden;
  background: linear-gradient(#2C2824, #14120F); box-shadow: inset 0 2px 6px rgba(0,0,0,.8), 0 0 0 1px rgba(40,30,20,.6), 0 1px 0 1px rgba(255,255,255,.6); }
.kbd { position: relative; width: 1108px; height: 330px; touch-action: none; cursor: pointer; }
.kb-felt { position: absolute; left: 0; right: 0; top: -5px; height: 5px; background: linear-gradient(#7A2A20, #44120D); box-shadow: 0 1px 2px rgba(0,0,0,.6); pointer-events: none; z-index: 3; }
.kw { position: absolute; top: 0; height: 100%; margin-left: 1.5px; box-sizing: border-box; border-radius: 0 0 6px 6px; pointer-events: none;
  background: linear-gradient(180deg, #DCD5C6 0%, #F4F0E6 10%, #FBF8F1 72%, #EAE3D4 93%, #D3CAB7 100%);
  box-shadow: inset 0 -7px 0 #DDD4C2, inset 1px 0 0 rgba(255,255,255,.9), inset -1px 0 0 rgba(0,0,0,.16), 0 2px 2px rgba(0,0,0,.45); }
.kw.on { background: linear-gradient(180deg, #CFC8B9 0%, #E9E3D7 14%, #F0EBE0 85%, #D6CDBA 100%); box-shadow: inset 0 -2px 0 #CFC5B1, inset 0 8px 12px rgba(0,0,0,.2), 0 1px 1px rgba(0,0,0,.4); }
.kw.on::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: 5px; height: 3px; border-radius: 2px; background: var(--amb); box-shadow: 0 0 8px rgba(255,160,40,.9); }
.kw span { position: absolute; bottom: 16px; left: 0; right: 0; text-align: center; font: 700 11px var(--lbl); color: #6A6056; letter-spacing: .04em; }
.kw.out { background: linear-gradient(180deg, #C9C2B4 0%, #DCD6CA 12%, #E2DCD0 80%, #CBC2B0 100%); }
.kw.out span { opacity: .4; }
.kb { position: absolute; top: 0; height: 60%; z-index: 2; border-radius: 0 0 4px 4px; pointer-events: none;
  background: linear-gradient(180deg, #0C0B0A 0%, #262320 78%, #3B3733 91%, #181614 100%);
  box-shadow: inset 0 -6px 0 #121110, inset 1px 0 1px rgba(255,255,255,.16), 0 3px 4px rgba(0,0,0,.55); }
.kb.on { background: linear-gradient(180deg, #090807, #201D1A 92%, #121110); box-shadow: inset 0 -2px 0 #121110, 0 1px 2px rgba(0,0,0,.5); }
.kb.on::after { content: ''; position: absolute; left: 7px; right: 7px; bottom: 4px; height: 3px; border-radius: 2px; background: var(--amb); box-shadow: 0 0 8px rgba(255,160,40,.9); }
.kb.out { background: linear-gradient(180deg, #2C2A27, #4A4540 85%, #2B2825); }
.dot { position: absolute; left: 50%; bottom: 40px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; pointer-events: none; }
.kb .dot { bottom: 16px; }
.kw.in .dot, .kb.in .dot { background: rgba(255,177,61,.8); box-shadow: 0 0 6px rgba(255,170,60,.7); }
.kw.root .dot, .kb.root .dot { width: 12px; height: 12px; margin-left: -6px; background: #FFB13D; box-shadow: 0 0 10px rgba(255,160,40,.95); }
body.leger .kw.in .dot, body.leger .kb.in .dot, body.leger .kw.root .dot { box-shadow: none; }
.pop.xwide { width: 780px; max-width: 780px; }
.pop .tonal .tn-k { color: #5a4630; }
.pop .tonal .tn-c { color: rgba(60,45,30,.35); border-color: rgba(60,45,30,.18); }
.pop .tonal .tn-c.in { color: #2E2924; border-color: rgba(60,45,30,.55); text-shadow: none; }
.pop .tonal .tn-c.root { background: #FFC96B; border-color: #8a5a10; }
.pop .tonal .tn-note { color: #5a4a35; }

.memk span { font-size: 10px; letter-spacing: .04em; }
.brand .b2.pend { color: #B5621A; }
.pop.mem { max-height: 700px; overflow: auto; }
.mem-in { flex: 1; min-width: 0; height: 36px; padding: 0 10px; font: 700 14px var(--lbl); letter-spacing: .05em; color: #2E2924; background: #FBF8F1; border: 1px solid rgba(60,45,30,.4); border-radius: 3px; box-shadow: inset 0 1px 3px rgba(0,0,0,.18); text-transform: uppercase; }
.mem-grid { display: flex; flex-wrap: wrap; gap: 4px; max-height: 210px; overflow: auto; margin: 4px 0; }
.slots { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; margin: 8px 0; }
.slot { height: 64px; border-radius: 4px; border: 1px solid rgba(60,45,30,.35); background: linear-gradient(#EDE7DA, #D9D1C0); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; cursor: pointer; touch-action: manipulation;
  box-shadow: 0 2px 2px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.8); color: #6A5A45; }
.slot b { font: 700 20px var(--lbl); line-height: 1; }
.slot span { font: 400 9px var(--lcd); letter-spacing: .02em; white-space: nowrap; }
.slot.full { background: linear-gradient(#F3DDB0, #E2BF80); color: #3A2A14; }
.slot.cur { background: linear-gradient(#FFD27A, #FFAE3A); color: #2A1806; box-shadow: 0 0 10px rgba(255,160,40,.75), inset 0 1px 0 rgba(255,255,255,.7); }
.slot.pend { background: linear-gradient(#FFE6B0, #FFC36A); }
.slot:active { transform: translateY(1px); box-shadow: 0 1px 1px rgba(0,0,0,.25); }
.pbtn.on { background: #FFC96B; border-color: #8a5a10; box-shadow: 0 2px 0 rgba(120,70,10,.45), inset 0 0 6px rgba(255,140,0,.45); }
.pbtn.warn.on, .pbtn.warn { color: #9a2a14; }
/* ---------- zone séquences du clavier ---------- */
.kw.zq { background: linear-gradient(180deg, #B9AE98 0%, #D6CCB6 10%, #DED5C1 72%, #CBBFA6 93%, #B5A98F 100%); box-shadow: inset 0 -7px 0 #C2B69C, inset 1px 0 0 rgba(255,255,255,.6), inset -1px 0 0 rgba(0,0,0,.16), 0 2px 2px rgba(0,0,0,.45); }
.kw.zq b { position: absolute; bottom: 14px; left: 0; right: 0; text-align: center; font: 700 15px var(--lbl); color: #5A4C3A; }
.kb.zq { background: linear-gradient(180deg, #1C1712 0%, #3A3027 78%, #4E4236 91%, #241D16 100%); }
.kb.zq b { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font: 700 12px var(--lbl); color: #CDBEA6; }
.zq .zled { position: absolute; left: 50%; top: 22px; width: 9px; height: 9px; margin-left: -4.5px; border-radius: 50%; background: rgba(60,40,20,.25); box-shadow: inset 0 1px 1px rgba(0,0,0,.35); pointer-events: none; }
.kb.zq .zled { top: 16px; background: rgba(0,0,0,.45); }
.zq.full .zled { background: #B87A2A; box-shadow: 0 0 3px rgba(255,160,40,.5); }
.zq.cur .zled { background: #FFB13D; box-shadow: 0 0 9px rgba(255,160,40,.95); width: 12px; height: 12px; margin-left: -6px; }
.zq.pend .zled { background: #FFE0A0; box-shadow: 0 0 10px rgba(255,200,90,1); }
.zq.cur b { color: #8A4A08; }
.kb.zq.cur b { color: #FFC96B; }
.kw.zq.on { background: linear-gradient(180deg, #A99E88 0%, #C9BFA9 14%, #D0C6B1 85%, #B8AC93 100%); box-shadow: inset 0 -2px 0 #B3A68B, inset 0 8px 12px rgba(0,0,0,.2); }
.kb.zq.on { background: linear-gradient(180deg, #120E0A, #2C241C 92%, #1A140F); }
.kb-split { position: absolute; top: 0; height: 100%; background: linear-gradient(90deg, #1A1714, #2E2924 50%, #1A1714); box-shadow: inset 0 0 4px #000; pointer-events: none; }
.kb-split span { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-90deg); white-space: nowrap; font: 700 9px var(--lbl); letter-spacing: .2em; color: #9C8E78; }
.tn-tr { min-width: 92px; text-align: center; font: 400 13px var(--lcd); color: rgba(242,194,122,.6); }
.tn-tr.on { color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.6); }
.pop .tonal .tn-tr { color: #6a5a45; } .pop .tonal .tn-tr.on { color: #8A4A08; font-weight: 700; }
.pop .tonal .sbtn { min-width: 34px; }
.mem-n { font: 500 11.5px/1.35 var(--lbl); color: #6A5A45; margin-top: 8px; }
.kb-head > .key span { font-size: 11px; letter-spacing: .02em; }
.kw.zq { background: linear-gradient(180deg, #B8A88C 0%, #D3C4A6 10%, #DCCEB2 72%, #C8B898 93%, #B2A284 100%); }

/* ===== barre du haut : miroir des boutons du bas du SMC (SHIFT · 8 navigations · transport) ===== */
.top { gap: 8px; }
.navs { display: flex; gap: 5px; }
.navk span { font-size: 10px; letter-spacing: 0; margin-top: 9px; max-width: 80px; overflow: hidden; text-overflow: ellipsis; }
.navk .navg { position: absolute; left: 7px; top: 3px; font: 700 10px sans-serif; color: #3a2e22; opacity: .7; font-style: normal; pointer-events: none; }
.navk.alt span { color: #8A3A08; }
.shiftk span { letter-spacing: .12em; }
.shiftk.on span { color: #8A3A08; }
.transport .smc-led { margin-right: 2px; }
.key.tr.vol span.ico { font-size: 12px; letter-spacing: -.04em; }
.top .tr.vol.lit::after { background: radial-gradient(circle, rgba(255,140,110,.9), rgba(255,60,30,0) 68%); }
.bpm { width: 64px; }
.bpm .k { white-space: nowrap; }
.bpm .k.pend { color: #FF9A4A; }

/* ===== bandeau de couche (pas à pas, sauvegarde, morphing) et de l'enregistrement à la volée ===== */
.layer-ban { position: absolute; z-index: 15; left: 36px; right: 36px; bottom: 4px; height: 28px; display: none; flex-direction: column; justify-content: center; padding: 0 12px; pointer-events: none; }
.layer-ban.vis { display: flex; }
.layer-ban.two { height: 46px; }
.layer-ban b { font: 400 14px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; overflow: hidden; }
.layer-ban span { font: 400 11px var(--lcd); color: #E9B46A; white-space: nowrap; overflow: hidden; margin-top: 3px; }
.layer-ban.rec b { color: #FF8A6A; text-shadow: 0 0 6px rgba(255,90,60,.8); animation: recblink 1s steps(2) infinite; }

/* ===== écran EFFETS (effets de jeu) ===== */
.scr.fx { gap: 12px; }
.fx-head { height: 52px; flex: none; display: flex; align-items: center; gap: 8px; }
.fx-info { height: 40px; min-width: 250px; flex: 1; display: flex; align-items: center; padding: 0 12px; }
.fx-info span { font: 400 14px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fx-help { flex: 0 0 250px; font: 700 9px var(--lbl); letter-spacing: .06em; color: #3a3129; opacity: .8; line-height: 1.45; }
.fx-bars { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 10px; padding-bottom: 6px; }
.fxb { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.fxb-top { height: 22px; display: flex; align-items: center; gap: 6px; padding: 0 4px; }
.fxb-led { width: 9px; height: 9px; border-radius: 50%; background: #4a3f33; flex: none; box-shadow: inset 0 1px 1px rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.6); }
.fxb.on .fxb-led { background: #FF6A55; box-shadow: 0 0 8px #FF4A30; }
.fxb.held .fxb-led { background: #FFD166; box-shadow: 0 0 8px #FFB13D; }
.fxb-val { font: 700 11px var(--lbl); letter-spacing: .04em; color: #2E2924; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fxb-glass { position: relative; flex: 1; min-height: 0; cursor: ns-resize; touch-action: none; }
.fxb-fill { position: absolute; left: 10px; right: 10px; bottom: 0; height: 0; border-radius: 3px; background: linear-gradient(0deg, rgba(255,177,61,.12), rgba(255,177,61,.34)); box-shadow: inset 0 0 0 1px rgba(255,177,61,.35); opacity: .55; }
.fxb.on .fxb-fill { opacity: 1; background: linear-gradient(0deg, rgba(255,120,70,.25), rgba(255,177,61,.75)); box-shadow: inset 0 0 0 1px rgba(255,200,120,.8), 0 0 18px rgba(255,140,60,.55); }
.scr.fx.vanilla .fxb.on .fxb-fill { background: linear-gradient(0deg, rgba(255,214,150,.2), rgba(255,236,200,.75)); }
.fxb-mark { position: absolute; left: 6px; right: 6px; height: 3px; margin-bottom: -1px; background: var(--amb); box-shadow: 0 0 8px rgba(255,170,60,.9); opacity: .55; }
.fxb.on .fxb-mark { opacity: 1; height: 4px; }
.fxb-secs { position: absolute; inset: 0; }
.fxb-sec { position: absolute; left: 0; right: 0; border-top: 1px solid rgba(255,177,61,.22); display: flex; align-items: center; justify-content: center; }
.fxb-sec span { font: 400 13px var(--lcd); color: rgba(255,177,61,.5); }
.fxb-sec.cur span { color: var(--amb); text-shadow: 0 0 6px rgba(255,170,60,.9); }
.fxb.bi .fxb-glass::before { content: ''; position: absolute; left: 4px; right: 4px; top: 50%; border-top: 1px dashed rgba(255,177,61,.45); }
.fxb-hi, .fxb-lo { position: absolute; left: 0; right: 0; text-align: center; font: 400 11px var(--lcd); color: rgba(255,177,61,.6); pointer-events: none; }
.fxb-hi { top: 8px; } .fxb-lo { bottom: 8px; }
.fxb-name { height: 30px; flex: none; display: flex; align-items: center; justify-content: center; font: 800 12px var(--lbl); letter-spacing: .08em; color: #1E1E1E; background: #EDE5D3; border-radius: 4px; box-shadow: 0 0 0 1px rgba(60,45,30,.25), 0 2px 3px rgba(0,0,0,.18); white-space: nowrap; overflow: hidden; }
.fxb.on .fxb-name { background: #FFC96B; }

/* ===== séquenceur : pas à pas (piste choisie), liste des automations ===== */
.srow.pas::after { content: 'PAS À PAS'; position: absolute; right: 2px; top: -9px; font: 700 9px var(--lbl); letter-spacing: .14em; color: #8A3A08; }
.srow.pas .steps { box-shadow: 0 0 0 2px rgba(255,140,40,.7), 0 0 12px rgba(255,140,40,.45); border-radius: 6px; }
.sb.last { filter: drop-shadow(0 0 4px rgba(255,90,40,.95)); }
.aulist { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; max-height: 420px; overflow: auto; }
.aul { display: grid; grid-template-columns: 124px 1fr auto; align-items: center; gap: 10px; background: #F6F0E2; border: 1px solid rgba(60,45,30,.4); border-radius: 5px; padding: 6px 10px; cursor: pointer; text-align: left; touch-action: none; }
.aul.on { background: #FFC96B; border-color: #8a5a10; }
.aul-c { width: 120px; height: 26px; background: #120C07; border-radius: 3px; }
.aul-n { font: 800 13px var(--lbl); letter-spacing: .05em; color: #2E2924; }
.aul-p { font: 400 11px var(--lcd); color: #6a5a45; }

/* ===== réglages : contrôleurs ===== */
.ctrl { display: flex; flex-direction: column; gap: 6px; padding: 6px 0 8px; border-bottom: 1px dashed rgba(255,177,61,.18); }
.ctrl.off { opacity: .55; }
.port.sub { padding-left: 22px; flex-wrap: wrap; }
.wiz { display: flex; flex-direction: column; gap: 8px; }
.wiz .port { flex-wrap: wrap; }
.wiz-t { font: 400 16px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); }

/* ===== 8 PISTES : grand écran plus haut, nom de la piste dans l'écran de tranche, macros ===== */
.edit { height: 282px; }
.ed-inner, .ed-glass { height: 262px; }
.ed-bezel { height: 310px; }
canvas.scope { height: 220px; }
canvas.env { height: 220px; }
.chip { font-size: 12px; }
.chip.solid { font-size: 13px; }
.lcdt { font-size: 14px; }
.ak-lr { font-size: 12px; max-width: 88px; }
.ak-v { font-size: 14px; }
.bottom { gap: 0; }
.strip { gap: 7px; }
.oled.small2 { width: 122px; height: 42px; padding: 4px 6px 3px; display: flex; flex-direction: column; justify-content: space-between; cursor: pointer; touch-action: none; }
.oname { position: relative; display: flex; align-items: center; gap: 5px; min-width: 0; }
.odot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--c); opacity: .45; box-shadow: 0 0 0 1px rgba(255,255,255,.15); }
.odot.hit { opacity: 1; box-shadow: 0 0 6px var(--c), 0 0 0 1px rgba(255,255,255,.4); }
.onm { font: 400 13px var(--lcd); color: #F2F7FA; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 0 4px rgba(160,220,255,.6); }
.strip.sel .onm { color: #FFD58A; text-shadow: 0 0 6px rgba(255,170,60,.85); }
.soloed-out .onm, .muted .onm { opacity: .55; }
.orow { position: relative; display: flex; align-items: center; gap: 6px; }
.strip.sel .oled.small2 { box-shadow: inset 0 0 8px #000, 0 0 0 2px #262626, 0 0 0 3.5px rgba(255,177,61,.75); }
.oled.big { cursor: pointer; touch-action: none; }
.oled.big .oname { margin-bottom: 1px; }
.tray { height: 120px; }
.pad { height: 52px; }
.pad:nth-of-type(3), .pad:nth-of-type(4) { top: 63px; }
.pad img { height: 80px; }
.macs { display: grid; grid-template-columns: 58px 58px; gap: 2px 6px; }
.mac { display: flex; flex-direction: column; align-items: center; gap: 0; min-width: 0; }
.k62.mk { width: 40px; height: 40px; }
.k62.mk img { width: 40px; height: 40px; }
.k62.mk .rotor { left: 6px; top: 6px; width: 28px; height: 28px; }
.k62.mk .rotor i { left: 12.5px; top: 3px; width: 3px; height: 8px; }
.mkl { font: 700 9px var(--lbl); letter-spacing: .06em; color: #1E1E1E; max-width: 58px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mkv { font: 600 9px var(--lbl); color: #5A5048; }
.maced { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; border-top: 1px solid rgba(60,45,30,.25); padding-top: 8px; }
.macd { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.macd b { font: 800 12px var(--lbl); min-width: 110px; }
.macd span { font: 700 10px var(--lbl); letter-spacing: .1em; opacity: .7; }
.macd i { font: 400 12px var(--lcd); font-style: normal; min-width: 64px; text-align: center; }
.macsel { font: 700 12px var(--lbl); padding: 6px 8px; border-radius: 4px; border: 1px solid rgba(60,45,30,.4); background: #F6F0E2; }

/* ===== top : métronome ===== */
.metk span { font-size: 9px; letter-spacing: .04em; }
.metk.tick::after { content: ''; position: absolute; inset: 4px; border-radius: 6px; box-shadow: 0 0 10px 2px rgba(255,170,60,.8); pointer-events: none; }

/* ===== menu de SHIFT ===== */
.shift-pop { position: absolute; z-index: 30; left: 50%; top: 104px; transform: translateX(-50%); width: 760px; max-width: calc(100% - 72px); padding: 14px 18px 16px; display: none; flex-direction: column; gap: 10px; pointer-events: none; border-radius: 8px; box-shadow: 0 10px 40px rgba(0,0,0,.45), 0 0 0 2px #262626; }
.shift-pop.vis { display: flex; }
.sh-t { font: 400 20px var(--lcd); color: var(--amb); text-shadow: 0 0 6px rgba(255,170,60,.8); }
.sh-g { display: grid; grid-template-columns: max-content 1fr; gap: 7px 18px; align-items: baseline; }
.sh-g b { font: 400 17px var(--lcd); color: #FFD58A; white-space: nowrap; }
.sh-g span { font: 400 15px var(--lcd); color: #F2C27A; }
.sh-n { display: flex; flex-wrap: wrap; gap: 6px 16px; border-top: 1px solid rgba(255,177,61,.25); padding-top: 9px; }
.sh-n span { font: 400 13px var(--lcd); color: #E9B46A; white-space: nowrap; }
.sh-n b { color: #FFD58A; font-weight: 400; }

/* ===== écran PAS À PAS ===== */
.scr.pas { gap: 10px; }
.pas-head { height: 48px; flex: none; display: flex; align-items: center; gap: 8px; }
.pas-head .chip.solid { font-size: 15px; padding: 6px 12px; }
.pas-info { flex: 1; min-width: 0; height: 40px; display: flex; align-items: center; padding: 0 12px; }
.pas-info span { font: 400 14px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pas-grid { flex: 1; min-height: 0; display: grid; grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 8px; }
.pr { display: grid; grid-template-columns: 62px repeat(8, minmax(0, 1fr)); gap: 8px; border-radius: 8px; padding: 3px; }
.pr.act { box-shadow: 0 0 0 2px rgba(255,140,40,.75), 0 0 14px rgba(255,140,40,.35); }
.pr-l { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; background: #EDE5D3; border-radius: 6px; box-shadow: 0 0 0 1px rgba(60,45,30,.25); }
.pr-l b { font: 800 20px var(--lbl); color: #1E1E1E; }
.pr-l span { font: 700 10px var(--lbl); letter-spacing: .08em; color: #5A5048; }
.pc { position: relative; border-radius: 8px; background: radial-gradient(ellipse at 50% 35%, #2A1D10 0, #0E0906 85%); box-shadow: inset 0 0 0 1px rgba(255,177,61,.25), 0 2px 4px rgba(0,0,0,.35); cursor: pointer; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.pc-n { position: absolute; left: 7px; top: 5px; font: 400 12px var(--lcd); color: rgba(255,177,61,.55); }
.pc-nt { font: 400 24px var(--lcd); color: rgba(255,177,61,.45); }
.pc-i { position: absolute; right: 7px; top: 5px; font: 400 11px var(--lcd); color: #FFCF8A; }
.pc-g { position: absolute; left: 6px; bottom: 5px; height: 3px; border-radius: 2px; background: rgba(255,177,61,.55); }
.pc.on { background: radial-gradient(ellipse at 50% 40%, #FFC86A 0, #E08A1E 70%, #8A4A0C 100%); box-shadow: inset 0 0 0 1px rgba(255,230,180,.8), 0 0 14px rgba(255,150,50,.55); }
.pc.on .pc-nt { color: #241405; text-shadow: none; }
.pc.on .pc-n, .pc.on .pc-i { color: #3A2208; }
.pc.on .pc-g { background: rgba(36,20,5,.7); }
.pc.acc.on { background: radial-gradient(ellipse at 50% 40%, #FFE3A8 0, #FFA530 70%, #A0560C 100%); }
.pc.out { opacity: .35; }
.pc.ph { outline: 3px solid #FFF1D2; outline-offset: -3px; }
.pc.last { box-shadow: inset 0 0 0 2px #FF6A40, 0 0 10px rgba(255,90,40,.6); }
.pas-foot { flex: none; display: flex; flex-direction: column; gap: 6px; }
.pas-enct { font: 700 10px var(--lbl); letter-spacing: .12em; color: #3a3129; }
.pas-enc { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 8px; }
.pe { position: relative; height: 66px; padding: 6px 9px; display: flex; flex-direction: column; gap: 2px; cursor: ns-resize; touch-action: none; overflow: hidden; }
.pe-k { position: absolute; right: 8px; top: 5px; font: 400 11px var(--lcd); color: #BFE7FF; text-shadow: 0 0 4px rgba(120,210,255,.8); }
.pe-l { font: 400 12px var(--lcd); color: #F2C27A; white-space: nowrap; overflow: hidden; }
.pe-v { font: 400 19px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; overflow: hidden; }
.pe-bar { margin-top: auto; height: 4px; background: rgba(255,177,61,.18); border-radius: 2px; }
.pe-a { display: block; height: 4px; background: var(--amb); border-radius: 2px; }

/* ===== PAGES : barre du haut en deux lignes (onglets des 8 pages + transport, puis la ligne d'aide du SMC) ===== */
.top { flex-direction: column; align-items: stretch; justify-content: space-between; gap: 6px; height: 76px; }
.top .r1 { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 46px; }
.pgtabs { display: flex; gap: 5px; }
.pgk span { font-size: 10.5px; letter-spacing: .02em; margin-top: 9px; max-width: 78px; overflow: hidden; text-overflow: ellipsis; }
.pgk .navg { position: absolute; left: 7px; top: 3px; font: 700 10px sans-serif; color: #3a2e22; opacity: .7; font-style: normal; pointer-events: none; }
.pgk.on .navg { color: #8A3A08; opacity: 1; }
.pgk.pick { animation: pgpick .52s steps(2) infinite; }
@keyframes pgpick { 50% { filter: brightness(1.18) saturate(1.3); } }
.legend { height: 24px; flex: none; display: flex; align-items: center; gap: 10px; padding: 0 4px 0 10px; border-radius: 4px; }
.legend .lg-pg { font: 400 13px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; flex: none; }
.legend .lg-rows { font: 400 11px var(--lcd); color: #E9B46A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
.legend .lg-nav { display: flex; align-items: center; gap: 4px; flex: none; }
.legend .lg-trk, .legend .lg-lr { font: 400 11px var(--lcd); color: #FFD9A0; white-space: nowrap; padding: 0 2px; }
.lgc { height: 18px; padding: 0 7px; border: 1px solid rgba(255,177,61,.45); border-radius: 3px; background: rgba(255,177,61,.08); color: #F2C27A; font: 400 11px var(--lcd); white-space: nowrap; cursor: pointer; touch-action: none; }
.lgc.on { background: rgba(255,177,61,.32); color: #FFF1D6; box-shadow: 0 0 6px rgba(255,170,60,.55); }
.lgc.down { background: rgba(255,177,61,.5); }
.lgc[hidden] { display: none; }
.legend .glare { position: absolute; inset: 0; background: linear-gradient(170deg, rgba(255,255,255,.08), rgba(255,255,255,0) 45%); pointer-events: none; }

/* choix de la page sur le SMC (⏪ puis un carré) */
.mode-pop { position: absolute; z-index: 30; left: 50%; top: 104px; transform: translateX(-50%); width: 900px; padding: 14px 18px 16px; display: none; flex-direction: column; gap: 12px; pointer-events: none; border-radius: 8px; box-shadow: 0 10px 40px rgba(0,0,0,.45), 0 0 0 2px #262626; }
.mode-pop.vis { display: flex; }
.mp-t { font: 400 15px var(--lcd); color: var(--amb); text-shadow: 0 0 6px rgba(255,170,60,.75); }
.mp-g { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px; }
.mp-c { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 4px; border: 1px solid rgba(255,177,61,.35); border-radius: 4px; }
.mp-c b { font: 700 16px sans-serif; color: #FFE2B0; }
.mp-c span { font: 400 11px var(--lcd); color: #E9B46A; text-align: center; }
.mp-c.cur { background: rgba(255,177,61,.25); animation: pgpick .52s steps(2) infinite; }

/* bandeau du mode apprentissage */
#learn.mode { animation: none; background: #F2C27A; top: 66px; height: 24px; border-radius: 4px; font-size: 11.5px; gap: 14px; }
#learn.mode small { font-size: 10px; }
#learn span { max-width: 860px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* touches de tranche : étiquettes longues (selon la page) */
.k4 .key.sm span { font-size: 10.5px; letter-spacing: .02em; }
.k4 .key.xs span { font-size: 9px; letter-spacing: 0; }
/* 8 PISTES : la zone que règlent les molettes du SMC est soulignée (ÉDITION : le grand écran ; MIXEUR, MORPHING : les tranches) */
.scr.pistes.pg-edit .ed-glass { box-shadow: inset 0 0 0 2px rgba(255,177,61,.45), inset 0 0 22px rgba(255,170,60,.18); }
.scr.pistes.pg-morph .fzone { box-shadow: 0 0 0 2px rgba(196,122,158,.6); border-radius: 4px; }

/* RÉGLAGES · PAGES DU SMC */
.pgcard { margin-top: 12px; padding: 8px 0 4px; border-top: 1px solid rgba(255,177,61,.28); }
.pgcard.cur { background: rgba(255,177,61,.06); }
.pgc-t { display: flex; align-items: center; gap: 12px; }
.pgc-t b { font: 700 16px sans-serif; color: #FFE2B0; }
.pgc-t span { font: 400 17px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.6); flex: 1; }
.pgcard .mrow.smc { padding: 4px 0; grid-template-columns: 110px 1fr; }
.mrow { grid-template-columns: 250px 1fr 104px 96px 64px 104px 40px; }
/* voyants des boutons de tranche du SMC, dans l'écran de la tranche (mode PADS ET MACROS) : mêmes couleurs que sur le boîtier */
.olamps { display: flex; gap: 4px; height: 6px; flex: none; }
.olamp { flex: 1; border-radius: 2px; opacity: .22; }
.olamp.lM { background: #FF9A3C; } .olamp.lS { background: #4DA6FF; } .olamp.lR { background: #FF4A3A; } .olamp.lSEL { background: #F4F4F4; }
.olamp.on { opacity: 1; box-shadow: 0 0 5px currentColor; }
.olamp.lM.on { box-shadow: 0 0 5px #FF9A3C; } .olamp.lS.on { box-shadow: 0 0 5px #4DA6FF; } .olamp.lR.on { box-shadow: 0 0 5px #FF4A3A; } .olamp.lSEL.on { box-shadow: 0 0 5px #fff; }
.kb-scr .tonal.compact .sbtn { min-height: 26px; padding: 3px 5px; }
.kb-scr .tonal.compact .tn-row { margin: 4px 0; }

/* ===== MOTEURS DE SON et ÉCHANTILLONS (ui-sons.js) ===== */
.pk-g.smpl, .pk-g.sfl { display: flex; flex-wrap: wrap; gap: 4px; max-height: 190px; overflow-y: auto; }
.pk-g.smpl .pbtn, .pk-g.sfl .pbtn { font-size: 10.5px; padding: 5px 7px; }
.pk-g .pbtn.on { background: var(--amb); color: #170F06; }
.pop.sf2pick { width: 760px; }
.banks { display: flex; flex-direction: column; margin-top: 10px; }
.mrow.bank { grid-template-columns: 220px 1fr 70px 110px 100px; }
#app.drop::after { content: 'DÉPOSEZ LES SONS : ILS IRONT SUR LA PISTE CHOISIE'; position: absolute; inset: 10px; z-index: 50; display: flex; align-items: center; justify-content: center;
  border: 3px dashed var(--amb); border-radius: 14px; background: rgba(20,14,8,.72); color: var(--amb); font: 400 22px var(--lcd); letter-spacing: .08em; pointer-events: none; }
/* bulles d'aide */
.tipb { position: absolute; z-index: 60; max-width: 420px; padding: 8px 11px; display: none; flex-direction: column; gap: 3px; pointer-events: none; border-radius: 6px; box-shadow: 0 8px 26px rgba(0,0,0,.45), 0 0 0 2px #262626; }
.tipb.vis { display: flex; }
.tipb b { font: 400 13px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.6); }
.tipb span { font: 500 12px/1.35 var(--lbl); color: #F2C27A; }

/* ---- EFFETS : envois par piste, page MOTEUR ---- */
.fx-sends { height: 34px; flex: none; display: flex; align-items: center; gap: 6px; }
.fx-sends-l { font: 700 10px var(--lbl); letter-spacing: .1em; color: #3a3129; margin-right: 4px; white-space: nowrap; }
.fx-send, .fx-send-all { height: 30px; flex: 1; min-width: 0; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 6px; background: rgba(20,14,8,.85); touch-action: none; }
.fx-send-all { flex: 0 0 62px; }
.fx-send.solid { background: var(--amb); }
.fx-eng { display: none; flex: 1; min-height: 0; grid-template-columns: 210px 1fr; grid-template-rows: auto 1fr auto; gap: 10px 14px; padding: 12px; border-radius: 10px; background: linear-gradient(180deg, #1d1914, #15110d); box-shadow: inset 0 0 0 1px rgba(255,177,61,.18), inset 0 6px 18px rgba(0,0,0,.55); }
.scr.fx.moteur .fx-bars { display: none; }
.scr.fx.moteur .fx-eng { display: grid; }
.fx-etabs { grid-row: 1 / span 3; display: flex; flex-direction: column; gap: 8px; }
.fx-etab { height: 54px; font-size: 13px; background: transparent; touch-action: none; }
.fx-presets { display: flex; gap: 6px; flex-wrap: wrap; }
.fx-pre { height: 32px; padding: 0 12px; font-size: 12px; touch-action: none; }
.fx-knobs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: 1fr 1fr; gap: 6px 10px; min-height: 0; }
.fxk { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border-radius: 6px; touch-action: none; cursor: ns-resize; min-width: 0; }
.fxk.touch { background: rgba(255,177,61,.09); }
.fxk.empty { opacity: .18; pointer-events: none; }
.fxk-l { font: 400 14px var(--lcd); color: #F2C27A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; pointer-events: none; }
.fxk-v { font: 400 17px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; pointer-events: none; }
.fx-meas { height: 40px; display: flex; align-items: center; padding: 0 12px; }
.fx-meas span { font: 400 14px var(--lcd); color: var(--amb); text-shadow: 0 0 5px rgba(255,170,60,.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ---- barre de commandes en bas (comme le SMC-Mixer : tranches en haut, pages et transport en bas) ---- */
body.barre-bas header.top { order: 2; flex-direction: column-reverse; }
body.barre-bas main.screen { order: 1; }
body.barre-bas #toast { bottom: auto; top: 24px; }
body.barre-bas .layer-ban { bottom: auto; top: 4px; }
body.barre-bas #learn { top: auto; bottom: 14px; }

/* ---- EFFETS : MIX · DOUCEUR · HUMAIN · GROOVE dans l'en-tête ---- */
.fx-head .fx-info { min-width: 140px; }
.fx-play { display: flex; gap: 2px; height: 52px; padding: 0 6px; border-radius: 8px; background: linear-gradient(180deg, #1d1914, #15110d); box-shadow: inset 0 0 0 1px rgba(255,177,61,.18); flex: none; }
.fxk.fxm { width: 64px; gap: 0; }
.fxk.fxm .fxk-l { font-size: 10px; }
.fxk.fxm .fxk-v { font-size: 11px; }

/* ===== 8 PISTES · écran d'édition : une seule image (le son, la forme d'onde en direct, l'enveloppe à poignées) et la grille 8×8 du motif ===== */
.ed-img { position: relative; height: 216px; flex: none; }
.ed-img canvas.scope, .ed-img canvas.env { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
.ed-img canvas.scope { border: 1px solid rgba(238,176,81,.5); box-sizing: border-box; }
.ed-img canvas.env { border: 0; }
.ed-envt { position: absolute; right: 8px; top: 8px; pointer-events: none; }
.ed-grid { width: 216px; flex: none; display: flex; flex-direction: column; gap: 6px; }
.ed-gh { height: 20px; display: flex; justify-content: space-between; align-items: center; }
canvas.pat { display: block; width: 216px; height: 216px; }

/* ============ [DJ] écran DJ : formes d'onde à la Serato, 2 platines, pads, crossfader (interface/ui-dj.js) ============ */
.scr.dj { gap: 8px; }
.dj-wbox { flex: none; height: 268px; padding: 9px; margin: 6px 6px 0; }
.dj-cv { display: block; width: 100%; height: 250px; border-radius: 4px; image-rendering: pixelated; touch-action: none; }
.dj-row { flex: 1; min-height: 0; display: flex; gap: 14px; padding: 0 6px 6px; }
.dj-deck { flex: 1; display: flex; flex-direction: column; gap: 6px; padding: 9px 12px; }
.dj-mid { flex: none; width: 214px; display: flex; flex-direction: column; gap: 6px; align-items: stretch; padding: 9px 12px; }
.dj-mid .kb-t { align-self: flex-start; margin: 2px 0 0; }
.dj-hd { display: flex; align-items: center; gap: 8px; }
.dj-l { font: 800 30px var(--lbl); color: var(--amb); text-shadow: 0 0 10px rgba(255,170,60,.6); width: 24px; }
.dj-id { flex: 1; min-width: 0; }
.dj-nm { font: 700 13px var(--lbl); letter-spacing: .06em; color: #F2C27A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dj-sub { font: 400 11px var(--lcd); color: #c9a46c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.dj-bpm { flex: none; min-width: 74px; text-align: right; font: 400 26px var(--lcd); color: var(--amb); padding: 0 6px; }
.dj-ov { display: block; width: 100%; height: 26px; background: #0b0806; border-radius: 3px; cursor: pointer; touch-action: none; }
.dj-ctl { display: flex; align-items: center; gap: 6px; }
.dj-ctl .kfil { width: auto; } .dj-ctl .kl { font-size: 9px; letter-spacing: .04em; } .dj-ctl .kv { font-size: 10px; }
.dj-modes { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dj-modes .sbtn { min-height: 26px; padding: 3px 7px; }
.dj-ctl .k62 { width: 46px; height: 46px; } .dj-ctl .k62 img { width: 46px; height: 46px; }
.dj-src .seg, .dj-pm .seg, .dj-mid .seg { display: flex; flex-wrap: wrap; gap: 3px; }
.dj .sbtn { border: 1px solid rgba(255,177,61,.55); background: transparent; color: #F2C27A; font: 700 10px var(--lbl); letter-spacing: .03em; padding: 4px 7px; min-height: 28px; border-radius: 2px; cursor: pointer; touch-action: none; }
.dj .sbtn.on { background: var(--amb); color: #170F06; box-shadow: 0 0 8px rgba(255,170,60,.55); }
.dj-pads { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; flex: 1; min-height: 0; }
.dj-pad { --c: #F28C28; position: relative; border: 0; border-radius: 7px; cursor: pointer; touch-action: none; min-height: 40px;
  background: radial-gradient(ellipse at 50% 35%, #3a332c, #1a1612 80%); box-shadow: inset 0 -3px 6px rgba(0,0,0,.6), inset 0 1px 1px rgba(255,255,255,.12), 0 2px 3px rgba(0,0,0,.5);
  color: rgba(255,240,220,.55); font: 700 11px var(--lbl); }
.dj-pad b { position: absolute; left: 7px; top: 5px; font-size: 10px; opacity: .7; }
.dj-pad span { font: 400 12px var(--lcd); }
.dj-pad.on { background: radial-gradient(ellipse at 50% 35%, color-mix(in srgb, var(--c) 85%, #fff), var(--c) 70%); color: #140c05; box-shadow: 0 0 14px var(--c), inset 0 -3px 6px rgba(0,0,0,.35); }
.dj-pad.down { filter: brightness(1.25); }
.dj-m { display: grid; grid-template-columns: 16px 1fr; gap: 2px 6px; align-items: center; font: 400 12px var(--lcd); color: #F2C27A; }
.dj-m b { font: 800 14px var(--lbl); color: var(--amb); grid-row: span 2; }
.dj-mb { position: relative; height: 6px; background: #1d1610; border-radius: 3px; overflow: hidden; }
.dj-mb::after { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: rgba(255,255,255,.35); }
.dj-mb u { position: absolute; left: calc(50% - 4px); top: 0; width: 8px; height: 6px; background: #e8a33b; border-radius: 3px; }
.dj-m.ok u { background: #46C35A; box-shadow: 0 0 6px #46C35A; }
.dj-xf { position: relative; height: 44px; touch-action: none; cursor: ew-resize; }
.dj-xft { position: absolute; left: 10px; right: 10px; top: 19px; height: 6px; border-radius: 3px; background: #050403; box-shadow: inset 0 1px 2px #000, 0 1px 0 rgba(255,255,255,.08); }
.dj-xfk { position: absolute; top: 4px; width: 28px; height: 36px; border-radius: 4px; background: linear-gradient(#d8d3cb, #8d877e); box-shadow: 0 2px 4px rgba(0,0,0,.6), inset 0 1px 0 #fff; }
.dj-xfk::after { content: ''; position: absolute; left: 13px; top: 4px; bottom: 4px; width: 2px; background: #2a2622; }
.dj-live { min-height: 14px; }
.djk.on span { color: #170F06; }
.dj-ctl .kl, .dj-ctl .kv { color: #F2C27A; }

/* [ÉCRAN AMBRE] infos en haut à gauche de l'image, sélecteurs de la matrice */
.ed-img { position: relative; }
.ed-info { position: absolute; left: 10px; top: 8px; right: 104px; font: 400 12px var(--lcd); color: #FFB13D; text-shadow: 0 0 6px rgba(255,150,40,.6); pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; z-index: 3; }
.ed-gh button { cursor: pointer; touch-action: none; }

/* [iPad] app native : pas de mélange de calques, pas d'animation permanente, pas de fondu au toucher (craquements audio) */
.ios *, .ios *::before, .ios *::after { mix-blend-mode: normal !important; transition: none !important; }
.ios .tube-flicker { animation: none !important; }

/* [ÉCO] écran allégé : ni ombres, ni flous, ni animations */
.eco *, .eco *::before, .eco *::after { box-shadow: none !important; text-shadow: none !important; filter: none !important; backdrop-filter: none !important; transition: none !important; animation: none !important; }

/* [DJ] 16 pads (PATTERNS, CLAVIER, FX), choix de LANCEMENT */
.dj-pads.p16 { grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 5px; }
.dj-pads.p16 .dj-pad { min-height: 0; }
.dj-pads.p16 .dj-pad span { font-size: 10px; }
.dj-sel { width: 100%; font: 700 11px var(--ui, inherit); padding: 6px; border-radius: 6px; background: #1b140c; color: #FFB13D; border: 1px solid rgba(255,177,61,.4); }

/* [DJ] effets STRAWBERRY / VANILLA */
.djfx { display: flex; gap: 10px; height: 100%; position: relative; z-index: 1; }
.djfx-b { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.djfx-t { font: 700 12px var(--lcd); letter-spacing: .12em; }
.djfx-b.str .djfx-t { color: #FF7BAA; } .djfx-b.van .djfx-t { color: #F5E6C8; }
.djfx-row { flex: 1; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px; min-height: 0; }
.djfx-c { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.djfx-nm { border: 1px solid rgba(255,255,255,.15); background: #1b140c; color: #cdb; border-radius: 5px; font: 700 9px var(--lcd); padding: 6px 2px; cursor: pointer; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; touch-action: none; }
.djfx-b.str .djfx-nm.on { background: #FF5C93; color: #1a0610; box-shadow: 0 0 10px #FF5C93; }
.djfx-b.van .djfx-nm.on { background: #F5E6C8; color: #1a140a; box-shadow: 0 0 10px #F5E6C8; }
.djfx-bar { flex: 1; position: relative; border-radius: 5px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); touch-action: none; cursor: ns-resize; overflow: hidden; }
.djfx-bar i { position: absolute; left: 0; right: 0; bottom: 0; }
.djfx-b.str .djfx-bar i { background: linear-gradient(#FF5C93, #8a1d45); } .djfx-b.van .djfx-bar i { background: linear-gradient(#F5E6C8, #8a7a5a); }
.djfx-side { display: flex; flex-direction: column; gap: 8px; width: 90px; }
.djfx-n { font: 400 9px var(--lcd); color: #FFB13D; opacity: .8; }

/* [DJ] matrice des COUCHES */
.dj-layb { flex: 1; display: flex; gap: 8px; min-height: 0; align-items: stretch; }
.dj-lay { flex: 1; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(8, minmax(0, 1fr)); gap: 3px; }
.dj-lc { --c: #F28C28; border: 0; border-radius: 4px; background: rgba(255,255,255,.04); color: #FFB13D; font: 700 8px var(--lcd); cursor: pointer; touch-action: none; padding: 0; }
.dj-lc.has { background: color-mix(in srgb, var(--c) 25%, #1b140c); }
.dj-lc.on { background: var(--c); color: #140c05; box-shadow: 0 0 8px var(--c); }

/* [XY] pad façon Kaoss à la place des 8 molettes (style à part : néon sur fond sombre) */
.ed-knobs.xy { display: block; position: relative; }
.kx { position: relative; width: 100%; height: 100%; border-radius: 10px; overflow: hidden; box-shadow: 0 0 0 1px rgba(80,255,240,.35), 0 0 18px rgba(255,60,200,.25) inset; }
.kx-cv { width: 100%; height: 100%; display: block; cursor: crosshair; }
.kx-l { position: absolute; border: 0; background: rgba(0,0,0,.45); color: #7ff6ec; font: 700 10px var(--lcd); letter-spacing: .06em; padding: 4px 7px; border-radius: 4px; cursor: pointer; touch-action: none; max-width: 70%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kx-x { left: 8px; bottom: 6px; } .kx-y { left: 8px; top: 6px; color: #ff8be0; } .kx-h { right: 8px; top: 6px; color: #aaa; }
.kx-h.on { background: #ff3cc8; color: #12052a; box-shadow: 0 0 10px #ff3cc8; }

/* [PADS] écran façon Koala */
.pads .pd-main { display: flex; gap: 8px; padding: 6px; height: 100%; box-sizing: border-box; }
.pd-left { width: 470px; flex: none; display: flex; flex-direction: column; gap: 8px; padding: 12px; position: relative; }
.pd-right { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 12px; position: relative; min-width: 0; }
.pd-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; position: relative; z-index: 1; }
.pd-pads { flex: 1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 8px; min-height: 0; position: relative; z-index: 1; }
.pd-pad { --c: #F28C28; position: relative; border: 0; border-radius: 9px; cursor: pointer; touch-action: none; background: radial-gradient(ellipse at 50% 30%, #3a2c1e, #18110a); color: #cdb; box-shadow: inset 0 -3px 6px rgba(0,0,0,.5); overflow: hidden; }
.pd-pad b { position: absolute; left: 8px; top: 6px; font-size: 10px; opacity: .6; }
.pd-pad span { font: 700 10px var(--lcd); padding: 0 6px; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pd-pad.full { background: radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--c) 45%, #241a10), #18110a); }
.pd-pad.sel { outline: 3px solid #7FD8FF; outline-offset: -3px; }
.pd-pad.down { background: var(--c); color: #140c05; box-shadow: 0 0 16px var(--c); }
.pd-nm { font: 700 13px var(--lcd); color: #FFB13D; position: relative; z-index: 1; }
.pd-wv { width: 100%; height: 120px; border-radius: 6px; position: relative; z-index: 1; cursor: ew-resize; }
.pd-ctl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px 12px; position: relative; z-index: 1; }
.pd-c { display: flex; flex-direction: column; gap: 2px; }
.pd-l { font: 700 10px var(--lcd); color: #FFB13D; letter-spacing: .06em; }
.pd-v { font: 400 11px var(--lcd); color: #F5E6C8; }
.pd-rg { width: 100%; accent-color: #FFB13D; }
.pd-act .pbtn { flex: 1; }

/* [RÔLES] choix en cours */
.rbtn.on { background: var(--amb); color: #170F06; text-shadow: none; }

/* [PERSO] éditeur d'interface : grille magnétique de 20 px, briques */
.perso { display: flex; flex-direction: column; gap: 6px; padding: 6px; box-sizing: border-box; height: 100%; }
.ps-top { display: flex; align-items: center; gap: 8px; padding: 8px 10px; position: relative; flex: none; }
.ps-tabs { display: flex; gap: 6px; position: relative; z-index: 1; flex-wrap: wrap; }
.ps-sp { flex: 1; }
.ps-tab { border: 1px solid var(--amb); background: transparent; color: var(--amb); font: 700 11px var(--lbl); padding: 6px 12px; border-radius: 5px; cursor: pointer; }
.ps-tab.on { background: var(--amb); color: #170F06; }
.ps-cv { position: relative; width: 1100px; height: 600px; margin: 0 auto; border-radius: 8px; background: #120d08; overflow: hidden; }
.ps-cv.edit { background-color: #120d08; background-image: linear-gradient(rgba(255,177,61,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,177,61,.12) 1px, transparent 1px); background-size: 20px 20px; }
.ps-b { --c: var(--amb); position: absolute; box-sizing: border-box; border-radius: 8px; background: #1d150d; border: 1px solid rgba(255,177,61,.25); color: var(--c); overflow: hidden; touch-action: none; user-select: none;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font: 700 10px var(--lcd); }
.ps-cv.edit .ps-b { border: 1px dashed var(--c); background: rgba(255,177,61,.08); cursor: move; }
.ps-et { font: 700 10px var(--lcd); color: var(--c); padding: 4px; text-align: center; word-break: break-all; }
.ps-rz { position: absolute; right: 0; bottom: 0; width: 18px; height: 18px; background: linear-gradient(135deg, transparent 50%, var(--c) 50%); cursor: nwse-resize; }
.ps-b > span { position: relative; z-index: 1; text-align: center; padding: 0 4px; } .ps-b > b { position: relative; z-index: 1; color: #F5E6C8; font-weight: 400; }
.ps-ring { --x: 0; width: 48px; height: 48px; border-radius: 50%; position: relative; background: conic-gradient(from 225deg, var(--c) calc(var(--x) * 270deg), rgba(255,177,61,.15) 0 270deg, transparent 0); touch-action: none; cursor: ns-resize; }
.ps-ring::after { content: ''; position: absolute; inset: 5px; border-radius: 50%; background: #1d150d; }
.ps-ring i { position: absolute; left: 50%; top: 4px; bottom: 50%; width: 3px; margin-left: -1.5px; background: #F5E6C8; transform-origin: 50% 100%; z-index: 1; border-radius: 2px; }
.ps-fill { position: absolute; left: 0; bottom: 0; width: 100%; background: linear-gradient(0deg, var(--c), color-mix(in srgb, var(--c) 40%, transparent)); opacity: .75; }
.ps-hfader .ps-fill { top: 0; height: 100%; width: 0; }
.ps-dot { position: absolute; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; background: radial-gradient(circle, #fff, var(--c) 45%, transparent 70%); box-shadow: 0 0 18px var(--c); }
.ps-xy { background: radial-gradient(ellipse at 50% 50%, #241a40, #0b0614); }
.ps-btn { cursor: pointer; } .ps-btn.on { background: var(--c); color: #170F06; box-shadow: 0 0 12px var(--c); }
.ps-pads, .ps-seq, .ps-keys, .ps-row8 { position: absolute; inset: 6px; display: grid; gap: 4px; }
.ps-pads { grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(4, 1fr); }
.ps-pad, .ps-st, .ps-key, .ps-fxn, .ps-tb { border: 0; border-radius: 5px; background: rgba(255,177,61,.08); color: var(--c); cursor: pointer; touch-action: none; font: 700 10px var(--lcd); }
.ps-pad.full { background: rgba(255,177,61,.2); } .ps-pad.on, .ps-st.on, .ps-fxn.on, .ps-tb.on { background: var(--c); color: #170F06; box-shadow: 0 0 10px var(--c); }
.ps-pad b { position: absolute; margin: 4px; font-size: 9px; opacity: .7; }
.ps-seq { grid-template-columns: repeat(16, 1fr); } .ps-st.here { outline: 2px solid #F5E6C8; outline-offset: -2px; }
.ps-keys { display: block; } .ps-key { position: absolute; top: 0; bottom: 0; background: #F5E6C8; border: 1px solid #2a2018; border-radius: 0 0 4px 4px; } .ps-key.blk { bottom: 40%; background: #2a2018; z-index: 1; } .ps-key.down { background: var(--c); }
.ps-row8 { grid-template-columns: repeat(8, 1fr); align-items: center; } .ps-k8 { display: flex; flex-direction: column; align-items: center; gap: 2px; font: 700 9px var(--lcd); } .ps-k8 b { color: #F5E6C8; font-weight: 400; }
.ps-fxbar { justify-content: stretch; padding: 4px; gap: 4px; } .ps-fxn { flex: none; padding: 5px 2px; width: 100%; white-space: nowrap; overflow: hidden; }
.ps-fxb { flex: 1; width: 100%; position: relative; border-radius: 5px; background: rgba(255,255,255,.05); overflow: hidden; touch-action: none; } .ps-fxb i { position: absolute; left: 0; right: 0; bottom: 0; background: var(--c); }
.ps-transport { flex-direction: row; gap: 10px; padding: 6px; } .ps-tb { width: 56px; height: 100%; font-size: 20px; } .ps-bpm { font: 400 20px var(--lcd); color: var(--amb); cursor: ns-resize; touch-action: none; }
.ps-txt { font: 700 16px var(--lcd); color: var(--c); letter-spacing: .1em; }

/* [LINK] afficheur BPM : LINK et le nombre d appareils */
.bpm.link .k { color: #7FF6EC; text-shadow: 0 0 6px rgba(127,246,236,.8); }

/* [4 PISTES] tranche d'une piste inactive */
.strip.dort { opacity: .35; filter: grayscale(.8); }

/* [PERSO] briques forme d'onde et écran ambre */
.ps-wv { position: absolute; inset: 4px; width: calc(100% - 8px); height: calc(100% - 8px); border-radius: 5px; cursor: pointer; }
.ps-ecran { background: radial-gradient(ellipse at 50% 40%, #2F261C, #0C0805); align-items: flex-start; padding: 8px 12px; }
.ps-lcd { font: 400 18px var(--lcd); color: #FFB13D; text-shadow: 0 0 6px rgba(255,150,40,.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.ps-lcd.s { font-size: 12px; opacity: .9; }

