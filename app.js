// Walker: play the 1 3 5 7 of one chord for 16 bars, a different order every bar.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const TYPES = [
    { id: 'maj7', label: '△7', iv: [0, 4, 7, 11], deg: ['1', '3', '5', '7'] },
    { id: '7', label: '7', iv: [0, 4, 7, 10], deg: ['1', '3', '5', '♭7'] },
    { id: 'm7', label: 'm7', iv: [0, 3, 7, 10], deg: ['1', '♭3', '5', '♭7'] },
    { id: 'm7b5', label: 'ø7', iv: [0, 3, 6, 10], deg: ['1', '♭3', '♭5', '♭7'] },
    { id: 'dim7', label: '°7', iv: [0, 3, 6, 9], deg: ['1', '♭3', '♭5', '♭♭7'] },
  ];
  const BARS = 16;
  const CELL = 4;       // grid scoring: how many marks one square (a chord tone on a beat) holds
  // first = the chord tone every bar must start on (0 root, 1 third, 2 fifth), or null for any.
  // noRepeat = an order can't come back within this many bars. With the first note fixed there are only six orders
  // (before octaves), so those exercises look back two bars, not four.
  // tones = how many of the chord's notes are used: 4 (1 3 5 7, each once) or 3 (the triad, one note played twice).
  // play / no / half = what the exercise picker says about it.
  const HALF = 'Half credit (orange): a note repeated in another octave, or a recent order played again with a note moved an octave.';
  const HALF3 = 'Half credit (orange): a recent order played again with a note moved an octave.';
  const TWICE = 'The same pitch twice in a row is not heard (it is taken for the string ringing), so put a note between the pair or play one of them in another octave.';
  const EXERCISES = [
    { id: 'tones', label: 'Chord tones', tones: 4, first: null, noRepeat: 0, grid: true, max: 64, pass: 56,
      play: 'Play the 1 3 5 7 of the chord. The grid at the bottom has a square for each chord tone on each beat. Every chord tone you play adds a mark to its square, and a square holds 4. Fill all 64: each chord tone on each beat, four times.',
      no: 'Not allowed: straight up (1 3 5 7, each note higher than the last). Notes outside the chord score nothing.',
      zero: 'No point (grey): a chord tone on a beat whose square is already full.' },
    { id: 'tones3', label: 'Chord tones, starting on 3rd', tones: 4, first: 1, noRepeat: 2,
      play: 'Play the 1 3 5 7 of the chord. Every bar starts on the 3rd; the other three notes go in any order.',
      no: 'Not allowed: starting on any other note, or the same order as either of the last 2 bars.',
      half: HALF },
    { id: 'tones5', label: 'Chord tones, starting on 5th', tones: 4, first: 2, noRepeat: 2,
      play: 'Play the 1 3 5 7 of the chord. Every bar starts on the 5th; the other three notes go in any order.',
      no: 'Not allowed: starting on any other note, or the same order as either of the last 2 bars.',
      half: HALF },
    { id: 'triad', label: 'Triads', tones: 3, first: null, noRepeat: 4,
      play: 'Play only the 1 3 5. Every bar has all three, one of them twice (1 5 3 5, 3 1 5 1, 5 3 1 3 ...).',
      no: 'Not allowed: the 7th, a note three times, two notes twice, straight up from the root (1 3 5 1 rising), or the same order as any of the last 4 bars. ' + TWICE,
      half: HALF3 },
    { id: 'triad3', label: 'Triads, starting on 3rd', tones: 3, first: 1, noRepeat: 2,
      play: 'Play only the 1 3 5. Every bar starts on the 3rd and has all three notes, one of them twice (3 1 5 1, 3 5 1 5, 3 5 3 1 ...).',
      no: 'Not allowed: the 7th, starting on any other note, a note three times, two notes twice, or the same order as either of the last 2 bars. ' + TWICE,
      half: HALF3 },
    { id: 'triad5', label: 'Triads, starting on 5th', tones: 3, first: 2, noRepeat: 2,
      play: 'Play only the 1 3 5. Every bar starts on the 5th and has all three notes, one of them twice (5 1 3 1, 5 3 1 3, 5 3 5 1 ...).',
      no: 'Not allowed: the 7th, starting on any other note, a note three times, two notes twice, or the same order as either of the last 2 bars. ' + TWICE,
      half: HALF3 },
  ];
  const LOW = 29, HIGH = 69; // notes taken: F1 to A4
  const STAGES = ['s', '80', '100', '120', '160']; // stepped, then each tempo
  // The drum loops are four bars of 4/4 each. There is no 160 loop, so 160 plays the 180 one slowed down.
  const LOOPS = { 80: 'ballad-4-4-80bpm', 100: 'medium-4-4-100bpm', 120: 'medium-4-4-120bpm', 160: 'up-4-4-180bpm' };
  const ANY_INPUT = new URLSearchParams(location.search).has('any'); // ?any = accept the default input (for trying it on a laptop)

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or off */ } };
  const progress = load('walker-progress', {}); // { '0-maj7': { s: 16, 80: 12 } } = best bars per stage
  const prefs = Object.assign({ exercise: 'tones', mode: 'step', backing: 'click', tempo: '80' }, load('walker-prefs', {}));
  const exercise = () => EXERCISES.find((e) => e.id === prefs.exercise) || EXERCISES[0];
  // Each exercise keeps its own progress for a chord. (Chord tones has the bare chord key, as it always had.)
  // (Chord tones is 'g:' since it went to grid scoring; its old bar scores sit under the bare chord key, unused.)
  const pkey = (chord) => (prefs.exercise === 'tones' ? 'g' : prefs.exercise) + ':' + chord;
  const maxOf = (ex) => ex.max || BARS, passOf = (ex) => ex.pass || 14; // bar-scored exercises: 14 of 16 bars
  let latency = load('walker-latency', null);   // seconds from a scheduled beat to that beat's note arriving at the input

  /* ---------------- chords ---------------- */

  const LETTERS = 'CDEFGAB', NATURAL = [0, 2, 4, 5, 7, 9, 11];
  // Chord tones spelled in thirds from the root's letter; a double flat falls back to the plain name.
  function spell(root, type) {
    const li = LETTERS.indexOf(ROOTS[root][0]);
    return type.iv.map((iv, k) => {
      const l = (li + 2 * k) % 7, pc = (root + iv) % 12, d = ((pc - NATURAL[l] + 18) % 12) - 6;
      return Math.abs(d) > 1 ? ROOTS[pc] : LETTERS[l] + (d < 0 ? '♭' : d > 0 ? '♯' : '');
    });
  }
  const passed = (key, stage) => !!progress[key] && progress[key][stage] >= passOf(exercise());

  /* ---------------- start screen ---------------- */

  function renderHome() {
    const g = $('grid');
    $('home-ex').textContent = exercise().label;
    $('pass-hint').textContent = 'A pass is ' + passOf(exercise()) + ' of ' + maxOf(exercise()) + (exercise().grid ? ' marks.' : ' bars.');
    g.textContent = '';
    g.append(el('div'));
    TYPES.forEach((type) => g.append(el('div', 'colhead', type.label)));
    ROOTS.forEach((r, root) => {
      g.append(el('div', 'rowhead', r));
      TYPES.forEach((type) => {
        const key = pkey(root + '-' + type.id), done = STAGES.filter((s) => passed(key, s));
        const fastest = done.filter((s) => s !== 's').pop();
        const b = el('button', 'cell ' + (progress[key] ? 'lv' + done.length : 'new') + (passed(key, 's') ? ' dot' : ''), fastest || '');
        b.setAttribute('aria-label', r + type.label);
        b.onclick = () => { history.pushState({ chord: 1 }, ''); openChord(root, type); };
        g.append(b);
      });
    });
  }

  /* ---------------- chord screen ---------------- */

  let cur = null;  // the chord on screen
  let run = null;  // the exercise in progress

  function openChord(root, type) {
    const pcs = type.iv.map((iv) => (root + iv) % 12);
    cur = { key: root + '-' + type.id, name: ROOTS[root] + type.label, pcs, names: spell(root, type), degs: type.deg };
    $('title').textContent = cur.name;
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false; $('show-notes').hidden = false;
    buildBars();
    say('');
    $('score').hidden = true;
    renderPrefs();
  }

  function closeChord() {
    stop();
    cur = null;
    $('title').textContent = 'Walker';
    $('home').hidden = false; $('chord').hidden = true; $('back').hidden = true; $('show-notes').hidden = true;
    renderHome();
  }

  function renderPrefs() {
    document.querySelectorAll('.seg').forEach((seg) => {
      const pref = seg.dataset.pref;
      seg.querySelectorAll('button').forEach((b) => {
        const v = b.dataset.v, stage = pref === 'tempo' ? v : pref === 'mode' && v === 'step' ? 's' : null;
        b.classList.toggle('on', prefs[pref] === v);
        b.disabled = !!run;
        if (!b.dataset.label) b.dataset.label = b.textContent;
        b.textContent = b.dataset.label + (stage && cur && passed(pkey(cur.key), stage) ? ' ✓' : '');
      });
    });
    $('exercise-name').textContent = exercise().label; $('exercise').disabled = !!run;
    $('rt-opts').hidden = prefs.mode !== 'rt';
    $('go').textContent = run ? 'Stop' : 'Start';
    $('go').classList.toggle('stop', !!run);
    $('undo').hidden = !run || run.rt;
  }

  // The running score at the bottom: points so far out of 16, and a bar that fills toward the pass mark.
  function score(points) {
    $('score').hidden = false;
    const ex = run.ex, max = maxOf(ex);
    $('score-text').textContent = points + ' / ' + max;
    $('score-fill').style.width = (points / max) * 100 + '%';
    $('score').classList.toggle('pass', points >= passOf(ex));
    $('scorebar').hidden = !!ex.grid; $('tone-grid').hidden = !ex.grid;
  }

  // Grid scoring. How many times each chord tone (row) has been played on each beat (column) in this run. A bar that
  // went straight up does not count.
  function counts() {
    const g = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    run.bars.forEach((bar) => { if (!bar.void) bar.notes.forEach((n, j) => { if (n && n.k >= 0 && n.state !== 'no') g[n.k][j]++; }); });
    return g;
  }
  // The score is the marks in the grid, each square holding CELL of them. Draws the grid too.
  function tally() {
    const g = counts(), box = $('tone-grid');
    let points = 0;
    box.textContent = '';
    box.append(el('span'));
    for (let j = 1; j <= 4; j++) box.append(el('span', 'tg-head', String(j)));
    g.forEach((row, k) => {
      box.append(el('span', 'tg-name', cur.degs[k])); // the degree, not the note: the grid must not give the chord away
      row.forEach((v) => {
        const n = Math.min(v, CELL), cell = el('span', 'tg-cell' + (n === CELL ? ' full' : ''));
        for (let i = 0; i < CELL; i++) cell.append(el('i', i < n ? 'on' : ''));
        points += n;
        box.append(cell);
      });
    });
    run.good = points;
    score(points);
  }

  function say(text, cls) { const s = $('status'); s.textContent = text; s.className = cls || ''; }

  let slots = [], barEls = [], labels = [], showNotes = false;
  function buildBars() {
    const box = $('bars');
    box.textContent = ''; slots = []; barEls = []; labels = [];
    for (let b = 0; b < BARS; b++) {
      const bar = el('div', 'bar');
      for (let i = 0; i < 4; i++) { const s = el('div', 'slot'); slots.push(s); bar.append(s); }
      const wrap = el('div', 'barwrap'), label = el('div', 'barname');
      wrap.append(label, bar);
      barEls.push(bar); labels.push(label); box.append(wrap);
    }
    labelBars();
  }
  function flash(bar) {
    bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash');
    setTimeout(() => bar.classList.remove('flash'), 2000);
  }
  let nowSlot = -1;
  function markNow(i) {
    if (i === nowSlot) return;
    if (slots[nowSlot]) slots[nowSlot].classList.remove('now');
    if (slots[i]) slots[i].classList.add('now');
    nowSlot = i;
    labelBars();
  }
  // Above each bar: its chord. With Show notes on, the bar being played shows the chord's notes there.
  function labelBars() {
    if (!cur) return;
    const active = nowSlot >= 0 ? nowSlot >> 2 : 0;
    labels.forEach((l, b) => {
      const notes = showNotes && b === active;
      l.textContent = notes ? cur.names.slice(0, exercise().tones).join(' ') : cur.name;
      l.classList.toggle('notes', notes);
    });
    $('show-notes').classList.toggle('on', showNotes);
    $('show-notes').setAttribute('aria-pressed', showNotes);
  }

  /* ---------------- the exercise ---------------- */

  // What a slot shows: the note's letter over its octave number.
  function show(i, cls, name, octave) {
    const s = slots[i];
    s.textContent = ''; s.className = 'slot' + (cls ? ' ' + cls : '') + (i === nowSlot ? ' now' : '');
    if (name) s.append(el('span', '', name));
    if (octave !== undefined) s.append(el('small', '', String(octave)));
  }

  // A note heard for slot i (0..63). It is 'ok' (a chord tone not yet played this bar), 'rep' (a chord tone already
  // played this bar, in another octave: allowed, but not ideal) or 'no' (not in the chord, or the very same note again).
  function place(i, midi) {
    const bar = run.bars[i >> 2], pc = midi % 12, k = cur.pcs.indexOf(pc);
    const ex = run.ex, offStart = (i & 3) === 0 && ex.first !== null && k !== ex.first; // the bar has to start on the exercise's tone
    const count = (p) => bar.notes.filter((n) => n && n.pc === p).length;
    let state;
    if (k < 0 || k >= ex.tones || offStart) state = 'no';
    else if (ex.grid) state = counts()[k][i & 3] >= CELL ? 'over' : 'ok'; // 'over': its square is already full
    else if (!count(pc)) state = 'ok';
    // Triads: one note is played twice, in any octave. A third time, or a second pair, is wrong.
    else if (ex.tones === 3) state = count(pc) === 1 && !bar.notes.some((n) => n && count(n.pc) > 1) ? 'ok' : 'no';
    else state = bar.notes.some((n) => n && n.midi === midi) ? 'no' : 'rep';
    const name = k >= 0 ? cur.names[k] : ROOTS[pc];
    bar.notes[i & 3] = { pc, midi, k, state, offStart };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // C♭2 is the note below C2
  }

  const orderOf = (bar) => bar.notes.map((n) => '1357'[n.k]).join('');
  const pitchesOf = (bar) => bar.notes.map((n) => n.midi).join(' ');
  // Is the order of chord tones in bar b one that is not allowed? Returns { kind, from } or null. A recent bar's
  // order played again with a note in another octave is { kind: 'octaves' }: allowed, but not ideal.
  function banned(b) {
    const bar = run.bars[b], order = orderOf(bar), pitches = pitchesOf(bar);
    // 1 3 5 7 is only "straight up" when each note is higher than the last: with a
    // note moved to another octave it is a line like any other.
    const m = bar.notes.map((n) => n.midi);
    const up = run.ex.tones === 3 ? '1351' : '1357'; // a triad: root to root. (Straight down is allowed.)
    if (order === up && m.every((v, i) => !i || v > m[i - 1])) return { kind: 'up', text: 'traight up (' + up.split('').join(' ') + ')' };
    let soft = null;
    for (let j = b - 1; j >= Math.max(0, b - run.ex.noRepeat); j--) {
      if (run.bars[j].order !== order) continue;
      if (run.bars[j].pitches === pitches) return { kind: 'repeat', from: j };
      soft = soft || { kind: 'octaves', from: j };
    }
    return soft;
  }

  // The bar is over: was it four chord tones, in an order that is allowed? A full point for all four tones, half a
  // point when one of them was played twice (in two octaves) or the order is a recent one moved by an octave, nothing otherwise.
  function judge(b) {
    const bar = run.bars[b];
    let why = '', soft = '';
    bar.notes.forEach((n, i) => { if (!n) show(b * 4 + i, 'no', '–'); });
    if (bar.notes.every((n) => n && n.state !== 'no')) {
      const ban = banned(b);
      bar.order = orderOf(bar); bar.pitches = pitchesOf(bar);
      if (ban && ban.kind === 'octaves') soft = 'same order as bar ' + (ban.from + 1) + ', in another octave';
      else if (ban) why = ban.text ? 's' + ban.text : 'same order as bar ' + (ban.from + 1);
    } else why = bar.notes.some((n) => !n) ? 'missed a beat' : bar.notes.some((n) => n && (n.k < 0 || n.k >= run.ex.tones)) ? 'wrong note' : bar.notes[0].offStart ? 'has to start on the ' + ['root', '3rd', '5th'][run.ex.first] : run.ex.tones === 3 ? 'needs all three notes, one of them twice' : 'same note twice';
    // Stepped: a bar that needed a second try is not a clean bar.
    if (run.ex.grid) { // the notes score, not the bar: the border only says whether the bar was four chord tones
      bar.void = why.startsWith('straight');
      barEls[b].classList.add(why ? 'bad' : 'good');
      tally();
    } else {
      const points = bar.points = why || bar.flawed || bar.slips ? 0 : soft || bar.notes.some((n) => n.state === 'rep') ? 0.5 : 1;
      barEls[b].classList.add(points === 1 ? 'good' : points ? 'part' : 'bad');
      run.good += points;
      score(run.good);
    }
    say(why || soft ? 'Bar ' + (b + 1) + ': ' + (why || soft) : '', why ? 'bad' : 'warn');
    run.judged = b + 1;
    if (run.judged === BARS) finish();
  }

  function heard(note) {
    if (!run) return;
    const midi = Math.round(note.midi);
    if (midi < LOW || midi > HIGH) return;
    if (run.dead && midi === run.dead.midi && note.t - run.dead.at < 0.25) return;
    // Inside a bar the very same note twice in a row is never taken: that is how the note just played, still
    // ringing, shows up when it is heard as a new one. The first note of a bar may repeat the last note of the bar
    // before, when it is a pluck of its own: it starts at least a quarter of a second after that note did (so it is
    // not the same attack read twice), and the listener only reports a note again when its level more than doubles,
    // not when it merely rings on. After a bar is cleared, that first note also has to wait until the ring from the
    // last one has had time to be heard and thrown away.
    const sameAgain = (slot) => midi === run.last && !(slot === 0 && note.t > (run.sameOkAfter || 0) && note.t - run.lastAt > 0.25);
    if (!run.rt) {
      const b = run.pos >> 2, bar = run.bars[b], slot = run.pos & 3;
      if (sameAgain(slot)) return;
      run.last = midi; run.lastAt = note.t; run.sameOkAfter = 0;
      place(run.pos, midi);
      if (bar.notes[slot].state === 'no') { bar.notes[slot] = null; bar.slips = (bar.slips || 0) + 1; return; } // stays red until a right note comes
      run.pos++;
      if (slot === 3) {
        const ban = banned(b);
        if (ban && ban.kind !== 'octaves') { // not an order that counts: clear the bar and play it again
          bar.flawed = true; bar.notes = [null, null, null, null];
          for (let i = b * 4; i < b * 4 + 4; i++) show(i);
          run.pos = b * 4; run.sameOkAfter = note.t + 1.2;
          const ago = b - ban.from;
          say((ban.text ? 'S' + ban.text : 'Same order as ' + (ago === 1 ? 'the last bar' : ago + ' bars ago')) + '. Play another order.', 'bad');
          if (ban.kind === 'repeat') flash(barEls[ban.from]);
        } else judge(b);
      }
      if (run && run.ex.grid) tally();
      if (run) markNow(run.pos);
      return;
    }
    // Real time: the note belongs to the beat nearest to when it was played. How late notes arrive (the sound
    // getting out, then back in through USB) is learned from the notes themselves and remembered.
    const at = note.t - latency, i = Math.round((at - run.start) / run.spb);
    if (i < 0 || i >= BARS * 4 || i < run.judged * 4 || run.bars[i >> 2].notes[i & 3] || sameAgain(i & 3)) return;
    run.last = midi; run.lastAt = note.t;
    latency = Math.max(0, Math.min(0.4, latency + 0.15 * (at - (run.start + i * run.spb))));
    place(i, midi);
    if (run.ex.grid) tally();
  }

  // Stepped: take back the last note heard (a ringing string read as a note, say). A red note that is waiting goes
  // first; after that the last note taken, even when it closed a bar.
  function backspace() {
    if (!run || run.rt) return;
    run.dead = { midi: run.last, at: run.lastAt }; // the note being taken back: don't take that same attack again
    run.last = null;
    const bar = run.bars[run.pos >> 2];
    if (slots[run.pos].classList.contains('no')) { show(run.pos); bar.slips--; return; }
    if (run.pos === 0) return;
    run.pos--;
    const b = run.pos >> 2, prev = run.bars[b];
    if ((run.pos & 3) === 3) { // the bar had been closed: open it again
      if (!run.ex.grid) run.good -= prev.points;
      run.judged = b; prev.order = prev.pitches = null; prev.void = false;
      barEls[b].classList.remove('good', 'part', 'bad');
    }
    prev.notes[run.pos & 3] = null;
    show(run.pos); say('');
    if (run.ex.grid) tally(); else score(run.good);
    markNow(run.pos);
  }

  async function start() {
    if (run || !cur) return;
    $('go').disabled = true;
    try {
      if (!input) await connect();
      if (!input) { say('Plug in your USB input, then tap Start.', 'bad'); return; }
      const c = getCtx();
      await c.resume();
      const rt = prefs.mode === 'rt', tempo = +prefs.tempo;
      let loop = null;
      if (rt && prefs.backing === 'drums') { try { loop = await drumLoop(tempo); } catch (e) { /* falls back to the metronome */ } }
      buildBars();
      run = { rt, ex: exercise(), stage: rt ? prefs.tempo : 's', pos: 0, good: 0, judged: 0, bars: Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null })) };
      if (run.ex.grid) tally(); else score(0);
      if (rt) {
        if (latency === null) latency = (c.outputLatency || 0.04) + 0.02;
        const spb = 60 / tempo, t0 = c.currentTime + 0.3, first = t0 + 4 * spb, end = first + BARS * 4 * spb;
        run.spb = spb; run.start = first;
        run.bus = c.createGain(); run.bus.connect(c.destination);
        for (let i = 0; i < 4; i++) click(run.bus, t0 + i * spb, i === 0);
        if (loop) drums(run.bus, loop, tempo, first, end);
        else for (let i = 0; i < BARS * 4; i++) click(run.bus, first + i * spb, i % 4 === 0);
        requestAnimationFrame(tick);
      } else markNow(0);
      say(rt && prefs.backing === 'drums' && !loop ? 'The drum loop could not load, so this is the metronome.' : '', 'bad');
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (run) run.wake = w; else w.release(); }).catch(() => {});
    } finally { $('go').disabled = false; renderPrefs(); }
  }

  // Real time only: move the cursor with the beat and close each bar once its last note has had time to arrive.
  function tick() {
    if (!run || !run.rt) return;
    const c = getCtx(), beat = Math.floor((c.currentTime - (c.outputLatency || 0) - run.start) / run.spb);
    if (beat < 0) say(String(Math.max(1, beat + 5)), 'big');
    else if ($('status').className === 'big') say('');
    markNow(beat < BARS * 4 ? beat : -1);
    while (run && run.judged < BARS && c.currentTime - latency > run.start + (run.judged + 1) * 4 * run.spb + 0.4) judge(run.judged);
    if (run) requestAnimationFrame(tick);
  }

  function endRun() {
    const r = run;
    run = null;
    if (!r) return null;
    if (r.bus) r.bus.disconnect();
    if (r.wake) r.wake.release().catch(() => {});
    markNow(-1);
    if (r.rt) save('walker-latency', latency);
    return r;
  }

  function finish() {
    const r = endRun(), key = pkey(cur.key), p = progress[key] = progress[key] || {};
    p[r.stage] = Math.max(p[r.stage] || 0, r.good);
    save('walker-progress', progress);
    const pass = passOf(r.ex);
    say(r.good + ' of ' + maxOf(r.ex) + (r.ex.grid ? ' marks' : ' bars') + (r.good >= pass ? '. Passed ✓' : '. ' + pass + ' to pass.'), r.good >= pass ? '' : 'bad');
    renderPrefs();
  }

  function stop() { if (endRun()) { say('Stopped.'); renderPrefs(); } }

  /* ---------------- sound out: metronome and drums ---------------- */

  let ctx = null;
  function getCtx() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return ctx; }

  function click(out, when, accent) {
    const c = getCtx(), osc = c.createOscillator(), g = c.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 1760 : 990;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(accent ? 0.3 : 0.15, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    osc.connect(g); g.connect(out);
    osc.start(when); osc.stop(when + 0.06);
  }

  const loops = {};
  function drumLoop(tempo) {
    const url = 'drums/' + LOOPS[tempo] + '.mp3';
    if (!loops[url]) loops[url] = fetch(url).then((r) => { if (!r.ok) throw new Error('no drum loop'); return r.arrayBuffer(); })
      .then((b) => getCtx().decodeAudioData(b)).catch((e) => { delete loops[url]; throw e; });
    return loops[url];
  }
  // The loop's own tempo is taken from its length (16 beats), so it stays with the beat at any tempo.
  function drums(out, buf, tempo, when, until) {
    const c = getCtx(), src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.loop = true; src.playbackRate.value = tempo / (60 * 16 / buf.duration);
    g.gain.value = 0.4;
    src.connect(g); g.connect(out);
    src.start(when); src.stop(until);
  }

  /* ---------------- sound in: the USB input ---------------- */

  let input = null, level = 0, connecting = false;
  const CAPTURE = `class Capture extends AudioWorkletProcessor {
    constructor() { super(); this.buf = new Float32Array(2048); this.n = 0; this.t = 0; }
    process(inputs) {
      const ch = inputs[0] && inputs[0][0];
      if (ch) {
        if (this.n === 0) this.t = currentFrame / sampleRate;
        this.buf.set(ch, this.n); this.n += ch.length;
        if (this.n >= this.buf.length) { this.port.postMessage({ t: this.t, data: this.buf }, [this.buf.buffer]); this.buf = new Float32Array(2048); this.n = 0; }
      }
      return true;
    }
  }
  registerProcessor('capture', Capture);`;

  function setInput(label) {
    $('input-label').textContent = label;
    $('input').classList.toggle('on', !!input);
  }

  function closeInput() {
    if (!input) return;
    input.stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    input.node.port.onmessage = null;
    input.src.disconnect(); input.node.disconnect();
    input = null; level = 0;
  }

  async function openInput(id, label) {
    const c = getCtx(), audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (id) audio.deviceId = { exact: id };
    const stream = await navigator.mediaDevices.getUserMedia({ audio });
    if (!c.captureReady) c.captureReady = c.audioWorklet.addModule(URL.createObjectURL(new Blob([CAPTURE], { type: 'application/javascript' })));
    await c.captureReady;
    const src = c.createMediaStreamSource(stream), sink = c.createGain();
    const node = new AudioWorkletNode(c, 'capture', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    const listener = window.RP.analysis.liveListener(c.sampleRate, 0.5);
    node.port.onmessage = (ev) => {
      const d = ev.data.data;
      let peak = 0;
      for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
      level = Math.max(peak, level * 0.8);
      listener.push(d, ev.data.t).forEach(heard);
    };
    sink.gain.value = 0; // the input is listened to, never played back
    src.connect(node); node.connect(sink); sink.connect(c.destination);
    input = { id, stream, src, node };
    stream.getAudioTracks()[0].onended = () => { closeInput(); setInput('USB unplugged'); if (run) stop(); };
    setInput(label);
  }

  // Find the USB input and open it. Nothing else is ever opened: with no USB input there is no input.
  async function connect() {
    if (connecting) return;
    connecting = true;
    try {
      const md = navigator.mediaDevices;
      if (!md || !md.getUserMedia) throw new Error('no audio input');
      getCtx().resume();
      const list = async () => (await md.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      let devs = await list();
      if (!devs.some((d) => d.label)) { // names stay hidden until the mic permission is given
        (await md.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop());
        devs = await list();
      }
      const usb = devs.find((d) => /usb|mustang/i.test(d.label));
      const dev = usb || (ANY_INPUT && devs.length ? { deviceId: '', label: 'Default input' } : null);
      if (input && dev && input.id === dev.deviceId) return;
      closeInput();
      if (!dev) { setInput('No USB input'); return; }
      await openInput(dev.deviceId, usb ? 'USB connected' : dev.label);
    } catch (e) {
      closeInput();
      setInput(e && e.name === 'NotAllowedError' ? 'Allow the mic' : 'No USB input');
    } finally { connecting = false; }
  }

  function meter() {
    const db = level > 0 ? 20 * Math.log10(level) : -100; // -60 dB..0 dB across the bar
    $('level').style.width = Math.max(0, Math.min(100, ((db + 60) / 60) * 100)) + '%';
    $('level').style.background = level > 0.95 ? 'var(--bad)' : '';
    requestAnimationFrame(meter);
  }

  /* ---------------- wiring ---------------- */

  $('input').onclick = connect;
  $('back').onclick = () => history.back();
  window.addEventListener('popstate', () => { if (!$('picker').hidden) $('picker').hidden = true; else if (cur) closeChord(); });
  $('go').onclick = () => (run ? stop() : start());
  $('undo').onclick = backspace;
  $('show-notes').onclick = () => { showNotes = !showNotes; labelBars(); };
  // The exercise picker: a full screen of exercises, each with what it asks for and what it does not allow.
  $('exercise').onclick = () => {
    const list = $('picker-list');
    list.textContent = '';
    EXERCISES.forEach((e) => {
      const b = el('button', 'pick' + (e.id === exercise().id ? ' on' : ''));
      b.append(el('strong', '', e.label), el('span', 'play', e.play), el('span', 'no', e.no));
      if (e.half) b.append(el('span', 'half', e.half));
      if (e.zero) b.append(el('span', 'zero', e.zero));
      b.onclick = () => { prefs.exercise = e.id; save('walker-prefs', prefs); renderPrefs(); labelBars(); history.back(); };
      list.append(b);
    });
    history.pushState({ picker: 1 }, '');
    $('picker').hidden = false;
    list.scrollTop = 0;
  };
  $('picker-close').onclick = () => history.back();
  document.querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => { prefs[b.parentElement.dataset.pref] = b.dataset.v; save('walker-prefs', prefs); renderPrefs(); };
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) stop(); });
  // The browser only lets sound run after a touch.
  document.addEventListener('pointerdown', () => { if (ctx && ctx.state === 'suspended') ctx.resume(); });

  if (navigator.mediaDevices) {
    navigator.mediaDevices.addEventListener('devicechange', () => { if (input || $('input-label').textContent !== 'Connect USB') connect(); });
    // Already allowed on an earlier visit: connect straight away.
    if (navigator.permissions) navigator.permissions.query({ name: 'microphone' }).then((p) => { if (p.state === 'granted') connect(); }).catch(() => {});
  }
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  if (history.state) history.replaceState(null, '');
  renderHome();
  meter();
})();
