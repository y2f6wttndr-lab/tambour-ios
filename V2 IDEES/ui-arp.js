/* interface/ui-arp.js — Réglages de l'arpégiateur */
const ARP = (() => {
  'use strict';
  const { h, pop, pbtn, seg, toast } = UI;

  function settingsPop(anchor, trackIdx) {
    pop(anchor, (p) => {
      p.classList.add('wide');
      const draw = () => {
        p.textContent = '';
        const st = TB_ARPEGGIATOR.state[trackIdx];
        
        p.append(h('div', { class: 'pop-t' }, 'T' + (trackIdx + 1) + ' ' + TB.NAMES[trackIdx] + ' · ARPÉGIATEUR'));
        
        p.append(h('div', { class: 'pop-s' }, 'ACTIVÉ'),
          h('div', { class: 'pop-row' }, 
            pbtn('OUI', () => { TB_ARPEGGIATOR.set(trackIdx, { on: true }); TB.commit(); draw(); toast('ARP T' + (trackIdx + 1) + ' ACTIVÉ'); }),
            pbtn('NON', () => { TB_ARPEGGIATOR.set(trackIdx, { on: false }); TB.commit(); draw(); toast('ARP T' + (trackIdx + 1) + ' DÉSACTIVÉ'); })
          )
        );
        
        p.append(h('div', { class: 'pop-s' }, 'MOTIF'),
          seg(TB_ARPEGGIATOR.PATTERNS.map(x => ({ n: x.toUpperCase(), v: x })), st.pattern, 
            v => { TB_ARPEGGIATOR.set(trackIdx, { pattern: v }); TB.commit(); })
        );
        
        p.append(h('div', { class: 'pop-s' }, 'VITESSE'),
          seg(TB_ARPEGGIATOR.RATES.map((r, i) => ({ n: r.n, v: i })), st.rateIdx,
            v => { TB_ARPEGGIATOR.set(trackIdx, { rateIdx: v }); TB.commit(); })
        );
        
        p.append(h('div', { class: 'pop-s' }, 'OCTAVES'),
          seg([1, 2, 3, 4].map(n => ({ n: String(n), v: n })), st.octaves,
            v => { TB_ARPEGGIATOR.set(trackIdx, { octaves: v }); TB.commit(); })
        );

        p.append(h('div', { class: 'pop-s' }, 'SWING'),
          seg(['0%', '25%', '50%', '75%', '100%'].map((n, i) => ({ n, v: i * 0.25 })), st.swing,
            v => { TB_ARPEGGIATOR.set(trackIdx, { swing: v }); TB.commit(); })
        );

        p.append(h('div', { class: 'pop-v' }, 
          'Synchronisé au tempo (' + (TB.S.bpm || 120) + ' BPM). Les notes jouées forment un accord majeur à partir de la note racine de la piste.'));
      };
      draw();
    });
  }

  return { settingsPop };
})();
if (typeof self !== 'undefined') self.ARP = ARP;