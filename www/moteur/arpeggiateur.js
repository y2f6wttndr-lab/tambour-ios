/* moteur/arpeggiateur.js */
class TB_ARPEGGIATOR {
  constructor(options = {}) {
    this.chord = options.chord || [60, 64, 67, 72];
    this.pattern = options.pattern || 'up'; // 'up', 'down', 'upDown', 'random', 'converge', ou tableau [0,2,1,3]
    this.octaves = options.octaves || 1;
    this.rate = options.rate || 250; // ms
    this.swing = options.swing || 0; // 0 à 1
    this.callback = options.callback || ((note, step) => console.log("ARP:", note));
    
    this.isPlaying = false;
    this.step = 0;
    this.timer = null;
    this.expandedChord = this._expandChord();
  }

  _expandChord() {
    const expanded = [];
    for (let o = 0; o < this.octaves; o++) {
      this.chord.forEach(note => expanded.push(note + (o * 12)));
    }
    return expanded;
  }

  _getNextIndex() {
    const len = this.expandedChord.length;
    let idx = 0;
    if (Array.isArray(this.pattern)) {
      idx = this.pattern[this.step % this.pattern.length] % len;
    } else {
      switch (this.pattern) {
        case 'up': idx = this.step % len; break;
        case 'down': idx = (len - 1) - (this.step % len); break;
        case 'upDown': 
          const cycle = len * 2 - 2;
          const pos = this.step % cycle;
          idx = pos < len ? pos : cycle - pos;
          break;
        case 'converge':
          const p = this.step % len;
          idx = (p % 2 === 0) ? Math.floor(p / 2) : (len - 1 - Math.floor(p / 2));
          break;
        case 'random': idx = Math.floor(Math.random() * len); break;
        case 'chord': idx = 0; break;
        default: idx = this.step % len;
      }
    }
    this.step++;
    return idx;
  }

  _tick() {
    if (!this.isPlaying) return;
    const idx = this._getNextIndex();
    const note = this.pattern === 'chord' ? this.expandedChord : this.expandedChord[idx];
    
    this.callback(note, this.step);

    let delay = this.rate;
    if (this.swing > 0) {
      delay = this.step % 2 !== 0 ? this.rate * (1 + this.swing * 0.5) : this.rate * (1 - this.swing * 0.5);
    }
    this.timer = setTimeout(() => this._tick(), delay);
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.step = 0;
    this._tick();
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
  }

  setChord(newChord) { this.chord = newChord; this.expandedChord = this._expandChord(); }
  setPattern(newPattern) { this.pattern = newPattern; }
  setRate(newRate) { this.rate = newRate; }
  setSwing(newSwing) { this.swing = newSwing; }
}
if (typeof self !== 'undefined') self.TB_ARPEGGIATOR = TB_ARPEGGIATOR;