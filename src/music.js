// Original background music. Melodies are scale degrees on an eighth-note grid:
// number = note (0 = tonic, 7 = octave), '-' = hold, '.' = rest. One chord root per bar.
const createMusic = (ac, destination) => {
  const LEVEL = 0.3, AHEAD = 0.3, INTERVAL = 100;
  const MOTIF = ['0 . 0 2 4 - 6 5', '4 - 2 - 1 - . .'], REST = '. . . . . . . .';
  const WORLDS = {
    wiese: { // G major, bouncy
      bpm: 118, tonic: 67, scale: [0, 2, 4, 5, 7, 9, 11], swing: 0, lead: 0.085, tone: 1900,
      bass: '0 . . . 4 . . .', shaker: '1 . 3 1 1 . 3 1', pluck: ['', '', '012', '1', '', '2', '012', ''],
      a1: ['04340140', ...MOTIF, '3 . 3 5 7 - 6 5', '4 - 5 4 1 - . .',
        MOTIF[0], '5 - 3 - 1 - . .', '4 3 2 1 -1 - 1 -', '0 - - . . . . .'],
      a2: ['04345340', ...MOTIF, '3 . 3 5 7 - 8 7', '8 - 6 - 4 - . .',
        '7 - 5 7 9 - . 7', '5 - 3 5 7 - . .', '6 - 4 5 6 - 8 -', '7 - - . 4 . 0 .'],
      b: ['52305134', '7 - - 6 5 - - -', '4 - - 5 6 - . .', '5 - - 4 3 - - -', '2 - 4 - 2 - . .',
        '7 - - 8 9 - - -', '8 - 7 - 5 - . .', '5 . 5 6 7 - 5 -', '6 - 8 - 4 - . .'],
      rest: ['03040340', REST, '. . . . 7 . 5 .', REST, '. . . . 8 . 6 .',
        REST, '. . . . 7 . 5 .', '. . 4 . 6 - 8 -', '7 - . . . . . .'],
    },
    wald: { // E dorian, sparse and mysterious
      bpm: 104, tonic: 64, scale: [0, 2, 3, 5, 7, 9, 10], swing: 0, lead: 0.08, tone: 1400,
      bass: '0 - - - . . . .', shaker: '. . . . 2 . . 1', pluck: ['0', '', '1', '', '2', '', '1', ''],
      a1: ['04600360', ...MOTIF, '. . . . 3 - 1 -', '0 - - - . . . .',
        MOTIF[0], '5 - 3 - 0 - . .', '1 - - 3 1 - -1 -', '0 - - - . . . .'],
      a2: ['04243040', ...MOTIF, '4 - - 6 4 - . .', '1 - - - . . . .',
        '. . 3 5 7 - - -', '7 - 4 - 2 - . .', '1 - - 2 1 - -1 -', '0 - - - . . . .'],
      b: ['26302364', '2 - - - 4 - - -', '3 - - 2 1 - . .', '3 - - - 5 - - -', '4 - - - . . . .',
        '6 - - 5 4 - - -', '5 - 3 - 5 - . .', '6 - - 5 3 - - -', '4 - - - . . . .'],
      rest: ['03030640', REST, '. . . . 5 - 7 -', REST, '. . . . 5 - 3 -',
        REST, '. . . . 3 . 1 .', '. . 4 - 1 - -1 -', '0 - - - . . . .'],
    },
    strand: { // F major, relaxed swing
      bpm: 100, tonic: 65, scale: [0, 2, 4, 5, 7, 9, 11], swing: 0.28, lead: 0.08, tone: 1600,
      bass: '0 - . 0 4 - . .', shaker: '1 . 3 1 1 . 3 2', pluck: ['', '', '012', '', '', '1', '02', '1'],
      a1: ['04140540', ...MOTIF, '5 - - 3 1 - . .', '1 - 3 - 4 - . .',
        MOTIF[0], '5 - - 4 2 - . .', '4 - 3 - 1 - -1 -', '0 - - . . . . .'],
      a2: ['04303040', ...MOTIF, '5 - - 7 5 - . .', '4 - - 2 4 - . .',
        '7 - - 5 3 - . .', '4 - 2 - 0 - . .', '1 - - 2 1 - 4 -', '7 - - . . . . .'],
      b: ['30345134', '7 - - - 5 - - -', '4 - - 5 4 - . .', '5 - - 7 5 - 3 -', '1 - - - . . . .',
        '2 - - 4 5 - - -', '5 - 3 - 1 - . .', '3 - - 5 7 - - -', '8 - - 6 4 - . .'],
      rest: ['05340540', REST, '. . . . 9 . 7 .', REST, '. . . . 8 . 6 .',
        REST, '. . . . 7 . 5 .', '. . 4 . 6 - 8 -', '7 - - . . . . .'],
    },
  };
  const FORM = ['a1', 'a2', 'b', 'a2', 'rest']; // 40 bars
  const noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.1), ac.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  let run = null, world = 'wiese', nextWorld = world;
  const mod7 = d => ((d % 7) + 7) % 7;
  const pitch = (w, d) => 440 * 2 ** ((w.tonic + 12 * Math.floor(d / 7) + w.scale[mod7(d)] - 69) / 12);
  const lengthAt = (steps, i) => { let n = 1; while (steps[i + n] === '-') n++; return n; };

  // Plays source -> filter -> gain and cleans up after itself; extras are helper nodes (vibrato).
  const play = (r, source, filter, gain, t, end, extras = []) => {
    source.connect(filter); filter.connect(gain); gain.connect(r.bus);
    const sources = [source, ...extras.filter(n => n.start)];
    sources.forEach(s => { s.start(t); s.stop(end); r.live.add(s); });
    source.onended = () => {
      [source, filter, gain, ...extras].forEach(n => n.disconnect());
      sources.forEach(s => r.live.delete(s));
      if (r.stopped && !r.live.size) r.bus.disconnect();
    };
  };
  const makeFilter = (type, freq) => {
    const f = ac.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = 0.5; return f;
  };

  const lead = (r, w, d, t, dur) => {
    const osc = ac.createOscillator(), g = ac.createGain(), f = pitch(w, d), end = t + dur, extras = [];
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f * 0.985, t);
    osc.frequency.linearRampToValueAtTime(f, t + 0.04);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(w.lead, t + 0.03);
    g.gain.linearRampToValueAtTime(w.lead * 0.7, end - 0.06);
    g.gain.linearRampToValueAtTime(0, end);
    if (dur > 0.6) {
      const lfo = ac.createOscillator(), depth = ac.createGain();
      lfo.frequency.value = 5.2;
      depth.gain.setValueAtTime(0, t + 0.25);
      depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.5);
      lfo.connect(depth); depth.connect(osc.frequency);
      extras.push(lfo, depth);
    }
    play(r, osc, makeFilter('lowpass', w.tone), g, t, end + 0.02, extras);
  };
  const pluck = (r, f, t, dur, level, tone) => { // plucked string, also used for the bass
    const osc = ac.createOscillator(), g = ac.createGain(), filter = makeFilter('lowpass', tone);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);
    filter.frequency.setValueAtTime(tone, t);
    filter.frequency.exponentialRampToValueAtTime(tone * 0.35, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.008);
    g.gain.exponentialRampToValueAtTime(level * 0.02, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.03);
    play(r, osc, filter, g, t, t + dur + 0.05);
  };
  const shake = (r, t, level) => {
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = noise;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.012);
    g.gain.linearRampToValueAtTime(0, t + 0.06);
    play(r, src, makeFilter('highpass', 5500), g, t, t + 0.08);
  };

  const playStep = (r, w, bar, step, t, stepLen) => {
    const section = w[FORM[bar >> 3]], root = +section[0][bar % 8];
    const melody = section[bar % 8 + 1].split(' '), bass = w.bass.split(' ');
    const shaker = +w.shaker.split(' ')[step];
    if (!isNaN(melody[step])) lead(r, w, +melody[step], t, lengthAt(melody, step) * stepLen * 0.94);
    if (!isNaN(bass[step])) {
      const dur = 0.35 + 0.25 * lengthAt(bass, step);
      pluck(r, pitch(w, mod7(root + +bass[step]) - 14), t, dur, 0.1, 700);
    }
    const chord = [root, root + 2, root + 4].map(mod7).sort((a, b) => a - b);
    [...w.pluck[step]].forEach((c, i) => pluck(r, pitch(w, chord[c] - 7), t + i * 0.014, 0.4, 0.035, 2200));
    if (shaker) shake(r, t, shaker * 0.006);
  };

  const tick = r => {
    const now = ac.currentTime;
    while (r.time < now + AHEAD) {
      if (r.step === 0 && world !== nextWorld) { world = nextWorld; r.bar = 0; }
      const w = WORLDS[world], stepLen = 30 / w.bpm;
      const t = r.time + (r.step % 2) * w.swing * stepLen;
      if (r.time >= now) playStep(r, w, r.bar, r.step, t, stepLen); // overdue steps are skipped
      r.time += stepLen;
      r.step = (r.step + 1) % 8;
      if (r.step === 0) r.bar = (r.bar + 1) % (FORM.length * 8);
    }
  };

  return {
    start() {
      if (run) return;
      const r = run = { bus: ac.createGain(), live: new Set(), time: ac.currentTime + 0.08, bar: 0, step: 0, stopped: false };
      r.bus.gain.value = LEVEL;
      r.bus.connect(destination);
      tick(r);
      r.timer = setInterval(() => tick(r), INTERVAL);
    },
    stop() {
      if (!run) return;
      const r = run, now = ac.currentTime;
      run = null; r.stopped = true;
      clearInterval(r.timer);
      r.bus.gain.setValueAtTime(LEVEL, now);
      r.bus.gain.linearRampToValueAtTime(0, now + 0.2);
      r.live.forEach(s => s.stop(now + 0.22));
      if (!r.live.size) r.bus.disconnect();
    },
    setWorld(name) { if (Object.hasOwn(WORLDS, name)) nextWorld = name; },
    get playing() { return run !== null; },
  };
};
