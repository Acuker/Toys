/* ============================================================
   audio.js — tiny WebAudio chiptune engine (original themes)
   ============================================================ */
(function () {
  'use strict';
  const DQ = window.DQ;

  const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function freqOf(name) {
    if (!name || name === 'R') return 0;
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return 0;
    let semi = NOTE_INDEX[m[1]];
    if (m[2] === '#') semi += 1;
    if (m[2] === 'b') semi -= 1;
    const oct = parseInt(m[3], 10);
    const midi = 12 * (oct + 1) + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // note strings: [note, beats]  — hand written original themes
  const SONGS = {
    title: {
      bpm: 88, loopBeats: 32, wave: 'square', drums: false,
      lead: [
        ['G4', 1], ['C5', 1], ['E5', 1], ['G5', 1],
        ['F5', 1.5], ['E5', 0.5], ['D5', 1], ['G4', 1],
        ['A4', 1], ['C5', 1], ['F5', 1], ['A5', 1],
        ['G5', 2], ['E5', 1], ['C5', 1],
        ['E5', 1], ['G5', 1], ['C6', 2],
        ['B5', 1.5], ['A5', 0.5], ['G5', 1], ['E5', 1],
        ['F5', 1], ['D5', 1], ['G5', 2],
        ['C5', 3], ['R', 1],
      ],
      bass: [
        ['C3', 2], ['G3', 2], ['C3', 2], ['G3', 2],
        ['F2', 2], ['C3', 2], ['G2', 2], ['D3', 2],
        ['A2', 2], ['E3', 2], ['F2', 2], ['C3', 2],
        ['G2', 2], ['D3', 2], ['G2', 2], ['B2', 2],
      ],
      arp: [
        ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5],
        ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5], ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5],
        ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5],
      ],
    },

    field: {
      bpm: 126, loopBeats: 32, wave: 'square', drums: false,
      lead: [
        ['G4', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['D5', 1],
        ['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 2],
        ['F5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['D5', 0.5], ['E5', 2],
        ['D5', 2], ['G4', 1], ['R', 1],
        ['C5', 0.5], ['E5', 0.5], ['G5', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1],
        ['F5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 2],
        ['D5', 0.5], ['F5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['B4', 2],
        ['C5', 3], ['R', 1],
      ],
      bass: [
        ['C3', 2], ['G3', 2], ['C3', 2], ['G3', 2],
        ['F2', 2], ['C3', 2], ['G2', 2], ['D3', 2],
        ['C3', 2], ['G3', 2], ['A2', 2], ['E3', 2],
        ['F2', 2], ['G2', 2], ['C3', 2], ['G2', 2],
      ],
      arp: [
        ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5],
        ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5], ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5],
        ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5],
      ],
    },

    town: {
      bpm: 112, loopBeats: 32, wave: 'square', drums: false,
      lead: [
        ['E5', 0.5], ['G5', 0.5], ['C6', 1], ['B5', 0.5], ['G5', 0.5], ['A5', 1],
        ['G5', 1.5], ['E5', 0.5], ['D5', 2],
        ['F5', 0.5], ['A5', 0.5], ['C6', 1], ['B5', 0.5], ['A5', 0.5], ['G5', 1],
        ['E5', 2], ['C5', 2],
        ['D5', 0.5], ['E5', 0.5], ['G5', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1],
        ['F5', 1], ['A5', 1], ['G5', 2],
        ['E5', 0.5], ['G5', 0.5], ['C6', 1], ['B5', 1], ['A5', 1],
        ['G5', 1.5], ['E5', 0.5], ['C5', 2],
      ],
      bass: [
        ['C3', 2], ['G2', 2], ['C3', 2], ['G2', 2],
        ['F2', 2], ['C3', 2], ['G2', 2], ['D3', 2],
        ['C3', 2], ['G2', 2], ['A2', 2], ['E3', 2],
        ['F2', 2], ['G2', 2], ['C3', 2], ['G2', 2],
      ],
      arp: [
        ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5],
      ],
    },

    castle: {
      bpm: 96, loopBeats: 32, wave: 'square', drums: false,
      lead: [
        ['G4', 1], ['C5', 1], ['E5', 1], ['G5', 1],
        ['F5', 1.5], ['E5', 0.5], ['D5', 2],
        ['E5', 1], ['G5', 1], ['C6', 2],
        ['B5', 1], ['A5', 1], ['G5', 2],
        ['A5', 1], ['C6', 1], ['F5', 1], ['A5', 1],
        ['G5', 2], ['E5', 2],
        ['F5', 1], ['E5', 1], ['D5', 1], ['C5', 1],
        ['C5', 2], ['G4', 2],
      ],
      bass: [
        ['C3', 2], ['G2', 2], ['C3', 2], ['G2', 2],
        ['F2', 2], ['C3', 2], ['G2', 2], ['D3', 2],
        ['A2', 2], ['E3', 2], ['F2', 2], ['C3', 2],
        ['G2', 2], ['D3', 2], ['C3', 2], ['G2', 2],
      ],
      arp: [
        ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['G4', 0.5],
        ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5], ['F4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5],
        ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5],
      ],
    },

    battle: {
      bpm: 164, loopBeats: 32, wave: 'square', drums: true,
      lead: [
        ['E5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 0.5],
        ['E5', 1], ['B4', 0.5], ['D5', 0.5], ['E5', 1], ['G5', 1],
        ['A5', 0.5], ['A5', 0.5], ['C6', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
        ['F5', 1], ['D5', 1], ['B4', 1], ['R', 1],
        ['E5', 0.5], ['G5', 0.5], ['B5', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1],
        ['F5', 0.5], ['A5', 0.5], ['C6', 1], ['B5', 1], ['G5', 1],
        ['A5', 0.5], ['B5', 0.5], ['C6', 1], ['B5', 0.5], ['A5', 0.5], ['G5', 1],
        ['E5', 2], ['B4', 1], ['R', 1],
      ],
      bass: [
        ['E2', 1], ['E2', 1], ['E2', 1], ['E2', 1],
        ['E2', 1], ['E2', 1], ['G2', 1], ['B2', 1],
        ['A2', 1], ['A2', 1], ['A2', 1], ['A2', 1],
        ['A2', 1], ['A2', 1], ['C3', 1], ['E3', 1],
        ['E2', 1], ['E2', 1], ['E2', 1], ['E2', 1],
        ['F2', 1], ['F2', 1], ['F2', 1], ['F2', 1],
        ['A2', 1], ['A2', 1], ['A2', 1], ['A2', 1],
        ['E2', 1], ['E2', 1], ['B2', 1], ['B2', 1],
      ],
      arp: [],
    },

    cave: {
      bpm: 78, loopBeats: 32, wave: 'triangle', drums: false,
      lead: [
        ['A4', 4], ['C5', 2], ['B4', 2],
        ['E4', 4], ['G4', 2], ['F4', 2],
        ['D4', 4], ['F4', 2], ['E4', 2],
        ['A4', 4], ['R', 4],
        ['C5', 2], ['B4', 2], ['A4', 2], ['G4', 2],
        ['F4', 2], ['E4', 2], ['D4', 4],
        ['E4', 2], ['G4', 2], ['B4', 2], ['E5', 2],
        ['A4', 4], ['R', 4],
      ],
      bass: [
        ['A2', 4], ['A2', 4], ['F2', 4], ['F2', 4],
        ['D2', 4], ['D2', 4], ['E2', 4], ['E2', 4],
      ],
      arp: [],
    },

    ending: {
      bpm: 84, loopBeats: 32, wave: 'triangle', drums: false,
      lead: [
        ['F5', 2], ['A5', 1], ['C6', 1],
        ['B5', 2], ['A5', 2],
        ['G5', 1.5], ['A5', 0.5], ['G5', 2],
        ['F5', 2], ['C5', 2],
        ['D5', 1], ['F5', 1], ['A5', 1], ['D6', 1],
        ['C6', 2], ['A5', 2],
        ['Bb5', 1.5], ['A5', 0.5], ['G5', 1], ['F5', 1],
        ['F5', 3], ['R', 1],
      ],
      bass: [
        ['F2', 4], ['C3', 4], ['D3', 4], ['Bb2', 4],
        ['F2', 4], ['C3', 4], ['Bb2', 4], ['F2', 4],
      ],
      arp: [
        ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['C5', 0.5],
        ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['C5', 0.5],
        ['F4', 0.5], ['A4', 0.5], ['D5', 0.5], ['A4', 0.5], ['F4', 0.5], ['A4', 0.5], ['D5', 0.5], ['A4', 0.5],
        ['D4', 0.5], ['F4', 0.5], ['Bb4', 0.5], ['F4', 0.5], ['D4', 0.5], ['F4', 0.5], ['Bb4', 0.5], ['F4', 0.5],
      ],
    },
  };

  const Audio = (DQ.Audio = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    enabled: true,
    musicEnabled: false,
    musicName: null,
    musicNodes: [],
    timer: null,
    nextLoop: 0,
    noiseBuf: null,

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.enabled = false; return; }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.20;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.32;
      this.sfxGain.connect(this.master);

      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      try { this.musicEnabled = localStorage.getItem('dq_music') === '1'; } catch (e) { /* private mode */ }
    },

    resume() {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },

    setEnabled(on) {
      this.enabled = on;
      if (!on) {
        this.stopMusic();
      } else {
        this.resume();
      }
    },

    setMusicEnabled(on) {
      this.musicEnabled = !!on;
      try { localStorage.setItem('dq_music', on ? '1' : '0'); } catch (e) { /* private mode */ }
      if (!on) this.stopMusic();
      else this.resume();
    },

    tone(freq, dur, type, vol, when, slideTo, dest) {
      if (!this.ctx || !freq) return null;
      const t0 = when || this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.setValueAtTime(vol, t0 + Math.max(0.012, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(dest || this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
      const node = { osc, g };
      this.musicNodes.push(node);
      osc.onended = () => {
        const i = this.musicNodes.indexOf(node);
        if (i >= 0) this.musicNodes.splice(i, 1);
      };
      return node;
    },

    noise(dur, vol, when, filterFreq, dest) {
      if (!this.ctx || !this.noiseBuf) return;
      const t0 = when || this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterFreq || 3000, t0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
      src.start(t0); src.stop(t0 + dur + 0.02);
    },

    /* ---------------- music ---------------- */
    playMusic(name) {
      if (!this.enabled || !this.musicEnabled) return;
      this.resume();
      if (!this.ctx) return;
      if (this.musicName === name) return;
      this.stopMusic();
      const song = SONGS[name];
      if (!song) return;
      this.musicName = name;
      this.currentSong = song;
      this.nextLoop = this.ctx.currentTime + 0.12;
      this.scheduleSong(song, this.nextLoop);
      this.nextLoop += (song.loopBeats * 60) / song.bpm;
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => this.pump(), 250);
    },

    pump() {
      if (!this.ctx || !this.currentSong) return;
      const song = this.currentSong;
      const loopDur = (song.loopBeats * 60) / song.bpm;
      if (this.nextLoop < this.ctx.currentTime + 0.5) {
        this.scheduleSong(song, this.nextLoop);
        this.nextLoop += loopDur;
      }
    },

    scheduleSong(song, start) {
      if (!this.ctx) return;
      const beat = 60 / song.bpm;
      const base = 0.11;
      const schedule = (notes, type, vol, detune) => {
        let t = start;
        notes.forEach(([n, b]) => {
          const f = freqOf(n);
          if (f) {
            const dur = Math.max(0.06, b * beat * 0.92);
            const node = this.tone(f, dur, type, vol, t, null, this.musicGain);
            if (node && detune) node.osc.detune.value = detune;
          }
          t += b * beat;
        });
      };
      schedule(song.lead, song.wave === 'triangle' ? 'triangle' : 'square', 0.26, 0);
      schedule(song.bass, 'triangle', 0.34, -4);
      if (song.arp && song.arp.length) schedule(song.arp, 'square', 0.08, 6);

      if (song.drums) {
        const beatLen = beat;
        for (let b = 0; b < song.loopBeats; b++) {
          const t = start + b * beatLen;
          // hat on eighths
          this.noise(0.035, 0.035, t, 7000, this.musicGain);
          this.noise(0.035, 0.025, t + beatLen / 2, 7000, this.musicGain);
          // kick / snare
          if (b % 4 === 0) this.tone(95, 0.12, 'sine', 0.16, t, 45, this.musicGain);
          if (b % 4 === 2) this.noise(0.09, 0.09, t, 1800, this.musicGain);
        }
      }
    },

    stopMusic() {
      this.musicName = null;
      this.currentSong = null;
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.musicNodes.forEach(({ osc, g }) => {
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(0.0001, now);
          osc.stop(now + 0.02);
        } catch (e) { /* already stopped */ }
      });
      this.musicNodes = [];
    },

    /* ---------------- sfx ---------------- */
    sfx(name) {
      if (!this.enabled) return;
      this.resume();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      switch (name) {
        case 'cursor':
          this.tone(1046, 0.045, 'square', 0.10, t);
          break;
        case 'ok':
          this.tone(880, 0.06, 'square', 0.12, t);
          this.tone(1320, 0.09, 'square', 0.10, t + 0.055);
          break;
        case 'cancel':
          this.tone(440, 0.06, 'square', 0.1, t, 330);
          break;
        case 'bump':
          this.tone(150, 0.08, 'square', 0.10, t, 90);
          break;
        case 'step':
          this.noise(0.03, 0.018, t, 900);
          break;
        case 'hit':
          this.noise(0.13, 0.2, t, 2600);
          this.tone(170, 0.12, 'square', 0.16, t, 70);
          break;
        case 'slash':
          this.noise(0.09, 0.16, t, 6000);
          this.tone(900, 0.09, 'sawtooth', 0.05, t, 240);
          break;
        case 'crit':
          this.noise(0.16, 0.22, t, 6000);
          this.tone(220, 0.18, 'square', 0.18, t, 80);
          break;
        case 'hurt':
          this.tone(300, 0.16, 'sawtooth', 0.14, t, 90);
          this.noise(0.1, 0.1, t, 1000);
          break;
        case 'heal':
          [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.16, t + i * 0.07));
          break;
        case 'magic':
          [330, 440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.12, 'square', 0.10, t + i * 0.045));
          this.noise(0.3, 0.06, t, 4000);
          break;
        case 'fire':
          this.noise(0.4, 0.14, t, 1600);
          this.tone(120, 0.35, 'sawtooth', 0.12, t, 60);
          break;
        case 'thunder':
          this.noise(0.45, 0.2, t, 3200);
          this.tone(70, 0.4, 'square', 0.16, t, 40);
          break;
        case 'encounter':
          [660, 622, 587, 523].forEach((f, i) => this.tone(f, 0.09, 'square', 0.14, t + i * 0.085));
          this.noise(0.35, 0.12, t + 0.3, 1200);
          break;
        case 'item':
          this.tone(1046, 0.08, 'square', 0.12, t);
          this.tone(1568, 0.16, 'square', 0.11, t + 0.08);
          break;
        case 'coin':
          this.tone(1318, 0.06, 'square', 0.12, t);
          this.tone(1760, 0.14, 'square', 0.10, t + 0.06);
          break;
        case 'chest':
          this.noise(0.15, 0.1, t, 900);
          [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.14, 'square', 0.11, t + 0.12 + i * 0.06));
          break;
        case 'levelup':
          [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.2, 'square', 0.14, t + i * 0.1));
          break;
        case 'victory':
          [523, 523, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, 'square', 0.13, t + i * 0.11));
          this.tone(1568, 0.5, 'square', 0.10, t + 0.66);
          break;
        case 'door':
          this.noise(0.22, 0.08, t, 500);
          this.tone(120, 0.2, 'triangle', 0.08, t, 80);
          break;
        case 'stairs':
          [392, 330, 262].forEach((f, i) => this.tone(f, 0.1, 'square', 0.1, t + i * 0.08));
          break;
        case 'roar':
          this.tone(90, 0.8, 'sawtooth', 0.2, t, 45);
          this.noise(0.8, 0.14, t, 700);
          break;
        case 'gameover':
          [392, 370, 349, 330, 294].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.14, t + i * 0.28));
          break;
        case 'save':
          [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.12, t + i * 0.07));
          break;
      }
    },
  });
})();
