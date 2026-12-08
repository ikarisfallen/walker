// Walker: play the 1 3 5 7 of one chord for 16 bars, a different order every bar.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const TYPES = [
    { id: 'maj7', label: '△7', iv: [0, 4, 7, 11] },
    { id: '7', label: '7', iv: [0, 4, 7, 10] },
    { id: 'm7', label: 'm7', iv: [0, 3, 7, 10] },
    { id: 'm7b5', label: 'ø7', iv: [0, 3, 6, 10] },
    { id: 'dim7', label: '°7', iv: [0, 3, 6, 9] },
  ];
  const BARS = 16;
  const PASS = 14;      // bars out of 16 that count as a pass
  const NO_REPEAT = 4;  // an order can't come back within this many bars
  const STAGES = ['s', '80', '100', '120', '160']; // stepped, then each tempo
  // The drum loops are four bars of 4/4 each. There is no 160 loop, so 160 plays the 180 one slowed down.
  const LOOPS = { 80: 'ballad-4-4-80bpm', 100: 'medium-4-4-100bpm', 120: 'medium-4-4-120bpm', 160: 'up-4-4-180bpm' };
  const ANY_INPUT = new URLSearchParams(location.search).has('any'); // ?any = accept the default input (for trying it on a laptop)

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or off */ } };
  const progress = load('walker-progress', {}); // { '0-maj7': { s: 16, 80: 12 } } = best bars per stage
  const prefs = Object.assign({ mode: 'step', backing: 'click', tempo: '80' }, load('walker-prefs', {}));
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
  const passed = (key, stage) => !!progress[key] && progress[key][stage] >= PASS;

  /* ---------------- start screen ---------------- */

  function renderHome() {
    const g = $('grid');
    g.textContent = '';
    g.append(el('div'));
    TYPES.forEach((type) => g.append(el('div', 'colhead', type.label)));
    ROOTS.forEach((r, root) => {
      g.append(el('div', 'rowhead', r));
      TYPES.forEach((type) => {
        const key = root + '-' + type.id, done = STAGES.filter((s) => passed(key, s));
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
    cur = { key: root + '-' + type.id, name: ROOTS[root] + type.label, pcs, names: spell(root, type) };
    $('title').textContent = cur.name;
    $('show-notes').textContent = 'Show notes';
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false;
    buildBars();
    say('');
    renderPrefs();
  }

  function closeChord() {
    stop();
    cur = null;
    $('title').textContent = 'Walker';
    $('home').hidden = false; $('chord').hidden = true; $('back').hidden = true;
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
        b.textContent = b.dataset.label + (stage && cur && passed(cur.key, stage) ? ' ✓' : '');
      });
    });
    $('rt-opts').hidden = prefs.mode !== 'rt';
    $('go').textContent = run ? 'Stop' : 'Start';
    $('go').classList.toggle('stop', !!run);
  }

  function say(text, cls) { const s = $('status'); s.textContent = text; s.className = cls || ''; }

  let slots = [], barEls = [];
  function buildBars() {
    const box = $('bars');
    box.textContent = ''; slots = []; barEls = [];
    for (let b = 0; b < BARS; b++) {
      const bar = el('div', 'bar');
      for (let i = 0; i < 4; i++) { const s = el('div', 'slot'); slots.push(s); bar.append(s); }
      barEls.push(bar); box.append(bar);
    }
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
  }

  /* ---------------- the exercise ---------------- */

  // A note heard for slot i (0..63).
  function place(i, pc) {
    const bar = run.bars[i >> 2], k = cur.pcs.indexOf(pc);
    const ok = k >= 0 && !bar.notes.some((n) => n && n.pc === pc); // a chord tone, and not one already played this bar
    bar.notes[i & 3] = { pc, k, ok };
    slots[i].textContent = k >= 0 ? cur.names[k] : ROOTS[pc];
    slots[i].className = 'slot ' + (ok ? 'ok' : 'no');
  }

  // The bar is over: was it four chord tones, in an order that is allowed?
  function judge(b) {
    const bar = run.bars[b];
    let why = '';
    bar.notes.forEach((n, i) => { if (!n) { slots[b * 4 + i].textContent = '–'; slots[b * 4 + i].className = 'slot no'; } });
    if (bar.notes.every((n) => n && n.ok)) {
      bar.order = bar.notes.map((n) => '1357'[n.k]).join('');
      if (bar.order === '1357') why = 'straight up (1 3 5 7)';
      else if (bar.order === '7531') why = 'straight down (7 5 3 1)';
      else for (let j = Math.max(0, b - NO_REPEAT); j < b; j++) if (run.bars[j].order === bar.order) why = 'same order as bar ' + (j + 1);
    } else why = bar.notes.some((n) => !n) ? 'missed a beat' : bar.notes.some((n) => n && n.k < 0) ? 'wrong note' : 'same note twice';
    barEls[b].classList.add(why || bar.flawed ? 'bad' : 'good'); // stepped: a bar that needed a second try is not a clean bar
    if (!why && !bar.flawed) run.good++;
    say(why ? 'Bar ' + (b + 1) + ': ' + why : '', 'bad');
    run.judged = b + 1;
    if (run.judged === BARS) finish();
  }

  function heard(note) {
    if (!run) return;
    const pc = ((Math.round(note.midi) % 12) + 12) % 12;
    // The same note twice in a row is never taken. That also covers the usual false reading: the note just played,
    // still ringing, heard as a new one. (After a bar is cleared the same note is allowed again once the ring from
    // the last one has had time to be heard and thrown away.)
    if (pc === run.lastPc && !(run.sameOkAfter && note.t > run.sameOkAfter)) return;
    run.lastPc = pc; run.sameOkAfter = 0;
    if (!run.rt) {
      const b = run.pos >> 2, bar = run.bars[b], slot = run.pos & 3;
      place(run.pos, pc);
      if (!bar.notes[slot].ok) { bar.notes[slot] = null; bar.flawed = true; return; } // stays red until the right note comes
      run.pos++;
      if (slot === 2) { // three notes fix the order: stop a banned one here
        const order = bar.notes.slice(0, 3).map((n) => '1357'[n.k]).join(''), full = order + '1357'.replace(new RegExp('[' + order + ']', 'g'), '');
        let why = full === '1357' ? 'Straight up (1 3 5 7). Play another order.' : full === '7531' ? 'Straight down (7 5 3 1). Play another order.' : '', from = -1;
        for (let j = Math.max(0, b - NO_REPEAT); j < b; j++) if (run.bars[j].order === full) from = j;
        if (from >= 0) why = 'Same order as ' + (b - from === 1 ? 'the last bar' : (b - from) + ' bars ago') + '. Play another order.';
        if (why) {
          bar.flawed = true; bar.notes = [null, null, null, null];
          for (let i = b * 4; i < b * 4 + 4; i++) { slots[i].textContent = ''; slots[i].className = 'slot'; }
          run.pos = b * 4; run.sameOkAfter = note.t + 1.2;
          say(why, 'bad');
          if (from >= 0) flash(barEls[from]);
        }
      }
      if (slot === 3) judge(b);
      if (run) markNow(run.pos);
      return;
    }
    // Real time: the note belongs to the beat nearest to when it was played. How late notes arrive (the sound
    // getting out, then back in through USB) is learned from the notes themselves and remembered.
    const at = note.t - latency, i = Math.round((at - run.start) / run.spb);
    if (i < 0 || i >= BARS * 4 || i < run.judged * 4 || run.bars[i >> 2].notes[i & 3]) return;
    latency = Math.max(0, Math.min(0.4, latency + 0.15 * (at - (run.start + i * run.spb))));
    place(i, pc);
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
      run = { rt, stage: rt ? prefs.tempo : 's', pos: 0, good: 0, judged: 0, bars: Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null })) };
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
    const r = endRun(), p = progress[cur.key] = progress[cur.key] || {};
    p[r.stage] = Math.max(p[r.stage] || 0, r.good);
    save('walker-progress', progress);
    say(r.good + ' of ' + BARS + ' bars' + (r.good >= PASS ? '. Passed ✓' : '. ' + PASS + ' to pass.'), r.good >= PASS ? '' : 'bad');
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
  window.addEventListener('popstate', () => { if (cur) closeChord(); });
  $('go').onclick = () => (run ? stop() : start());
  $('show-notes').onclick = () => { const b = $('show-notes'); b.textContent = b.textContent === 'Show notes' ? cur.names.join('  ') : 'Show notes'; };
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

  if (history.state && history.state.chord) history.replaceState(null, '');
  renderHome();
  meter();
})();
