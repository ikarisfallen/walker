// Hears single bass notes as they are played: onset detection, then a pitch read that ignores strings left ringing.
// Taken from walking-trainer's js/analysis.js, cut down to what the live listener needs.
(function (RP) {
  'use strict';

  function makeFFT(n) {
    const levels = Math.round(Math.log2(n));
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = Math.sin((2 * Math.PI * i) / n); }
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < levels; b++) r |= ((i >>> b) & 1) << (levels - 1 - b);
      rev[i] = r;
    }
    return function fft(re, im) {
      for (let i = 0; i < n; i++) {
        const j = rev[i];
        if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
      }
      for (let size = 2; size <= n; size *= 2) {
        const half = size / 2, step = n / size;
        for (let i = 0; i < n; i += size) {
          for (let j = i, k = 0; j < i + half; j++, k += step) {
            const tr = re[j + half] * cos[k] + im[j + half] * sin[k];
            const ti = -re[j + half] * sin[k] + im[j + half] * cos[k];
            re[j + half] = re[j] - tr; im[j + half] = im[j] - ti;
            re[j] += tr; im[j] += ti;
          }
        }
      }
    };
  }

  // Returns onset times in seconds from the start of `x`.
  // sensitivity: 0 (only strong attacks) … 1 (everything).
  // loose: also give the attacks that do not raise the level (a note played softer than the one still ringing), as
  // [{ t, strong }]: strong = it raised the level. The caller has to tell the others from a wobble inside a held
  // note, by what pitch came in.
  function detectOnsets(input, inputSr, sensitivity, loose) {
    // Work at ~24 kHz with log-spaced bands (8 per octave): plenty for attacks, and fast.
    const dec = Math.max(1, Math.round(inputSr / 24000));
    const sr = inputSr / dec;
    const x = new Float32Array(Math.floor(input.length / dec));
    for (let i = 0; i < x.length; i++) {
      let s = 0;
      for (let k = 0; k < dec; k++) s += input[i * dec + k];
      x[i] = s / dec;
    }
    const N = 512, H = 128;
    const nFrames = Math.floor((x.length - N) / H) + 1;
    if (nFrames < 4) return [];
    const fft = makeFFT(N);
    const win = new Float64Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    const bandOf = new Uint8Array(N / 2);
    for (let k = 1; k < N / 2; k++) bandOf[k] = Math.floor(8 * Math.log2(k));
    const nBands = bandOf[N / 2 - 1] + 1;
    const band = new Float64Array(nBands);
    const re = new Float64Array(N), im = new Float64Array(N);
    const prev = new Float64Array(nBands);
    const flux = new Float64Array(nFrames);
    const rms = new Float64Array(nFrames);
    for (let f = 0; f < nFrames; f++) {
      const o = f * H;
      let e = 0;
      for (let i = 0; i < N; i++) { const v = x[o + i]; re[i] = v * win[i]; im[i] = 0; e += v * v; }
      rms[f] = Math.sqrt(e / N);
      fft(re, im);
      band.fill(0);
      for (let k = 1; k < N / 2; k++) band[bandOf[k]] += re[k] * re[k] + im[k] * im[k];
      let s = 0;
      for (let b = 0; b < nBands; b++) {
        const mag = Math.log1p(1000 * Math.sqrt(band[b]));
        const d = mag - prev[b];
        if (d > 0) s += d;
        prev[b] = mag;
      }
      flux[f] = s;
    }
    flux[0] = 0;

    let maxRms = 0;
    for (const v of rms) maxRms = Math.max(maxRms, v);
    if (maxRms < 0.003) return []; // silence
    const sorted = Array.from(flux).sort((a, b) => a - b);
    const ref = sorted[Math.floor(sorted.length * 0.99)] || 1;
    const fn = flux.map((v) => v / ref);

    const delta = 0.55 - 0.47 * sensitivity;
    const gate = maxRms * Math.pow(10, (-30 - 15 * sensitivity) / 20);
    const minGap = Math.round((0.06 * sr) / H);
    const out = [];
    let last = -Infinity;
    for (let f = 2; f < nFrames - 2; f++) {
      const v = fn[f];
      if (v < fn[f - 1] || v < fn[f + 1] || v < fn[f - 2] || v < fn[f + 2]) continue;
      const lo = Math.max(0, f - 10), hi = Math.min(nFrames, f + 11);
      const local = Array.from(fn.subarray(lo, hi)).sort((a, b) => a - b);
      if (v < local[local.length >> 1] + delta) continue;
      const after = Math.max(rms[f], rms[Math.min(nFrames - 1, f + 2)]);
      if (after < gate) continue;
      // A new note raises the level; spectral wobble inside a held or decaying
      // note doesn't (and would otherwise cut that note short). Plucking a
      // string that is still ringing first stops it with the finger: the level
      // dips, then comes back about as loud as before. Climbing back out of
      // such a dip by at least 6 dB counts as a new note too.
      let before = 0;
      for (let k = Math.max(0, f - 8); k <= Math.max(0, f - 3); k++) before = Math.max(before, rms[k]);
      let dip = Infinity;
      for (let k = Math.max(0, f - 12); k <= f - 1; k++) dip = Math.min(dip, rms[k]);
      let peak = 0;
      for (let k = f; k <= Math.min(nFrames - 1, f + 6); k++) peak = Math.max(peak, rms[k]);
      const strong = !(peak < before * 1.2 && !(dip < before * 0.6 && peak >= dip * 2));
      if (!strong && !loose) continue;
      if (f - last < minGap && loose && strong && out.length && !out[out.length - 1].strong) {
        // A weak detection (the finger landing, a wobble) just before a real attack: the attack is the note.
        out[out.length - 1] = { frame: f, strength: v, strong };
        last = f;
        continue;
      }
      if (f - last < minGap) {
        // Two detections this close are one note: often the finger or bow
        // noise, then the string blooming. The note starts at the first one,
        // so keep that; it just takes on the stronger detection's strength.
        if (out.length) out[out.length - 1].strength = Math.max(out[out.length - 1].strength, v);
        continue;
      }
      out.push({ frame: f, strength: v, strong });
      last = f;
    }
    const times = backtrack(x, sr, out.map((o) => (o.frame * H + N / 2) / sr));
    return loose ? times.map((t, i) => ({ t, strong: out[i].strong })) : times;
  }

  // The flux peak is where a note's sound is surging most, which on a pluck
  // comes after the attack you hear, by an amount that changes with the string
  // and how hard you pluck. Move each onset back to where the level began to
  // rise: where it last crossed a tenth of the way from the quiet before the
  // note up to the note's peak. The level is the loudest sample in the last
  // 20 ms, read every 1 ms: holding the peak that long keeps the waveform of a
  // low string (a 15 ms cycle) from making the level wobble.
  function backtrack(x, sr, onsets) {
    const h = Math.max(1, Math.round(sr * 0.001)), hold = 20;
    const n = Math.floor(x.length / h);
    const blk = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      let m = 0;
      for (let i = k * h, end = i + h; i < end; i++) { const v = Math.abs(x[i]); if (v > m) m = v; }
      blk[k] = m;
    }
    const env = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      let m = 0;
      for (let j = Math.max(0, k - hold + 1); j <= k; j++) if (blk[j] > m) m = blk[j];
      env[k] = m;
    }
    const at = (k) => (k + 0.5) * h / sr;
    const idx = (t) => Math.floor((t * sr) / h);
    let floor = 0; // nothing before the previous note's start
    return onsets.map((t) => {
      const c = idx(t);
      const lo = Math.max(floor, c - 50, 0);   // look back at most ~50 ms
      const hi = Math.min(n - 1, c + 30);      // the peak is within ~30 ms after
      if (hi <= lo) return t;
      let pk = lo;
      for (let k = lo; k <= hi; k++) if (env[k] > env[pk]) pk = k;
      let q = lo;
      for (let k = lo; k <= pk; k++) if (env[k] < env[q]) q = k;
      // Over a louder note still ringing, the new one is only a small bump and
      // its start can't be told from the ringing's own ups and downs: keep the
      // detection as it is.
      if (env[pk] < 2 * env[q]) { floor = c; return t; }
      const thr = env[q] + 0.1 * (env[pk] - env[q]);
      // Walk back from the peak, so a note still ringing underneath can't
      // pull the start earlier.
      let k = pk;
      while (k > q && env[k - 1] >= thr) k--;
      floor = k + 20; // the next note can't start in this one's first ~20 ms
      // Never move later than the detection itself.
      return Math.min(t, at(k));
    });
  }

  // The pitch of the note that STARTS at `t` (seconds), read over the note instead of at one instant, and told
  // apart from whatever was already ringing. `end` is when the next note starts (or the take ends).
  //
  // Why pitchAt is not enough for a walking line: the note before is usually still ringing on another string.
  // Two notes a fifth apart repeat together at the period of a note an octave below the lower one, so a period
  // detector reports that phantom (D3 over a ringing G2 reads as G1). So the candidates the period detector
  // offers are each checked against the spectrum: a real new note has energy at its own fundamental, and that
  // energy was not there just before the attack. Returns { midi (fractional, sounding), conf 0..1 } or null.
  const HANN = new Map();
  function pitchOver(x, sr, t, end) {
    const dec = Math.max(1, Math.round(sr / 12000)), fs = sr / dec;
    const span = Math.max(0.07, Math.min(0.25, (end === undefined || end === null ? t + 1 : end) - t - 0.035));
    const grab = (from, len) => { // decimated samples starting at `from` seconds, or null if outside the take
      const s = Math.round(from * sr), n = Math.floor(len * fs);
      if (s < 0 || s + n * dec > x.length) return null;
      const y = new Float64Array(n);
      for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < dec; k++) v += x[s + i * dec + k]; y[i] = v / dec; }
      return y;
    };
    const post = grab(t + 0.025, span), pre = grab(t - 0.012 - span, span); // after the pick noise; just before the attack
    if (!post) return null;
    let energy = 0; for (let i = 0; i < post.length; i++) energy += post[i] * post[i];
    const level = Math.sqrt(energy / post.length);
    if (level < 0.002) return null;

    // Candidates. Every semitone a bass can play (E1 to about E5), plus every period the YIN difference function
    // dips at, which are tuned exactly. The grid is there because a quiet new note under a loud ringing one may
    // not make a dip of its own.
    const cands = [];
    for (let m = 28; m <= 76; m++) cands.push({ f: 440 * Math.pow(2, (m - 69) / 12), grid: true });
    const tauMin = Math.floor(fs / 1000), tauMax = Math.min(Math.floor(fs / 38), Math.floor(post.length / 2) - 2), W = post.length - tauMax - 2;
    if (W >= 200) {
      const d = new Float64Array(tauMax + 2); let running = 0; d[0] = 1;
      for (let tau = 1; tau <= tauMax + 1; tau++) { let s = 0; for (let i = 0; i < W; i++) { const v = post[i] - post[i + tau]; s += v * v; } running += s; d[tau] = running ? (s * tau) / running : 1; }
      for (let tau = Math.max(2, tauMin); tau <= tauMax; tau++) {
        if (!(d[tau] < d[tau - 1] && d[tau] <= d[tau + 1]) || d[tau] > 0.7) continue;
        const p = d[tau - 1], q = d[tau], r = d[tau + 1], den = p - 2 * q + r, f = fs / (den ? tau + (0.5 * (p - r)) / den : tau);
        [1, 2, 3, 4].forEach((k) => { if (f * k < 700) cands.push({ f: f * k }); }); // and the octaves above, whose own dips may be too shallow
      }
    }

    // Amplitude of one frequency in a window (Goertzel with a Hann window), remembered per frequency.
    const memo = new Map();
    const hannOf = (n) => { let w = HANN.get(n); if (!w) { w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)); HANN.set(n, w); } return w; };
    const amp = (y, f, tag) => {
      if (!y || f >= fs / 2) return 0;
      const key = tag + Math.round(f * 8); if (memo.has(key)) return memo.get(key);
      const w = (2 * Math.PI * f) / fs, cw = 2 * Math.cos(w), n = y.length, win = hannOf(n); let s1 = 0, s2 = 0, norm = 0;
      for (let i = 0; i < n; i++) { const h = win[i], s0 = y[i] * h + cw * s1 - s2; s2 = s1; s1 = s0; norm += h; }
      const v = Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - cw * s1 * s2)) / (norm / 2); memo.set(key, v); return v;
    };
    const WT = [1, 0.8, 0.6, 0.45, 0.3, 0.2];
    const now = (f) => amp(post, f, 'p'), rose = (f) => Math.max(0, amp(post, f, 'p') - amp(pre, f, 'q')); // sounding now; added by this attack
    const score = (f, part) => {
      const v = WT.map((_, h) => part(f * (h + 1))), s = v.reduce((acc, x2, h) => acc + WT[h] * x2, 0);
      if (s <= 0) return 0;
      // A real note sounds at its own fundamental. A phantom (two ringing notes repeating together) does not.
      const p1 = now(f), pTop = Math.max(now(2 * f), now(3 * f), now(4 * f));
      let k = p1 >= 0.25 * pTop ? 1 : 0.05;
      // Energy added half-way between this candidate's harmonics means the note is really an octave lower.
      if (part(1.5 * f) >= 0.3 * Math.max(part(f), part(2 * f))) k *= 0.3;
      return s * k;
    };
    const rank = (part) => cands.map((c) => ({ c, s: score(c.f, part) })).sort((p, q) => q.s - p.s);
    let r = rank(rose), rise = pre ? r[0].s / level : 0; // rise: how much of the note came in with this attack
    if (!pre || r[0].s < 0.05 * level) { r = rank(now); rise = 0; } // nothing rose (the same note plucked again while it rings): what is sounding now
    if (r[0].s <= 0) return null;
    // Prefer an exactly tuned candidate over the semitone grid when one sits on the same note.
    let best = r[0];
    if (best.c.grid) { const tuned = r.find((o) => !o.c.grid && Math.abs(12 * Math.log2(o.c.f / best.c.f)) < 0.6 && o.s >= 0.6 * best.s); if (tuned) best = tuned; }
    const second = r.find((o) => Math.abs(12 * Math.log2(o.c.f / best.c.f)) > 0.6);
    return { midi: 69 + 12 * Math.log2(best.c.f / 440), conf: second && second.s > 0 ? best.s / (best.s + second.s) : 1, rise };
  }

  // Notes as they are played. Give it each block of input with the time of its first sample; it gives back the notes
  // that have started, once each, about a fifth of a second after the attack, read the same way as in a finished
  // take (detectOnsets, then pitchOver) over the last second and a half of sound.
  // onDrop, if given, is told of every attack that was read and then thrown away: { t, midi, why, conf, rise, ratio }.
  function liveListener(sr, sensitivity, onDrop) {
    const KEEP = Math.round(sr * 1.5), LEAD = 0.3, NEED = 0.22;
    let buf = new Float32Array(0), t0 = 0, nextAt = -Infinity, lastPc = null, lastMidi = null;
    const RISE = 0.55; // how much of a note has to be new for a soft attack to count (real soft notes read 0.65 and up; a re-read of the ringing note under 0.5)
    const pcOf = (m) => ((Math.round(m) % 12) + 12) % 12;
    const done = [], soft = []; // attacks already dealt with; soft ones already read
    const clock = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const rms = (from, to) => { const a = Math.max(0, Math.round(from * sr)), b = Math.min(buf.length, Math.round(to * sr)); let e = 0; for (let i = a; i < b; i++) e += buf[i] * buf[i]; return b > a ? Math.sqrt(e / (b - a)) : 0; };
    return {
      push(data, t) {
        const keep = Math.max(0, Math.min(buf.length, KEEP - data.length)), all = new Float32Array(keep + data.length);
        all.set(buf.subarray(buf.length - keep), 0); all.set(data, keep);
        buf = all; t0 = t - keep / sr;
        const len = buf.length / sr, out = [];
        if (len < LEAD + NEED) return out;
        // This runs on the page's own thread about 23 times a second, and the analysis below is the heavy part
        // (an FFT pass over the whole buffer, then the pitch reader for each new note). Two things keep it from
        // starving the page:
        //  - Silence is not analysed. A note has to be heard over the last 0.6 s, so if nothing in that stretch
        //    reaches the level a note needs, there is nothing to find.
        //  - It never takes more than about a third of the time. After an analysis that cost c ms, the next one
        //    waits until 3c ms of sound have gone by. On a fast machine that is every block; on a slow or busy one
        //    it thins out instead of piling up behind the audio. The buffer holds a second and a half and a note
        //    stays in reach for about a second, so the wait is never allowed past a third of a second.
        if (t < nextAt) return out;
        let loud = 0; for (let i = Math.max(0, buf.length - Math.round(sr * 0.6)); i < buf.length; i += 2) { const v = buf[i] < 0 ? -buf[i] : buf[i]; if (v > loud) loud = v; }
        if (loud < 0.004) return out;
        const began = clock();
        let softReads = 0;
        for (const o of detectOnsets(buf, sr, sensitivity, true)) {
          const on = o.t;
          if (on < LEAD || on > len - NEED) continue; // needs sound before it and enough of the note after it
          const abs = t0 + on;
          if (done.some((d) => Math.abs(d - abs) < 0.09)) continue; // already reported (or looked at as a real attack)
          const after = rms(on + 0.02, on + 0.12), before = rms(on - 0.045, on - 0.01);
          const rising = o.strong && after >= before * 1.25;
          const drop = (why, p) => { if (onDrop) onDrop({ t: abs, midi: p ? p.midi : null, why, conf: p ? p.conf : 0, rise: p ? p.rise : 0, ratio: before > 0 ? after / before : 99 }); };
          if (rising) {
            // A real attack is louder than what came just before it. This is the listener as it has always been.
            done.push(abs); if (done.length > 24) done.shift();
            if (after < 0.004) continue;
            const p = pitchOver(buf, sr, on, on + 0.19);
            if (!p || p.conf < 0.4) { drop('unsure', p); continue; }
            // The note just reported, still sounding, and heard again: a string left ringing swells when a finger
            // shifts on it or the hand moves, and that is not a new note. Plucking it again more than doubles its
            // level (the ring has died back, or the finger stopped it first); a swell does not.
            if (before >= 0.004 && pcOf(p.midi) === lastPc && after < before * 2.2) { drop('ring', p); continue; }
            lastPc = pcOf(p.midi); lastMidi = Math.round(p.midi); out.push({ t: abs, midi: p.midi });
            continue;
          }
          // No louder than what was already ringing. A walking line does this all the time: beat 1 is played hard
          // and rings on, and the next note is softer. It is a new note when a pitch came in with the attack that
          // was not sounding before it (rise), and it is not a small bump under a much louder ring. A wobble
          // inside a held note brings no new pitch in. One thrown away here is only remembered so as not to read
          // it again: it must not hide a real attack that follows it closely (the finger lands, then plucks).
          if (after < 0.004 || after < before * 0.3) continue;
          if (soft.some((d) => Math.abs(d - abs) < 0.025)) continue;
          if (softReads >= 1) continue; // (the rest wait for the next pass: each read costs time, and a pass that takes long delays the next one)
          softReads++;
          soft.push(abs); if (soft.length > 48) soft.shift();
          const p = pitchOver(buf, sr, on, on + 0.19);
          if (!p) continue;
          const pc = pcOf(p.midi), m = Math.round(p.midi);
          if (m === lastMidi) continue; // the note still ringing, read again
          if (p.rise < RISE || p.conf < 0.58) { if (p.rise >= 0.25 && p.conf >= 0.45) drop('soft', p); continue; }
          if (pc === lastPc && p.rise < 2 * RISE) { drop('soft', p); continue; } // the ringing note read an octave out
          done.push(abs); if (done.length > 24) done.shift();
          lastPc = pc; lastMidi = m; out.push({ t: abs, midi: p.midi });
        }
        // (Never longer than a third of a second: a note is only in reach for about a second.)
        nextAt = t + Math.min(0.33, (3 * (clock() - began)) / 1000) - data.length / sr;
        return out;
      },
    };
  }

  // expected: [{ index, t, dur, beforeRest, root }] sorted by t;
  // played: [{ t, end, midi|null }] sorted by t (end = release, may be null).
  // Times are AudioContext seconds, already latency-corrected.

  RP.analysis = { liveListener, pitchOver };
})(window.RP = window.RP || {});
