/* moteur/arpeggiateur.js — Arpégiateur synchronisé au BPM pour TAMBOUR·5 */
const TB_ARPEGGIATOR = (() => {
  'use strict';
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  
  const RATES = [
    { n: '1/4', v: 1 }, { n: '1/8', v: 0.5 }, { n: '1/16', v: 0.25 },
    { n: '1/32', v: 0.125 }, { n: '1/8T', v: 1/3 }, { n: '1/16T', v: 1/6 }
  ];
  const PATTERNS = ['up', 'down', 'upDown', 'random', 'chord'];

  const state = Array(8).fill(null).map(() => ({
    on: false, pattern: 'up', rateIdx: 1, octaves: 1, swing: 0, gate: 0.8,
    step: 0, nextTime: 0
  }));
  let globalTimer = null;

  function expandChord(intervals, octaves) {
    const notes = [];
    for (let o = 0; o < octaves; o++) intervals.forEach(n => notes.push(n + o * 12));
    return notes;
  }

  function getNextIndex(pattern, step, len) {
    if (len === 0) return 0;
    if (pattern === 'up') return step % len;
    if (pattern === 'down') return (len - 1) - (step % len);
    if (pattern === 'upDown') {
      const cycle = len * 2 - 2, pos = step % cycle;
      return pos < len ? pos : cycle - pos;
    }
    if (pattern === 'random') return Math.floor(Math.random() * len);
    return 0; // chord
  }

  function triggerNote(trackIdx, note, velocity, time, duration) {
    if (!TB || !TB.ctx) return;
    const kv = TB.S.kit.v[trackIdx];
    if (!kv) return;
    if (kv.type === 'drum') {
      TB.hit(trackIdx, velocity, 0, time);
    } else {
      TB.noteOn(trackIdx, note, velocity, time);
      TB.noteOff(trackIdx, note, time + duration);
    }
  }

  function scheduler() {
    if (!TB || !TB.ctx) return;
    const bpm = TB.S.bpm || 120;
    const beatDur = 60 / bpm;
    const lookahead = 0.1; // 100ms
    const now = TB.ctx.currentTime;
    let needsRestart = false;

    state.forEach((st, i) => {
      if (!st.on || (TB.S.pat.t[i] && TB.S.pat.t[i].mute)) return;
      const kv = TB.S.kit.v[i];
      if (!kv) return;

      const root = kv.root || 60;
      const chordIntervals = [0, 4, 7]; // Accord majeur par défaut relatif à la racine
      const chordNotes = expandChord(chordIntervals, st.octaves);
      const transpose = (TB.S.pat && TB.S.pat.tr) || 0;
      const rate = RATES[st.rateIdx]?.v || 0.5;
      const stepDur = beatDur * rate;

      while (st.nextTime < now + lookahead) {
        if (st.nextTime === 0) st.nextTime = now + 0.01;
        
        const noteTime = st.nextTime;
        const idx = getNextIndex(st.pattern, st.step, chordNotes.length);
        const noteOffset = st.pattern === 'chord' ? chordNotes : chordNotes[idx];
        const finalNote = Array.isArray(noteOffset) 
          ? noteOffset.map(n => root + n + transpose)
          : root + noteOffset + transpose;

        const swingOffset = (st.swing > 0 && st.step % 2 === 1) ? stepDur * st.swing * 0.33 : 0;
        const noteDuration = stepDur * st.gate;

        if (Array.isArray(finalNote)) {
          finalNote.forEach(n => triggerNote(i, n, 0.7, noteTime, noteDuration));
        } else {
          triggerNote(i, finalNote, 0.7, noteTime, noteDuration);
        }

        st.step++;
        st.nextTime += stepDur + swingOffset;
      }
      if (st.on) needsRestart = true;
    });

    if (needsRestart) {
      clearTimeout(globalTimer);
      globalTimer = setTimeout(scheduler, 25);
    } else {
      globalTimer = null;
    }
  }

  return {
    RATES, PATTERNS, state,
    start: () => {
      state.forEach((st) => { if (st.on) { st.step = 0; st.nextTime = 0; } });
      if (!globalTimer) scheduler();
    },
    stop: () => {
      clearTimeout(globalTimer);
      globalTimer = null;
    },
    get: (i) => ({ ...state[i] }),
    set: (i, params) => {
      const st = state[i]; if (!st) return;
      if (params.on !== undefined) {
        st.on = !!params.on;
        if (st.on) { st.step = 0; st.nextTime = 0; }
        if (!globalTimer && st.on) scheduler();
        else if (!st.on && state.every(s => !s.on)) { clearTimeout(globalTimer); globalTimer = null; }
      }
      if (params.pattern !== undefined && PATTERNS.includes(params.pattern)) st.pattern = params.pattern;
      if (params.rateIdx !== undefined) st.rateIdx = clamp(params.rateIdx, 0, RATES.length - 1);
      if (params.octaves !== undefined) st.octaves = clamp(params.octaves, 1, 4);
      if (params.swing !== undefined) st.swing = clamp(params.swing, 0, 1);
      if (params.gate !== undefined) st.gate = clamp(params.gate, 0.1, 2);
    },
    isActive: (i) => state[i]?.on || false,
    rateName: (i) => RATES[state[i]?.rateIdx || 0]?.n || '1/8'
  };
})();
if (typeof self !== 'undefined') self.TB_ARPEGGIATOR = TB_ARPEGGIATOR;