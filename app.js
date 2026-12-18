// Walker: play the 1 3 5 7 of one chord for 16 bars, a different order every bar.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const TYPES = [
    { id: 'maj7', label: '△7', iv: [0, 4, 7, 11], deg: ['1', '3', '5', '7'] },
    { id: '7', label: '7', iv: [0, 4, 7, 10], deg: ['1', '3', '5', '♭7'] },
    { id: 'm7', label: 'm7', iv: [0, 3, 7, 10], deg: ['1', '♭3', '5', '♭7'] },
    { id: 'm7b5', label: 'ø7', iv: [0, 3, 6, 10], deg: ['1', '♭3', '♭5', '♭7'] },
    { id: 'dim7', label: '°7', iv: [0, 3, 6, 9], deg: ['1', '♭3', '♭5', '♭♭7'] },
  ];
  let BARS = 16; // the bars in a run: 16, or on a tune its whole chorus (set when a page opens)
  const CELL = 4;       // grid scoring: how many marks one square (a chord tone on a beat) holds
  // first = the chord tone every bar must start on (0 root, 1 third, 2 fifth), or null for any. (No exercise sets
  // one at the moment.)
  // noRepeat = an order can't come back within this many bars (0 = no such rule).
  // tones = how many of the chord's notes are used: 4 (1 3 5 7) or 3 (the triad, one note played twice).
  // join = the Approach notes exercise, scored by landings (see placeJoin).
  // grid = scored by the tone-by-beat grid, not bar by bar. play / no / half / zero = what the exercise picker says.
  const EXERCISES = [
    { id: 'tones', demo: 'C2:1 G2:5 E2:3 B2:7 | E2:3 C3:1 B2:7 G2:5', label: 'Chord tones', tones: 4, first: null, noRepeat: 0, grid: true, moves: 3, max: 100, pass: 85,
      // moves: how many marks each move from one chord tone to another holds (see moveCounts)
      play: 'Play the 1 3 5 7 of the chord, in as many different orders as you can. Two grids at the bottom score it. The first has a square for each chord tone on each beat: every chord tone you play adds a mark to its square, and a square holds 4, 64 in all. The second has a square for each move from one chord tone to a different one (1 to 3, 1 to 5, 7 to 3 and so on, 12 moves): every time you play one chord tone straight after another inside a bar it adds a mark, and a square holds 3, 36 in all. One pattern played over and over fills the first grid but not the second. One way to fill both: a line of four bars going up (1 3 5 7, 3 5 7 1, 5 7 1 3, 7 1 3 5), a line coming down (7 5 3 1, 5 3 1 7, 3 1 7 5, 1 7 5 3), a line of 1 5 3 7 (then 5 3 7 1, 3 7 1 5, 7 1 5 3) and a line of 7 3 5 1 (then 3 5 1 7, 5 1 7 3, 1 7 3 5).' },
    { id: 'triad', demo: 'C2:1 G2:5 E2:3 C3:1 | E2:3 C2:1 G2:5 E3:3', label: 'Triads', tones: 3, first: null, noRepeat: 0, grid: true, cell: 5, max: 60, pass: 52,
      play: 'Play only the 1 3 5 of the chord. The grid at the bottom has a square for each of the three notes on each beat. Every one you play adds a mark to its square, and a square holds 5. Fill all 60: each note on each beat, five times.' },
    { id: 'approach', demo: 'C2:1 D2:any F2:any D♯2:½ | E2:3 G2:any A2:any A♭2:½ | G2:5', label: 'Approach notes, up', tones: 4, first: null, noRepeat: 0, join: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beats 2 and 3 are free: play anything. Beat 4 is an approach note, a half step above or below the note that starts the next bar, and then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'approachdown', demo: 'C3:1 A2:any G2:any A♯2:½ | B2:7 G2:any E2:any A♭2:½ | G2:5', label: 'Approach notes, down', tones: 4, first: null, noRepeat: 0, join: true, starts: [0, 3, 2, 1], max: 16, pass: 14,
      play: 'Approach notes with the bar starts going down the chord: in each line of four bars, the bars start on the 1, the 7, the 5, then the 3. Beats 2 and 3 are free: play anything. Beat 4 is an approach note, a half step above or below the note that starts the next bar, and then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'climb', demo: 'C2:1 E2:3 G2:5 F2:½ | E2:3 G2:5 B2:7 F♯2:½ | G2:5', label: 'Climb', tones: 4, first: null, noRepeat: 0, join: true, climb: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beats 2 and 3 climb: each is the next chord tone up from the note before it (from the 3: 5 then 7; from the 7: 1 then 3). Beat 4 is an approach note, a half step above or below the note that starts the next bar, and then you land on that very note. The last bar leads back to the 1. Every landing after a clean climb adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'enclose', demo: 'C2:1 G2:any F2:↑ D♯2:↓ | E2:3 C3:any F♯2:↓ A2:↑ | G2:5', label: 'Enclosures', tones: 4, first: null, noRepeat: 0, join: true, enc: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beat 2 is free: play anything. Beats 3 and 4 enclose the note that starts the next bar: one of them is just above it (a half step or a whole step), the other a half step below it, in either order, and then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of 1, 3, 5 and 7 twice from above-then-below and twice from below-then-above.' },
    { id: 'walk', demo: 'C2:ct A2:any G2:ct D♯2:½ | E2:ct D2:any B2:ct F♯2:½ | G2:ct', label: 'Walking', tones: 4, first: null, noRepeat: 0, walk: true, max: 16, pass: 14,
      play: 'Beat 1 is a chord tone, any one. Beat 2 is free: play anything. Beat 3 is a chord tone again. Beat 4 is an approach note, a half step above or below the note you play next, and that next note, beat 1 of the following bar, is a chord tone of your choosing. So the approach note cannot be judged when you play it: it stays white until you land, and then turns green or red. A bar earns its point when all of that is right. It is four times round: after the last bar it goes straight back to the first, the bars are cleared, and each round is scored on its own (on a chord or a progression, a round that passes counts as a pass). After the fourth round, or when you press Stop, a report compares the session with your earlier ones, sets a couple of notes to start using and follows them from session to session, and shows, chord by chord, which of its notes you played in each session.' },
    { id: 'targets', demo: 'C2:1 D2:any G2:5 F2:½ | E2:3 G♭2:any B2:7 A♭2:½ | G2:5', label: 'Targets on 1 and 3', tones: 4, first: null, noRepeat: 0, join: true, beat3: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beat 2 is free: play anything. Beat 3 is a chord tone, any one but the note the bar started on. Beat 4 is an approach note, a half step above or below the note that starts the next bar, and then you land on that very note. The last bar leads back to the 1. Every bar that gets all of that right adds a mark for its beat 3 note. Fill the grid: put each of the four notes on beat 3 four times.' },
    { id: 'arpexit', demo: 'C2:1 E2:3 G2:5 B2:7 | A2:any G2:any D2:any D♯2:½ | E2:3 G2:5 B2:7 C3:1', label: 'Arpeggio, then exit', tones: 4, first: null, noRepeat: 0, join: true, two: true, units: [0, 1, 2, 3, 3, 2, 1, 0], max: 8, pass: 7,
      play: 'Two bars at a time. Bar one is the arpeggio going up, starting one chord tone higher each time and then coming back down: 1 3 5 7, 3 5 7 1, 5 7 1 3, 7 1 3 5, then 7 1 3 5, 5 7 1 3, 3 5 7 1, 1 3 5 7. Bar two is the way out: beats 1 to 3 are free, and beat 4 is an approach note, a half step above or below the note that starts the next arpeggio. Then you land on that very note. The last bar leads back to the 1. Every landing after a clean arpeggio adds a mark. Fill the grid: land on each of the four notes once from below and once from above.' },
    { id: 'called', demo: 'C2:1 D2:any F2:any D♯2:½ | E2:3 G2:any A2:any A♯2:½ | B2:7', label: 'Called tones', tones: 4, first: null, noRepeat: 0, join: true, called: true, max: 16, pass: 14,
      play: 'The app calls the notes. Beat 1 of every bar is a chord tone the app picks, in a new random order each run, and you have to find it. The first two are showing before you start. After that each note stays hidden (an empty square) until you are in the bar before it. Beats 2 and 3 are free: play anything. Beat 4 is an approach note, a half step above or below the called note of the next bar, and then you land on that very note. The last bar leads back to the 1. Every called note you land on from its approach note adds a mark. In stepped mode it only counts if you find the called note on the first try.' },
    { id: 'bebop', cap: 'Example, the first round in C△7 (it leads into the second, which starts on the 3):', demo: 'C2:1 E2:3 G2:5 B2:7 | C3:1 B2:7 A2:6 A♭2:♭6 | G2:5 F2:4 E2:3 D2:2 | C2:1 D2:±2 F2:↑ D♯2:↓ | E2:3', label: 'Bebop scale', tones: 4, first: null, noRepeat: 0, line: true,
      play: 'Four rounds of four bars. The first round starts on the 1, the second on the 3, the third on the 5 and the fourth on the 7 (on a major chord the fourth starts on the 6). Bar 1 is the arpeggio going up from the round’s starting note: 1 3 5 7, then 3 5 7 1, 5 7 1 3 and 7 1 3 5. Bars 2 and 3 are the chord’s bebop scale coming down from that same note an octave up, eight notes, one to a beat: it ends one step above the note the round started on. Bar 4 starts on that very note. Its beat 2 is a whole step (two semitones) above or below the note the next round starts on, and beats 3 and 4 enclose that note: one of them is just above it (a half step or a whole step), the other a half step below it, in either order. Then you land on it and the next round begins. The last bar leads back to the 1. The bebop scale is the chord’s scale with one extra passing note, which makes it eight notes long, so that starting on a chord tone puts a chord tone on every beat 1 and beat 3: on a dominant, minor or half-diminished chord the extra note is the major 7 between the 1 and the ♭7; on a major chord it is the ♭6 between the 6 and the 5, and the chord tones are 1 3 5 6, which is why the fourth round starts on the 6 there. A bar scores when all four of its notes are right.' },
  ];
  // The Bebop scale exercise: what each beat of its four-bar line is, as semitones above the root and as a label.
  // Four rounds of four bars, starting on the 1, the 3, the 5 and the 7 (the 6 on a major chord, whose bebop scale
  // has 1 3 5 6 as its chord tones). Bar 1 is the arpeggio going up from the round's starting note, bars 2 and 3 are
  // the eight-note scale coming down from that note an octave up, and bar 4 is the starting note again, a note a
  // whole step from the next round's starting note, and an enclosure of that note.
  const BEBOP = {
    maj7: [[0, 11, 9, 8, 7, 5, 4, 2], ['1', '7', '6', '♭6', '5', '4', '3', '2']],
    7: [[0, 11, 10, 9, 7, 5, 4, 2], ['1', '7', '♭7', '6', '5', '4', '3', '2']],
    m7: [[0, 11, 10, 9, 7, 5, 3, 2], ['1', '7', '♭7', '6', '5', '4', '♭3', '2']],
    m7b5: [[0, 11, 10, 8, 6, 5, 3, 1], ['1', '7', '♭7', '♭6', '♭5', '4', '♭3', '♭2']],
    dim7: [[0, 11, 9, 8, 6, 5, 3, 2], ['1', '7', '♭♭7', '♭6', '♭5', '4', '♭3', '2']], // the whole-half diminished scale, already eight notes
  };
  function lineTones(r) { // round r: the arpeggio from its starting note, as [semitones above the root], [labels]
    const t = cur.type;
    if (t.id === 'maj7' && r === 3) return [[9, 0, 4, 7], ['6', '1', '3', '5']];
    return [[0, 1, 2, 3].map((j) => t.iv[(r + j) % 4]), [0, 1, 2, 3].map((j) => t.deg[(r + j) % 4])];
  }
  // Slot i of the line: { off, label, dir } (dir: -1 the note comes down from the one before, 1 up, 0 either), or
  // { step, target } or { enc, target } for the notes of bar 4 that aim at the next round's starting note.
  function lineAt(i) {
    const r = (i >> 4) & 3, u = (i >> 2) & 3, slot = i & 3, sc = BEBOP[cur.type.id], tn = lineTones(r);
    if (u === 0) return { off: tn[0][slot], label: tn[1][slot], dir: slot ? 1 : 0 };
    if (u < 3) { const n = (u - 1) * 4 + slot, j = (sc[0].indexOf(tn[0][0]) + n) % 8; return { off: sc[0][j], label: sc[1][j], dir: n ? -1 : 1 }; }
    const target = lineTones((r + 1) & 3)[0][0];
    return slot === 0 ? { off: tn[0][0], label: tn[1][0], dir: -1 } : slot === 1 ? { step: true, label: '±2', target } : { enc: true, label: '↕', target };
  }
  // The quiz: 16 boxes, each one chord (from the chords opened so far) and one of its notes to play. It runs on the
  // same bars as the exercises, using only beat 1 of each: in real time a box is a bar and its note goes on beat 1.
  const QUIZ = { id: 'quiz', label: 'Quiz', tones: 4, first: null, noRepeat: 0, quiz: true, max: 32, pass: 28 }; // 2 a box: the note, and a fresh octave
  // Progressions. A row of the home page has three: the ii-V and the V-I (a bar of each, back and forth) and the
  // ii-V-I (a bar of the ii, a bar of the V, two of the I). They take the Required exercises and these Additional
  // ones, each bar on its own chord.
  const PROG_OK = ['tones', 'approach', 'approachdown', 'called', 'climb', 'enclose', 'targets', 'walk'];
  const LOW = 29, HIGH = 64; // notes taken: F1 to E4, three full octaves (every note name three times)
  const STAGES = ['s', '80', '100', '120', '160']; // stepped, then each tempo
  // The drum loops are four bars of 4/4 each. There is no 160 loop, so 160 plays the 180 one slowed down.
  const LOOPS = { 80: 'ballad-4-4-80bpm', 100: 'medium-4-4-100bpm', 120: 'medium-4-4-120bpm', 160: 'up-4-4-180bpm' };
  const BUILD = '17 Dec, 9:18 pm'; // when this version was made: shown in Settings, so it can be checked on the phone
  const ANY_INPUT = new URLSearchParams(location.search).has('any'); // ?any = accept the default input (for trying it on a laptop)

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or off */ } };
  const progress = load('walker-progress', {}); // { '0-maj7': { s: 16, 80: 12 } } = best bars per stage
  const prefs = Object.assign({ exercise: 'tones', mode: 'step', backing: 'click', tempo: '80', tone: 'maj', style: 'app', ask: 'all' }, load('walker-prefs', {}));
  if (prefs.from) { if (prefs.exercise === 'walk') prefs.exercise = prefs.from; delete prefs.from; } // the app was closed on a tune's page: the exercise chosen before it
  const exercise = () => (cur && cur.quiz ? QUIZ : EXERCISES.find((e) => e.id === prefs.exercise) || EXERCISES[0]);
  // Each exercise keeps its own progress for a chord. (Chord tones has the bare chord key, as it always had.)
  // (Chord tones is 'g:' since it went to grid scoring; its old bar scores sit under the bare chord key, unused.)
  const pkey = (chord) => pre(exercise().id) + ':' + chord;
  const cellOf = (ex) => (ex.cell || CELL) * SCALE(); // (SCALE: a chorus longer than 16 bars holds more marks a square)
  const beatsOf = (ex) => ex.beats || [0, 1, 2, 3]; // the beats a grid exercise scores
  const marks = (ex) => !!(ex.grid || ex.join); // scored by marks in a grid drawn at the bottom, not by bars
  const SCALE = () => BARS / 16; // a tune's chorus is longer than 16 bars: its marks and its pass mark grow with it
  const maxOf = (ex) => (ex.max || 16) * SCALE(), passOf = (ex) => (ex.pass || 14) * SCALE(); // bar-scored exercises: 14 of 16 bars
  // Knowing a chord. A chord is known when each Required exercise (Chord tones, the two approach exercises,
  // Called tones) and the chord's quiz has been passed in real time on two different days. 'walker-days' keeps the
  // days of those passes per exercise and card. A pass from before the days were kept counts as one day.
  // ?all opens everything.
  const days = load('walker-days', {});
  if (prefs.ask === '0') prefs.ask = 'all'; // the quiz no longer asks roots
  const TEMPOS = ['80', '100', '120', '160'], NEED = 2;
  const pre = (id) => ({ tones: 'g', triad: 'g3' }[id] || id);
  const GATES = [{ label: 'Chord tones', ids: ['tones'] }, { label: 'Approach notes, up', ids: ['approach'] }, { label: 'Approach notes, down', ids: ['approachdown'] }, { label: 'Called tones', ids: ['called'] }, { label: 'Quiz', ids: ['quiz'] }]; // the quiz is the chord's own, opened from its page
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  // Stars. Each tempo is one star: half for a real-time pass at that tempo or faster, full once that has happened
  // on two different days. 'walker-days' holds { tempo: [days] } per exercise and chord (a bare list, from before
  // the stars, is days at 100). A pass saved before the days were kept counts as one day. Stepped earns no star.
  const dayList = (v) => (Array.isArray(v) ? { 100: v } : v || {});
  // On how many days (0 to 2) was this chord passed at tempo T or faster, in any of these exercises?
  function tempoDays(ids, chord, T) {
    const set = new Set();
    let old = 0;
    ids.forEach((id) => {
      const key = pre(id) + ':' + chord, p = progress[key], d = dayList(days[key]), pass = passOf(id === 'quiz' ? QUIZ : EXERCISES.find((e) => e.id === id) || EXERCISES[0]);
      TEMPOS.filter((t) => +t >= +T).forEach((t) => { (d[t] || []).forEach((x) => set.add(x)); if (p && p[t] >= pass) old = 1; });
    });
    return Math.min(NEED, Math.max(set.size, old));
  }
  // Medals. An exercise on a card earns bronze for a real-time pass at 100 (or faster) on two different days, silver
  // for 120 and gold for 160. levelOf gives { lv: 0 to 3, half: the next medal has its first day }.
  const LEVELS = [['100', 'bronze'], ['120', 'silver'], ['160', 'gold']];
  function levelOf(ids, chord) {
    let lv = 0;
    LEVELS.forEach(([T], i) => { if (tempoDays(ids, chord, T) === NEED) lv = i + 1; });
    return { lv, half: lv < 3 && tempoDays(ids, chord, LEVELS[lv][0]) === 1 };
  }
  // Complete (known): every Required exercise at silver, which is 120 on two different days. That is what opens the
  // next thing. Gold, 160 on two days, is the expert level and opens nothing more.
  // A chord has a fifth requirement, its own quiz in real time: typed on the keyboard, at any tempo. A quiz played
  // on the bass is practice. A progression (its key starts with 'p') has no quiz.
  const fromOf = (id) => (id === 'quiz' ? '80' : '120');
  const daysAt = (ids, chord) => tempoDays(ids, chord, fromOf(ids[0]));
  const PGATES = GATES.filter((g) => g.ids[0] !== 'quiz');
  const TGATES = [{ label: 'Walking', ids: ['walk'] }]; // a tune (its key starts with 'pt-'): Walking, and nothing else is played on it
  const gatesOf = (key) => (key.startsWith('pt-') ? TGATES : key[0] === 'p' ? PGATES : GATES);
  const known = (key) => gatesOf(key).every((g) => daysAt(g.ids, key) === NEED);
  // A card's own medal is its lowest across what it requires (the quiz, once done, holds nothing back).
  const cardLevel = (key) => Math.min(...gatesOf(key).map((g) => (g.ids[0] === 'quiz' ? (daysAt(g.ids, key) === NEED ? 3 : 0) : levelOf(g.ids, key).lv)));
  // Pacing. An exercise on a chord counts once a day (a pass that counts toward knowing it); DAILY of those is a day's work.
  const DAILY = 10;
  // Time practising per day, in seconds ('walker-time'): counted only while an exercise or quiz is running, from
  // Start to its end or Stop. The home page and the other screens do not count, and neither does a stepped run in
  // which no note has been heard for half a minute.
  const time = load('walker-time', {});
  // Everything passed, for the practice history ('walker-log'): { day: { key: [how] } }, where how is 's' (stepped),
  // a tempo, or a tempo and 'b' (a quiz answered on the bass). It includes what does not count toward anything.
  const log = load('walker-log', {});
  setInterval(() => { if (run && !document.hidden && (run.rt || Date.now() - run.act < 30000)) { time[today()] = (time[today()] || 0) + 1; save('walker-time', time); } }, 1000);
  const minsToday = () => Math.round((time[today()] || 0) / 60) + ' min';
  const didToday = (id, chord, from) => { const d = dayList(days[pre(id) + ':' + chord]); return TEMPOS.some((t) => +t >= (from || 0) && (d[t] || []).includes(today())); };
  // How many passes have counted today: a Required exercise (or a chord's quiz) on any card, at the tempo that counts.
  const todayCount = () => Object.keys(days).filter((key) => {
    const p = key.slice(0, key.indexOf(':')), g = GATES.find((x) => pre(x.ids[0]) === p), d = dayList(days[key]);
    return !!g && !key.startsWith('quiz:quiz') && TEMPOS.some((t) => +t >= +fromOf(g.ids[0]) && (d[t] || []).includes(today()));
  }).length;
  const OPEN_ALL = new URLSearchParams(location.search).has('all');
  // The 2-5-1 used to be one exercise of its own, saved as '251:maj-0'. It is now Called tones on the ii-V-I card
  // ('called:p251-maj-0'). Keys finished under the old rules are remembered, so nothing they opened locks again.
  (function migrate() {
    const isOld = (k) => k.startsWith('251:') || k.startsWith('251enc:');
    if (![progress, days].some((s) => Object.keys(s).some(isOld)) && !Object.keys(log).some((d) => Object.keys(log[d]).some(isOld))) return;
    const leg = load('walker-legacy', { maj: [], min: [] });
    for (let k = 0; k < 12; k++) ['maj', 'min'].forEach((s) => { if ((dayList(days['251:' + s + '-' + k])['160'] || []).length >= NEED && !leg[s].includes(k)) leg[s].push(k); });
    const to = (k) => k.replace(/^251enc:/, 'enclose:p251-').replace(/^251:/, 'called:p251-');
    const move = (o) => Object.keys(o).filter(isOld).forEach((k) => { if (!(to(k) in o)) o[to(k)] = o[k]; delete o[k]; });
    move(progress); move(days); Object.keys(log).forEach((d) => move(log[d]));
    save('walker-progress', progress); save('walker-days', days); save('walker-log', log); save('walker-legacy', leg);
  })();
  const legacy = load('walker-legacy', { maj: [], min: [] });
  // Chord tones used to score all four beats, 64 marks with 56 to pass. It is now 32 with 28 to pass: the best
  // scores kept from before are halved, once, so that an old run that did not pass still reads as one that did not.
  // ... and then it went back to four chord tones a bar and 64 marks: the halved scores are doubled again.
  if (legacy.half !== 2) {
    if (legacy.half === 1) Object.keys(progress).filter((k) => k.startsWith('g:')).forEach((k) => Object.keys(progress[k]).forEach((t) => { progress[k][t] *= 2; }));
    legacy.half = 2;
    save('walker-progress', progress); save('walker-legacy', legacy);
  }
  // For a day, 'targets' stood in for Chord tones as a Required exercise (with Chord tones' days copied into it),
  // and then Chord tones came back. Whatever 'targets' holds from then is merged into Chord tones, once, so no pass
  // that counted is lost.
  if (legacy.swap !== 2) {
    if (legacy.swap === 1) Object.keys(days).filter((k) => k.startsWith('targets:')).forEach((k) => {
      const to = 'g:' + k.slice(8), src = dayList(days[k]), dst = days[to] = dayList(days[to]);
      Object.keys(src).forEach((t) => { dst[t] = [...new Set([...(dst[t] || []), ...src[t]])]; });
    });
    legacy.swap = 2;
    save('walker-days', days); save('walker-legacy', legacy);
  }
  // The home page: two rows for each key, the major and then its relative minor (C major, A minor), the keys most
  // tunes are in first. A row is three chords and then the three progressions made from them. Major: ii, V, I, then ii-V, V-I,
  // ii-V-I. Minor: iiø, V, i, then iiø-V, V-i, iiø-V-i. The twelve diminished chords have rows of their own at the
  // end, in the order of the minor keys they are the vii° of.
  const KEYS = [0, 5, 10, 3, 7, 8, 1, 2, 9, 4, 6, 11]; // C F B♭ E♭ G A♭ D♭ D A E G♭ B: roughly from the most common key for jazz standards to the least
  const KINDS = [25, 51, 251], PBARS = { 25: [0, 1, 0, 1], 51: [1, 2, 1, 2], 251: [0, 1, 2, 2] }; // the chord of each bar, as an index into the trio
  // A diminished chord is named as the vii° of its minor key, so five of them go by their sharp names (G♯°7 in A minor).
  const rootName = (root, type) => (type.id === 'dim7' && { 8: 'G♯', 1: 'C♯', 3: 'D♯', 6: 'F♯', 10: 'A♯' }[root]) || ROOTS[root];
  const REL = (k) => (k + 9) % 12; // the relative minor of a major key
  const MINORS = KEYS.map(REL);
  const trio = (k, minor) => [[(k + 2) % 12, minor ? 3 : 2], [(k + 7) % 12, 1], [k, minor ? 2 : 0]]; // ii, V, I as [root, index into TYPES]
  const pkeyOf = (kind, k, minor) => 'p' + kind + '-' + (minor ? 'min' : 'maj') + '-' + k;
  const pname = (kind, minor) => (kind === 25 ? (minor ? 'iiø–V' : 'ii–V') : kind === 51 ? (minor ? 'V–i' : 'V–I') : minor ? 'iiø–V–i' : 'ii–V–I');
  const kroot = (k, minor) => (minor && { 6: 'F♯', 1: 'C♯', 8: 'G♯' }[k]) || ROOTS[k]; // three minor keys go by their sharp names
  const keyLabel = (k, minor) => kroot(k, minor) + (minor ? ' minor' : ' major');
  const cname = (root, t) => rootName(root, TYPES[t]) + TYPES[t].label;
  const knows = (root, t) => known(root + '-' + TYPES[t].id);
  const major = (k) => trio(k, false).every(([r, t]) => knows(r, t));
  const minorSide = (k) => trio(k, true).every(([r, t]) => knows(r, t));
  // A row is finished when its three chords are known and its three progressions are complete.
  const rowDone = (k, minor) => (minor ? minorSide(k) : major(k)) && KINDS.every((kind) => known(pkeyOf(kind, k, minor)));
  // What opens the next things: the major row finished (the next key's I, and the row of its relative minor), and
  // the minor ii-V-i complete (the vii°). A key finished under the old rules counts too.
  const won = (k) => rowDone(k, false) || legacy.maj.includes(k);
  const wonMin = (k) => (minorSide(k) && known(pkeyOf(251, k, true))) || legacy.min.includes(k);
  const openCount = () => TUNES.filter((t) => !t.free).reduce((n, t) => n + KEYS.filter((k) => isOpenT(t, k)).length, 0) + ROOTS.reduce((n, _, r) => n + TYPES.filter((_t, t) => isOpen(r, t)).length, 0) + KEYS.reduce((n, k) => n + KINDS.filter((kind) => isOpenP(kind, k, false)).length + KINDS.filter((kind) => isOpenP(kind, k, true)).length, 0);
  const mname = (k) => 'the three ' + ROOTS[k] + ' major progressions (ii–V, V–I and ii–V–I)';
  const touched = (chord) => EXERCISES.some((e) => progress[pre(e.id) + ':' + chord]); // played before: never locked again
  // What opens a chord: [is it met, how to say it]. In a key the I comes first, then its V and ii. Once the major
  // row is finished, the row of its relative minor opens: the iiø, the V and the i. A key's I opens when the major
  // row of the key before it is finished.
  function gate(root, t) {
    const id = TYPES[t].id;
    if (id === 'maj7') {
      const i = KEYS.indexOf(root);
      return i ? [won(KEYS[i - 1]), 'have completed ' + mname(KEYS[i - 1])] : [true, ''];
    }
    // (E7 is the V of A major and of A minor, whose row sits under C major. Am7 is the ii of G and the i of A minor.)
    if (id === '7') { const k = (root + 5) % 12, rel = (root + 8) % 12; return [knows(k, 0) || won(rel), 'know ' + cname(k, 0) + ', or have completed ' + mname(rel)]; }
    if (id === 'm7') { const k = (root + 10) % 12, rel = (root + 3) % 12; return [knows(k, 0) || won(rel), 'know ' + cname(k, 0) + ', or have completed ' + mname(rel)]; }
    if (id === 'm7b5') { const rel = (root + 1) % 12; return [won(rel), 'have completed ' + mname(rel)]; }
    const k = (root + 1) % 12; // the vii° of this key
    return [wonMin(k), 'have completed the ' + keyLabel(k, true) + ' iiø–V–i'];
  }
  // What opens a progression: its chords being known.
  function gateP(kind, k, minor) {
    const need = [...new Set(PBARS[kind])].map((i) => trio(k, minor)[i]);
    return [need.every(([r, t]) => knows(r, t)), 'know ' + need.map(([r, t]) => cname(r, t)).join(need.length > 2 ? ', ' : ' and ')];
  }
  const isOpenP = (kind, k, minor) => OPEN_ALL || touched(pkeyOf(kind, k, minor)) || gateP(kind, k, minor)[0];
  // Tunes: one chorus, in the major key k and its relative minor. A chord is [semitones above k, index into TYPES];
  // form is the chord of each bar, eight bars to a group. A tune written with 'bars' in place of 'form' has a word for
  // each bar, of one chord or two: the second chord starts on beat 3. A tune opens when its chords are known, and
  // nothing waits on it. Walking is the one exercise played on a tune.
  const TUNES = [
    { id: 'al', name: 'Autumn Leaves', minor: true, chords: { a: [2, 2], b: [7, 1], c: [0, 0], d: [5, 0], e: [11, 3], f: [4, 1], g: [9, 2] }, form: 'abcdefgg abcdefgg efggabcd efggdfgg' },
    // For fun, not part of the path: always open, in its own key only, drawn under everything else and never offered
    // as the next thing to do.
    { id: 'gs', name: 'Giant Steps', free: true, keys: [11], chords: { a: [0, 0], b: [3, 1], c: [8, 0], d: [11, 1], e: [4, 0], f: [10, 2], g: [7, 1, 1], h: [6, 2], i: [2, 2, 1] }, bars: 'ab cd e fb cd eg a hd e fb c ig a hd e ig' },
  ];
  const tkeys = (t) => t.keys || KEYS, PATH_TUNES = () => TUNES.filter((t) => !t.free);
  // Each bar of the chorus: its chord, and its second chord or null. A chord is [root, type, spell the root as a sharp].
  const tuneSpec = (t, k) => { const one = (ch) => (ch ? [(k + t.chords[ch][0]) % 12, t.chords[ch][1], t.chords[ch][2]] : null); return (t.bars ? t.bars.split(' ') : t.form.replace(/ /g, '').split('')).map((w) => [one(w[0]), one(w[1])]); };
  const tkeyOf = (t, k) => 'pt-' + t.id + '-' + k;
  const isTune = (key) => key.startsWith('pt-');
  const tname = (t, k) => t.name + ' in ' + keyLabel(t.minor ? REL(k) : k, t.minor);
  const tshort = (t, k) => kroot(t.minor ? REL(k) : k, t.minor) + (t.minor ? 'm' : '');
  function gateT(t, k) {
    const need = Object.values(t.chords).map(([o, ty]) => [(k + o) % 12, ty]);
    return [need.every(([r, ty]) => knows(r, ty)), 'know ' + need.map(([r, ty]) => cname(r, ty)).join(', ')];
  }
  const isOpenT = (t, k) => OPEN_ALL || !!t.free || touched(tkeyOf(t, k)) || gateT(t, k)[0];
  const TUNE_OK = ['walk'];
  // Staying on the path. The Required exercises are the work; the Additional ones open for a card once it is complete.
  const REQUIRED = GATES.flatMap((g) => g.ids), isReq = (id) => REQUIRED.includes(id);
  const openEx = (id) => isReq(id) || id === 'tones'; // never locked: the Required ones, and Chord tones, the warm-up
  const extraOpen = (chord) => OPEN_ALL || (chord ? known(chord) : ROOTS.some((_, r) => TYPES.some((t) => known(r + '-' + t.id))));
  // What to practise next: the earliest card that is open but not complete, and its first Required exercise still
  // to do. Order: the major rows key by key (I, V, V-I, ii, ii-V, ii-V-I), then the minor rows, then the diminished chords.
  // Today's list, over every open card in that order. left: what can still count today (not finished, and not
  // already passed today with a pass that counts). done: what was passed today. wait: an open card is not complete yet.
  // next: what is still unfinished after today, which is tomorrow's list. gold, extra, tunes: what is worth playing
  // once the day is done, none of it needing a new day (the Keep going list): a silver exercise not yet gold, the
  // first Additional exercise not yet silver on a complete card, and Walking on a tune.
  const playedToday = (key) => sessions.some((x) => x.key === key && x.d === today()); // a tune: a Walking session on it today
  function todayList() {
    const cards = [], seen = new Set(), left = [], done = [], next = [], gold = [], extra = [], tunes = [];
    const chord = (root, t) => cards.push({ key: root + '-' + TYPES[t].id, name: cname(root, t), open: () => isOpen(root, t), root, t });
    const prog = (kind, k, minor) => cards.push({ key: pkeyOf(kind, k, minor), name: keyLabel(k, minor) + ' ' + pname(kind, minor), open: () => isOpenP(kind, k, minor), prog: true, kind, k, minor });
    KEYS.forEach((k) => { chord(k, 0); chord((k + 7) % 12, 1); prog(51, k, false); chord((k + 2) % 12, 2); prog(25, k, false); prog(251, k, false); });
    MINORS.forEach((k) => { chord((k + 2) % 12, 3); chord((k + 7) % 12, 1); chord(k, 2); prog(51, k, true); prog(25, k, true); prog(251, k, true); });
    PATH_TUNES().forEach((t) => KEYS.forEach((k) => cards.push({ key: tkeyOf(t, k), name: tname(t, k), open: () => isOpenT(t, k), prog: true, tune: t, k })));
    MINORS.forEach((k) => chord((k + 11) % 12, 4));
    let wait = false;
    cards.forEach((c) => {
      if (seen.has(c.key) || !c.open()) return; // (a minor seventh chord sits in two rows)
      seen.add(c.key);
      if (c.tune) { if (!playedToday(c.key)) tunes.push(Object.assign({ ex: 'walk', label: 'Walking' }, c)); return; } // a tune is never finished, so it is not on the path: only in Keep going
      if (!known(c.key)) wait = true;
      gatesOf(c.key).forEach((g) => {
        const it = Object.assign({ ex: g.ids[0], label: g.label }, c);
        if (didToday(g.ids[0], c.key, +fromOf(g.ids[0]))) done.push(it); else if (daysAt(g.ids, c.key) < NEED) left.push(it);
        if (daysAt(g.ids, c.key) < NEED) next.push(it);
        if (g.ids[0] !== 'quiz' && levelOf(g.ids, c.key).lv === 2 && !didToday(g.ids[0], c.key, 160)) gold.push(Object.assign({ tempo: '160' }, it));
      });
      if (c.tune || !known(c.key)) return;
      const e = EXERCISES.find((x) => !isReq(x.id) && (!c.prog || PROG_OK.includes(x.id)) && levelOf([x.id], c.key).lv < 2 && !didToday(x.id, c.key));
      if (e) extra.push(Object.assign({ ex: e.id, label: e.label }, c));
    });
    TUNES.filter((t) => t.free).forEach((t) => tkeys(t).forEach((k) => { if (!playedToday(tkeyOf(t, k))) tunes.push({ ex: 'walk', label: 'Walking', key: tkeyOf(t, k), name: tname(t, k), prog: true, tune: t, k }); }));
    return { left, done, wait, next, gold, extra, tunes };
  }
  function nextUp() {
    const l = todayList();
    return l.left[0] || (l.wait ? { wait: true } : null); // everything open has had today's pass: the rest takes another day
  }
  // Open an exercise (or the chord's quiz) on a card, from Next or from the Today list.
  function goTo(nx, replace) {
    if (nx.ex !== 'quiz') { prefs.exercise = nx.ex; save('walker-prefs', prefs); }
    if (nx.tempo) { prefs.tempo = nx.tempo; prefs.mode = 'rt'; save('walker-prefs', prefs); } // (a gold pass is at 160, in real time)
    if (replace) history.replaceState({ chord: 1 }, ''); else history.pushState({ chord: 1 }, '');
    if (nx.tune) return openTune(nx.tune, nx.k);
    if (nx.prog) return openProg(nx.k, nx.minor, nx.kind);
    openChord(nx.root, TYPES[nx.t]);
    if (nx.ex === 'quiz') { prefs.kbd = true; prefs.mode = 'rt'; save('walker-prefs', prefs); history.pushState({ quiz: 1 }, ''); openChord(null, null, cur); } // the chord's page, then its quiz on top, keyboard open: only a typed pass counts
  }
  // A saved key ('g:0-maj7', 'quiz:7-7', 'called:p251-maj-0') as words: the exercise and what it was played on.
  function keyName(key) {
    const i = key.indexOf(':'), p = key.slice(0, i), rest = key.slice(i + 1), j = rest.indexOf('-'), a = rest.slice(0, j), b = rest.slice(j + 1);
    const ex = EXERCISES.find((e) => pre(e.id) === p), type = TYPES.find((t) => t.id === b), m = /^p(25|51|251)-(maj|min)-(\d+)$/.exec(rest);
    const label = p === 'quiz' ? 'Quiz' : ex ? ex.label : p.startsWith('251') ? '2-5-1' : p;
    if (p === 'quiz' && rest.startsWith('quiz')) return 'Quiz on all the open chords';
    const tm = /^pt-(\w+)-(\d+)$/.exec(rest), tt = tm && TUNES.find((t) => t.id === tm[1]);
    if (tt) return label + ' on ' + tname(tt, +tm[2]);
    if (m) return label + ' on ' + keyLabel(+m[3], m[2] === 'min') + ' ' + pname(+m[1], m[2] === 'min');
    return label + ' on ' + (a === 'maj' || a === 'min' ? ROOTS[+b] + (a === 'min' ? ' minor' : ' major') : type ? ROOTS[+a] + type.label : rest);
  }
  // The practice screen: every earlier day with its minutes and everything passed on it (stepped, real time, counting or not), oldest at the top, and at the
  // bottom today: what is left of the day's ten, chord by chord (only passes that can count today, on chords that
  // are open), then what has been passed today. It opens scrolled to today.
  function openToday() {
    const list = $('today-list'), l = todayList(), did = todayCount(), room = Math.max(0, DAILY - did);
    list.textContent = '';
    const by = {}, stamp = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const add = (date, key, how) => { const l = (by[date] = by[date] || {})[key] = by[date][key] || []; if (!l.includes(how)) l.push(how); };
    Object.keys(days).forEach((key) => { const dl = dayList(days[key]); Object.keys(dl).forEach((tempo) => (dl[tempo] || []).forEach((date) => add(date, key, tempo))); });
    Object.keys(log).forEach((date) => Object.keys(log[date]).forEach((key) => log[date][key].forEach((how) => add(date, key, how))));
    const rank = (h) => (h === 's' ? 0 : parseInt(h, 10) * 2 + (h.endsWith('b') ? 1 : 0));
    // Does this pass move anything on? A Required exercise in real time at 120 or faster, or the chord's own quiz typed in real time.
    const counts = (key, h) => {
      const p = key.slice(0, key.indexOf(':')), g = GATES.find((x) => pre(x.ids[0]) === p);
      if (h === 's' || h.endsWith('b') || key.startsWith('quiz:quiz')) return false;
      return !!g && +h >= +fromOf(g.ids[0]);
    };
    // A day's lines: what counted, in green with a tick, then the rest as plain text.
    const lines = (d) => {
      const out = [], keys = Object.keys(by[d]);
      [true, false].forEach((yes) => keys.forEach((key) => {
        const hs = by[d][key].filter((h) => counts(key, h) === yes).sort((x, y) => rank(x) - rank(y));
        if (hs.length) out.push(el('p', yes ? 'day-line counts' : 'day-line', (yes ? '✓ ' : '') + keyName(key) + ' · ' + hs.map((h) => (h === 's' ? 'stepped' : h.endsWith('b') ? parseInt(h, 10) + ' on the bass' : h)).join(', ')));
      }));
      return out;
    };
    Object.keys(time).forEach((d) => { by[d] = by[d] || {}; });
    const past = Object.keys(by).filter((d) => d !== today()).sort((a, b) => stamp(a) - stamp(b));
    if (!past.length) list.append(el('p', 'pick-note', 'Earlier days will be listed here, above today.'));
    past.forEach((d) => {
      list.append(el('h3', 'day-head', stamp(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' + Math.round((time[d] || 0) / 60) + ' min'));
      const keys = Object.keys(by[d]);
      if (!keys.length) list.append(el('p', 'day-line', 'Nothing passed.'));
      list.append(...lines(d));
    });
    const head = el('h3', 'day-head now', 'Today');
    list.append(head);
    list.append(el('p', 'pick-note', did + ' passed today · ' + minsToday() + '. ' + (room && !l.left.length ? 'Everything open is done for today; the rest needs a second day.' : !room ? 'That is today’s ' + DAILY + '. Done for today.' : 'Tap one to open it. You do not have to finish the list.')));
    let name = null;
    l.left.slice(0, room).forEach((it) => {
      if (it.name !== name) { name = it.name; list.append(el('h3', 'pick-group', name)); }
      const b = el('button', 'pick today-item', it.label);
      b.onclick = () => { $('today').hidden = true; goTo(it, true); };
      list.append(b);
    });
    if (by[today()] && Object.keys(by[today()]).length) { // everything passed today, whether or not it counts toward anything
      list.append(el('h3', 'pick-group', 'Passed today'));
      list.append(...lines(today()));
    }
    if (!room || !l.left.length) { // done for today: what else is worth playing, then tomorrow's ten
      const more = [['At 160, for gold', l.gold.slice(0, 4)], ['Additional exercises', l.extra.slice(0, 4)], ['Tunes', l.tunes.slice(0, 2)]].filter((m) => m[1].length);
      if (more.length) list.append(el('h3', 'day-head', 'Keep going'), el('p', 'pick-note', 'Today’s work is done, and none of this needs a new day. Tap one to open it.'));
      more.forEach(([title, items]) => {
        list.append(el('h3', 'pick-group', title));
        items.forEach((it) => {
          const b = el('button', 'pick today-item', it.label + ' on ' + it.name);
          b.onclick = () => { $('today').hidden = true; goTo(it, true); };
          list.append(b);
        });
      });
      const plan = l.next.slice(0, DAILY), cards = [];
      plan.forEach((it) => { const c = cards.find((x) => x.name === it.name); if (c) c.labels.push(it.label); else cards.push({ name: it.name, labels: [it.label] }); });
      list.append(el('h3', 'day-head', 'Tomorrow'));
      if (!plan.length) list.append(el('p', 'day-line', 'Nothing is waiting: everything open is complete.'));
      cards.forEach((c) => { list.append(el('h3', 'pick-group', c.name)); c.labels.forEach((t) => list.append(el('p', 'day-line', t))); });
    }
    history.pushState({ today: 1 }, '');
    $('today').hidden = false;
    list.scrollTop = head.offsetTop - list.offsetTop; // today, with the earlier days above it
  }
  const isOpen = (root, t) => OPEN_ALL || touched(root + '-' + TYPES[t].id) || gate(root, t)[0];
  const LOGO = '<img class="logo" src="icon-192.png" alt="Walker">';
  // Done for today: the history button's calendar, with a tick beside it.
  const DAYDONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 2.5v4M16 2.5v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10.5" width="13" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  let toastT = 0;
  function toast(text) {
    $('toast').textContent = text; $('toast').hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 6000);
  }
  function renderKnow() { // where this chord stands, for its info screen
    if (!cur) return;
    if (cur.quiz) return '';
    return 'Complete when each of these has two days at 120 or faster (silver): ' + gatesOf(cur.key).map((g) => g.label + ' ' + daysAt(g.ids, cur.key) + '/2').join(', ') + '.' + (cur.prog ? '' : ' The quiz counts typed on the keyboard, in real time at any tempo.') + ' Gold takes two days at 160 in each exercise.';
  }
  let latency = load('walker-latency', null);   // seconds from a scheduled beat to that beat's note arriving at the input

  /* ---------------- chords ---------------- */

  const LETTERS = 'CDEFGAB', NATURAL = [0, 2, 4, 5, 7, 9, 11];
  // Chord tones spelled in thirds from the root's letter; a double flat falls back to the plain name.
  function spell(root, type, sharp) { // sharp: the root is spelled as a sharp (F♯, not G♭), and the chord follows
    const li = LETTERS.indexOf((sharp ? SHARPS : ROOTS)[root][0]);
    return type.iv.map((iv, k) => {
      const l = (li + 2 * k) % 7, pc = (root + iv) % 12, d = ((pc - NATURAL[l] + 18) % 12) - 6;
      return Math.abs(d) > 1 ? ROOTS[pc] : LETTERS[l] + (d < 0 ? '♭' : d > 0 ? '♯' : '');
    });
  }
  // Every one of the twelve notes as this chord names it. The notes of its scale (the bebop scale: the chord's scale
  // and its passing note) take the letter of their degree, so the 7 of G7 is F♯ and not G♭. The notes outside it
  // are sharps when the chord's own tones are spelled with sharps, flats otherwise.
  function scaleOf(root, type, names) {
    const li = LETTERS.indexOf(names[0][0]), sc = BEBOP[type.id]; // (the root's letter, as the chord spells it)
    const out = (names.some((n) => n.includes('♯')) && !names.some((n) => n.includes('♭')) ? SHARPS : ROOTS).slice(), inside = out.map(() => false);
    sc[0].forEach((off, n) => {
      const l = (li + +sc[1][n].replace(/♭/g, '') - 1) % 7, pc = (root + off) % 12, d = ((pc - NATURAL[l] + 18) % 12) - 6;
      out[pc] = Math.abs(d) > 1 ? ROOTS[pc] : LETTERS[l] + (d < 0 ? '♭' : d > 0 ? '♯' : '');
      inside[pc] = true;
    });
    type.iv.forEach((iv, k) => { out[(root + iv) % 12] = names[k]; inside[(root + iv) % 12] = true; });
    return { name: out, inside };
  }
  const passed = (key, stage) => !!progress[key] && progress[key][stage] >= passOf(exercise());

  /* ---------------- start screen ---------------- */

  function renderHome() {
    const g = $('grid');
    $('home-ex-name').textContent = exercise().label;
    $('pass-hint').textContent = 'A pass is ' + passOf(exercise()) + ' of ' + maxOf(exercise()) + (marks(exercise()) ? ' marks.' : ' bars.');
    const nx = nextUp(), nb = $('next');
    let chords = 0;
    ROOTS.forEach((_, r) => TYPES.forEach((_t, t) => { if (knows(r, t)) chords++; }));
    const did = todayCount(), capped = did >= DAILY, ci = checkinDue(), done = !ci && !!nx && (capped || nx.wait);
    $('next-row').hidden = !nx && !ci; nb.classList.toggle('done', done);
    if (ci) { // today's check-in comes first
      const m = /^pt-(\w+)-(\d+)$/.exec(ci.key), t = TUNES.find((x) => x.id === m[1]);
      $('next-what').textContent = 'Check-in: Walking on ' + ci.name;
      $('next-count').textContent = 'Four rounds at ' + ci.stage + ', once a day, to see how you are doing.';
      nb.onclick = () => { prefs.tempo = ci.stage; prefs.mode = 'rt'; save('walker-prefs', prefs); history.pushState({ chord: 1 }, ''); openTune(t, +m[2]); };
    } else if (done) {
      $('next-what').textContent = 'Done for today';
      $('next-count').textContent = (capped ? did + ' passes today' : 'Everything open needs its second day') + ' · ' + minsToday() + '. Go play some music.';
      nb.onclick = () => toast(capped ? 'That is today’s ' + DAILY + '. Stop here: put a record on and play along. The rest will be here tomorrow.' : 'Each exercise counts once a day on a chord, and a chord needs two days. Come back tomorrow.');
    } else if (nx) {
      $('next-what').textContent = 'Next: ' + nx.label + ' on ' + nx.name;
      nb.onclick = () => goTo(nx);
      $('next-count').textContent = did + ' passed today · ' + minsToday() + ' · ' + chords + ' of 60 known · ' + KEYS.filter((k) => rowDone(k, false)).length + ' of 12 keys';
    }
    g.textContent = '';
    const ex = exercise(), req = isReq(prefs.exercise);
    // A card, in three rows: the name, the medals, and the marks. The medals are the four Required exercises'
    // (Chord tones, Approach up, Approach down, Called tones), with the chosen one ringed; with an Additional
    // exercise chosen there is one medal, its own. The ? is the chord's quiz (dim, then lit, then gold), and the
    // calendar and tick say day 1 was today. The border is the card's own medal: silver is complete, gold is all at 160.
    const card = (key, name, full, open, clause, go, isProg) => {
      const lock = (msg) => {
        const b = el('button', 'cell locked' + (isProg ? ' pcard' : ''));
        b.append(el('span', 'cname', name));
        b.insertAdjacentHTML('beforeend', LOCK);
        b.setAttribute('aria-label', full + ', locked');
        b.onclick = () => toast(msg);
        g.append(b);
      };
      if (!open) return lock(full + ' is locked. It opens when you ' + clause + '.');
      // (A tune's card is never locked for the exercise chosen: its page changes to one that is played on a tune.)
      if (isProg && !isTune(key) && !PROG_OK.includes(prefs.exercise)) return lock(ex.label + ' is not played on a progression.');
      if (!openEx(prefs.exercise) && !extraOpen(key) && !isTune(key)) return lock(ex.label + ' opens on ' + full + ' once it is complete: each Required exercise' + (isProg ? '' : ' and the chord’s quiz') + ' passed at 120 on two different days.');
      const tune = isTune(key); // a tune's card has no medals
      const waits = !tune && req && didToday(prefs.exercise, key, +fromOf(prefs.exercise)) && daysAt([prefs.exercise], key) < NEED; // day 1 was today
      const b = el('button', 'cell ' + ((tune ? sessions.some((x) => x.key === key) : progress[pkey(key)]) ? 'tried' : 'new') + ' lv' + (tune ? 0 : cardLevel(key)) + (waits ? ' waits' : '') + (isProg ? ' pcard' : ''));
      const pips = el('span', 'pips');
      (tune ? [] : req ? PGATES.map((x) => x.ids[0]) : [prefs.exercise]).forEach((id) => {
        const l = levelOf([id], key);
        pips.append(el('i', 'pip m' + l.lv + (l.half ? ' half n' + (l.lv + 1) : '') + (req && id === prefs.exercise ? ' sel' : '')));
      });
      const mk = el('span', 'marks');
      if (!isProg) mk.append(el('span', 'qz d' + daysAt(['quiz'], key), '?'));
      if (waits) { const tk = el('span', 'mk-tick'); tk.innerHTML = DAYDONE + '<b>✓</b>'; mk.append(tk); }
      b.append(el('span', 'cname', name), pips, mk);
      b.setAttribute('aria-label', full + (waits ? ', day 1 of 2 done today' : ''));
      b.onclick = go;
      g.append(b);
    };
    KEYS.forEach((K) => [false, true].forEach((minor) => {
      const k = minor ? REL(K) : K, chords = trio(k, minor);
      // A row unfolds when its first chord (the I, or the iiø) or one of its progressions is open. A minor seventh
      // chord that is open because of another row does not unfold this one.
      const anyOpen = (minor ? isOpen((k + 2) % 12, 3) : isOpen(k, 0)) || KINDS.some((kind) => isOpenP(kind, k, minor));
      // The row's name. Gold once the row is finished. A row with nothing open is only its name: tap it to see what opens it.
      const lab = el(anyOpen ? 'div' : 'button', 'rowlabel' + (rowDone(k, minor) ? ' done' : '') + (anyOpen ? '' : ' locked'), keyLabel(k, minor) + (rowDone(k, minor) ? ' ✓' : ''));
      if (!anyOpen) {
        lab.insertAdjacentHTML('beforeend', LOCK);
        lab.setAttribute('aria-label', keyLabel(k, minor) + ', locked');
        lab.onclick = () => toast(keyLabel(k, minor) + ' opens when you ' + (minor ? gate((k + 2) % 12, 3)[1] : gate(k, 0)[1]) + '.');
      }
      g.append(lab);
      if (!anyOpen) return;
      chords.forEach(([r, t]) => card(r + '-' + TYPES[t].id, cname(r, t), cname(r, t), isOpen(r, t), gate(r, t)[1], () => { history.pushState({ chord: 1 }, ''); openChord(r, TYPES[t]); }, false));
      KINDS.forEach((kind) => card(pkeyOf(kind, k, minor), pname(kind, minor), keyLabel(k, minor) + ' ' + pname(kind, minor), isOpenP(kind, k, minor), gateP(kind, k, minor)[1], () => { history.pushState({ chord: 1 }, ''); openProg(k, minor, kind); }, true));
    }));
    // The tunes: a row for each, one card a key, in the order of the keys. Only a name until one of them is open.
    const tuneRow = (t) => {
      const any = tkeys(t).some((k) => isOpenT(t, k));
      const lab = el(any ? 'div' : 'button', 'rowlabel' + (any ? '' : ' locked'), t.name);
      if (!any) {
        lab.insertAdjacentHTML('beforeend', LOCK);
        lab.setAttribute('aria-label', t.name + ', locked');
        lab.onclick = () => toast(tname(t, tkeys(t)[0]) + ' opens when you ' + gateT(t, tkeys(t)[0])[1] + '.');
      }
      g.append(lab);
      if (any) tkeys(t).forEach((k) => card(tkeyOf(t, k), tshort(t, k), tname(t, k), isOpenT(t, k), gateT(t, k)[1], () => { history.pushState({ chord: 1 }, ''); openTune(t, k); }, true));
    };
    PATH_TUNES().forEach(tuneRow);
    // The diminished chords, in the order of the minor keys they lead to. Only a name until one of them is open.
    const dims = MINORS.map((k) => (k + 11) % 12), dimOpen = dims.some((r) => isOpen(r, 4));
    const dlab = el(dimOpen ? 'div' : 'button', 'rowlabel' + (dimOpen ? '' : ' locked'), 'Diminished');
    if (!dimOpen) {
      dlab.insertAdjacentHTML('beforeend', LOCK);
      dlab.setAttribute('aria-label', 'Diminished, locked');
      dlab.onclick = () => toast('A diminished chord opens when the minor iiø–V–i it leads to is complete. The first is ' + cname(dims[0], 4) + ', after ' + keyLabel(MINORS[0], true) + '.');
    }
    g.append(dlab);
    if (dimOpen) dims.forEach((r) => card(r + '-dim7', cname(r, 4), cname(r, 4), isOpen(r, 4), gate(r, 4)[1], () => { history.pushState({ chord: 1 }, ''); openChord(r, TYPES[4]); }, false));
    TUNES.filter((t) => t.free).forEach(tuneRow); // last of all: tunes that are there for fun
  }

  /* ---------------- chord screen ---------------- */

  let cur = null;  // the chord on screen
  let run = null;  // the exercise in progress

  const chordOf = (root, type, sharp) => ({ root, type, key: root + '-' + type.id, name: (sharp ? SHARPS[root] : rootName(root, type)) + type.label, pcs: type.iv.map((iv) => (root + iv) % 12), names: spell(root, type, sharp), scale: scaleOf(root, type, spell(root, type, sharp)).name, inside: scaleOf(root, type, spell(root, type, sharp)).inside, degs: type.deg });
  // openChord(root, type) is a chord's page. openChord() is the quiz over every open chord; openChord(null, null, chord)
  // is the quiz on that one chord, opened from its page (back returns there).
  function openChord(root, type, only) {
    BARS = 16;
    if (type && !openEx(prefs.exercise) && !extraOpen(root + '-' + type.id)) { // back to the work that opens it
      toast(exercise().label + ' is locked on ' + ROOTS[root] + type.label + ' until the chord is complete.');
      prefs.exercise = 'tones'; save('walker-prefs', prefs);
    }
    cur = type ? chordOf(root, type) : only ? { quiz: true, only, key: only.key, name: only.name } : { quiz: true, key: 'quiz' + (prefs.ask === 'all' ? '' : prefs.ask), name: 'Quiz' }; // one interval keeps its own pass mark
    $('title').textContent = cur.name; $('title').classList.remove('prog');
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false; $('show-notes').hidden = !!cur.quiz; $('info-btn').hidden = false; $('backup-btn').hidden = true;
    buildBars();
    say('');
    $('score').hidden = true;
    renderPrefs();
  }

  // A progression's page: the chord of each bar in a line of four.
  const progChords = (k, minor, kind) => PBARS[kind].map((i) => { const [r, t] = trio(k, minor)[i]; return chordOf(r, TYPES[t]); });
  // The chord beat i is on: the bar's chord, or from beat 3 the bar's second chord when it has one.
  const halfAt = (b) => (cur.half ? cur.half[b % cur.half.length] : null), chordOn = (i) => ((i & 3) >= 2 && halfAt(i >> 2)) || chordAt(i >> 2);
  const chordAt = (b) => (cur.prog ? cur.prog[b % cur.prog.length] : cur); // the chord bar b is on (a progression is four bars, round and round; a tune is its chorus)
  // The lightbulb's page: one fingerboard tuned in fifths, F C G D with a switch for the high A string, drawn to fill
  // the height of the screen. The lowest string on the left, the open strings at the top and a row for each half step up to the octave. Every
  // note is named. A chord's notes carry a shape for the degree (see fbShape). On a
  // progression each chord has its colour (ii green, V yellow, I red), and a note two chords share carries both shapes.
  const FB_POS = [null, ['½', 0], ['1st', 1], ['up. 1st', 0], ['2nd', 1], ['3rd', 1], ['up. 3rd', 0], ['4th', 1], ['up. 4th', 0], ['5th', 1], ['up. 5th', 0], ['6th', 1], ['7th', 1]]; // by half steps above the open string: [name, is it a numbered position]
  const FB_COL = ['#4cc274', '#f0c93a', '#ef5350'], FB_ONE = '#6ea0ff';
  // A square with one corner rounded, and the corner says the degree: top left 1, bottom left 3, top right 5, bottom
  // right 7. inset: a second chord's shape on the same note is drawn smaller, inside the first, so both colours show.
  function fbShape(k, x, y, col, inset, sc) {
    const h = (10.5 - (inset || 0) * 3.2) * (sc || 1), q = h * 1.15, n = (v) => Math.round(v * 100) / 100, P = (dx, dy) => n(x + dx) + ' ' + n(y + dy);
    const arc = (dx, dy) => 'A ' + n(q) + ' ' + n(q) + ' 0 0 1 ' + P(dx, dy), rc = [0, 3, 1, 2][k]; // the rounded corner, clockwise from the top left
    const d = (rc === 0 ? 'M ' + P(-h, -h + q) + ' ' + arc(-h + q, -h) : 'M ' + P(-h, -h))
      + (rc === 1 ? ' L ' + P(h - q, -h) + ' ' + arc(h, -h + q) : ' L ' + P(h, -h))
      + (rc === 2 ? ' L ' + P(h, h - q) + ' ' + arc(h - q, h) : ' L ' + P(h, h))
      + (rc === 3 ? ' L ' + P(-h + q, h) + ' ' + arc(-h, h - q) : ' L ' + P(-h, h)) + ' Z';
    return '<path d="' + d + '" fill="' + col + '" fill-opacity="0.2" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>';
  }
  // Under them, each chord's notes in words, and the switch for the note names above the bar being played.
  // A tune has too many chords for three colours: its page is the list and the switch.
  function fingerboards() {
    const box = $('fb-body');
    box.textContent = '';
    $('fb-title').textContent = cur.name;
    let chords;
    if (cur.tune) {
      const every = cur.prog.flatMap((ch, b) => (cur.half[b] ? [ch, cur.half[b]] : [ch]));
      every.filter((ch, i) => every.findIndex((o) => o.key === ch.key) === i).forEach((ch) => { const p = el('p', 'fb-line'); p.append(el('b', '', ch.name), ' ' + ch.names.join(' ')); box.append(p); });
      return box.append(namesSwitch());
    }
    if (cur.prog) { const tr = trio(cur.tonic, cur.minor); chords = [...new Set(PBARS[cur.kind])].sort().map((i) => ({ ch: chordOf(tr[i][0], TYPES[tr[i][1]]), col: FB_COL[i] })); }
    else chords = [{ ch: cur, col: FB_ONE }];
    // On a progression each chord has a mute and a solo button, as on a mixer: with any chord soloed only the soloed
    // ones are drawn, otherwise every chord that is not muted.
    const shown = (c) => (chords.some((o) => o.solo) ? !!c.solo : !c.mute);
    const both = el('div', 'fb-one'), key = el('p', 'fb-key'), degs = cur.prog ? ['1', '3', '5', '7'] : cur.degs;
    // The board is drawn to the room it is given: twelve rows down, the strings spread across, the positions named
    // down the left (the row the first finger is on; the numbered ones are a major scale up the string, and a row
    // between two of them is the upper form of the one below), and a line for the heel of the neck above 4th.
    const drawBoards = () => {
      const open = prefs.fbA === 'off' ? [5, 0, 7, 2] : [5, 0, 7, 2, 9];
      const W = Math.max(240, both.clientWidth), H = Math.max(340, both.clientHeight), POS = 46, PAD = 24;
      const GAP = Math.min(76, (W - POS - 2 * PAD) / (open.length - 1)), X0 = POS + PAD + (W - POS - 2 * PAD - (open.length - 1) * GAP) / 2;
      const Y0 = 20, ROW = (H - Y0 - 20) / 12, top = Y0 + ROW / 2, sc = Math.max(1, Math.min(1.5, ROW / 27, GAP / 30));
      const L = X0 - PAD + 4, R = X0 + (open.length - 1) * GAP + PAD - 4, f = (v) => Math.round(v * 10) / 10;
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Fingerboard, ' + open.map((o) => ROOTS[o]).join(' ') + '">';
      s += '<rect x="' + f(L) + '" y="' + f(top) + '" width="' + f(R - L) + '" height="' + f(H - top - 4) + '" rx="4" fill="#0b0f14"/>';
      s += '<line x1="' + f(L) + '" x2="' + f(R) + '" y1="' + f(top) + '" y2="' + f(top) + '" stroke="#8b98a8" stroke-width="3"/>'; // the nut
      for (let r = 1; r <= 12; r++) {
        const y = f(Y0 + r * ROW), num = FB_POS[r][1];
        s += '<line x1="' + f(L) + '" x2="' + f(R) + '" y1="' + y + '" y2="' + y + '" stroke="' + (num ? '#3b4b62' : '#263243') + '" stroke-width="1"' + (num ? '' : ' stroke-dasharray="3 3"') + '/>'; // where the first finger sits in each position
        s += '<text x="' + f(L - 8) + '" y="' + f(Y0 + r * ROW + 4) + '" text-anchor="end" font-size="' + (num ? 12 : 10.5) + '" fill="' + (num ? '#aab6c5' : '#6f7d8f') + '">' + FB_POS[r][0] + '</text>';
      }
      const heel = f(Y0 + 6.5 * ROW);
      s += '<line x1="' + f(L - 10) + '" x2="' + f(R) + '" y1="' + heel + '" y2="' + heel + '" stroke="#b08a5a" stroke-width="2"/><text x="' + f(L - 13) + '" y="' + f(Y0 + 6.5 * ROW + 3) + '" text-anchor="end" font-size="9" fill="#b08a5a">heel</text>';
      open.forEach((_, i) => { s += '<line x1="' + f(X0 + i * GAP) + '" x2="' + f(X0 + i * GAP) + '" y1="' + f(top) + '" y2="' + f(H - 4) + '" stroke="#3a485c" stroke-width="' + (2.8 - i * 0.35) + '"/>'; });
      open.forEach((o, i) => {
        for (let r = 0; r <= 12; r++) {
          const pc = (o + r) % 12, x = f(X0 + i * GAP), y = f(Y0 + r * ROW), bg = r ? '#0b0f14' : '#1a222c'; // (behind a note's name: the board, or for an open string the card)
          const hits = chords.filter(shown).map((ch) => ({ k: ch.ch.pcs.indexOf(pc), c: ch })).filter((hh) => hh.k >= 0);
          if (!hits.length) { s += '<circle cx="' + x + '" cy="' + y + '" r="' + f(8 * sc) + '" fill="' + bg + '"/><text x="' + x + '" y="' + f(y + 3.6 * sc) + '" text-anchor="middle" font-size="' + f(9.5 * sc) + '" fill="#6f7d8f">' + ROOTS[pc] + '</text>'; continue; }
          s += '<circle cx="' + x + '" cy="' + y + '" r="' + f(9 * sc) + '" fill="' + bg + '"/>';
          hits.forEach((hh, n) => { s += fbShape(hh.k, x, y, hh.c.col, n, sc); });
          s += '<text x="' + x + '" y="' + f(y + 4 * sc) + '" text-anchor="middle" font-size="' + f(11 * sc) + '" font-weight="700" fill="#fff">' + hits[0].c.ch.names[hits[0].k] + '</text>';
        }
      });
      both.innerHTML = s + '</svg>';
    };
    fbRedraw = drawBoards;
    key.innerHTML = degs.map((d, k) => '<span><svg viewBox="-15 -15 30 30">' + fbShape(k, 0, 0, '#c8d2de') + '</svg>' + d + '</span>').join('') + (cur.prog ? chords.map((c) => '<b style="color:' + c.col + '">' + c.ch.name + '</b>').join('') : '');
    const lines = [];
    const redraw = () => { lines.forEach((f) => f()); drawBoards(); };
    chords.forEach((c) => {
      const p = el('p', 'fb-line'), b = el('b', '', c.ch.name);
      p.append(b, el('span', 'fb-notes', c.ch.names.join(' ')));
      if (cur.prog) {
        b.style.color = c.col;
        const m = el('button', 'fb-ms', 'M'), s = el('button', 'fb-ms', 'S');
        m.onclick = () => { c.mute = !c.mute; redraw(); };
        s.onclick = () => { c.solo = !c.solo; redraw(); };
        lines.push(() => {
          m.classList.toggle('mute', !!c.mute); s.classList.toggle('solo', !!c.solo); p.classList.toggle('off', !shown(c));
          m.setAttribute('aria-label', 'Mute ' + c.ch.name); m.setAttribute('aria-pressed', !!c.mute);
          s.setAttribute('aria-label', 'Solo ' + c.ch.name); s.setAttribute('aria-pressed', !!c.solo);
        });
        p.append(m, s);
      }
      box.append(p);
    });
    lines.forEach((f) => f());
    const aStr = el('button', 'fb-names');
    const drawA = () => { const on = prefs.fbA !== 'off'; aStr.textContent = 'A string: ' + (on ? 'on' : 'off'); aStr.classList.toggle('on', on); aStr.setAttribute('aria-pressed', on); };
    aStr.onclick = () => { prefs.fbA = prefs.fbA === 'off' ? 'on' : 'off'; save('walker-prefs', prefs); drawA(); drawBoards(); };
    drawA();
    const row = el('div', 'fb-switches');
    row.append(aStr, namesSwitch());
    box.prepend(both); box.append(key, row);
    drawBoards();
  }
  let fbRedraw = null; // draws the board again, to the room it has now
  window.addEventListener('resize', () => { if (fbRedraw && !$('fb').hidden) fbRedraw(); });
  function namesSwitch() {
    const b = el('button', 'fb-names');
    const draw = () => { b.textContent = 'Names above the bar: ' + (showNotes ? 'on' : 'off'); b.classList.toggle('on', showNotes); b.setAttribute('aria-pressed', showNotes); };
    b.onclick = () => { showNotes = !showNotes; labelBars(); draw(); };
    draw();
    return b;
  }

  function openProg(k, minor, kind) {
    const key = pkeyOf(kind, k, minor), name = keyLabel(k, minor) + ' ' + pname(kind, minor);
    if (!PROG_OK.includes(prefs.exercise) || (!openEx(prefs.exercise) && !extraOpen(key))) { // back to the work that opens it
      toast(PROG_OK.includes(prefs.exercise) ? exercise().label + ' is locked on ' + name + ' until it is complete.' : exercise().label + ' is not played on a progression.');
      prefs.exercise = 'tones'; save('walker-prefs', prefs);
    }
    BARS = 16;
    cur = { prog: progChords(k, minor, kind), tonic: k, minor, kind, key, name };
    $('title').textContent = kroot(k, minor) + (minor ? 'm ' : ' ') + pname(kind, minor).replace(/–/g, '–\u2060'); // (no break inside the numerals) short, to fit a phone: 'C V–I', 'Cm iiø–V–i'
    $('title').classList.add('prog'); // and smaller, on two lines if it must
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false; $('show-notes').hidden = false; $('info-btn').hidden = false; $('backup-btn').hidden = true;
    buildBars();
    say('');
    $('score').hidden = true;
    renderPrefs();
  }

  // A tune's page: one chorus, the chord of each bar above it.
  function openTune(t, k) {
    const key = tkeyOf(t, k), name = tname(t, k);
    if (!TUNE_OK.includes(prefs.exercise)) {
      toast(exercise().label + ' is not played on a tune, so this is Walking.');
      tuneFrom = prefs.from = prefs.exercise; // (put back on the way out: on the home page Walking would show most cards as locked)
      prefs.exercise = 'walk'; save('walker-prefs', prefs);
    }
    const spec = tuneSpec(t, k);
    BARS = spec.length;
    const mk = (x) => (x ? chordOf(x[0], TYPES[x[1]], x[2]) : null);
    cur = { prog: spec.map((w) => mk(w[0])), half: spec.map((w) => mk(w[1])), tune: t, tonic: k, key, name };
    $('title').textContent = t.name + ', ' + tshort(t, k);
    $('title').classList.add('prog');
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false; $('show-notes').hidden = false; $('info-btn').hidden = false; $('backup-btn').hidden = true;
    buildBars();
    say('');
    $('score').hidden = true;
    renderPrefs();
  }

  let tuneFrom = null; // the exercise that was chosen when a tune's page switched to its own
  function closeChord() {
    stop();
    if (tuneFrom) { if (prefs.exercise === 'walk') prefs.exercise = tuneFrom; delete prefs.from; save('walker-prefs', prefs); tuneFrom = null; }
    cur = null; BARS = 16;
    $('title').classList.remove('prog');
    $('title').innerHTML = LOGO; // the home page shows the app's icon in place of its name
    $('home').hidden = false; $('chord').hidden = true; $('back').hidden = true; $('show-notes').hidden = true; $('info-btn').hidden = $('backup-btn').hidden = false;
    renderHome();
  }

  function renderPrefs() {
    document.querySelectorAll('.seg').forEach((seg) => {
      const pref = seg.dataset.pref;
      seg.querySelectorAll('button').forEach((b) => {
        const v = b.dataset.v;
        b.classList.toggle('on', prefs[pref] === v);
        b.disabled = !!run;
        if (!b.dataset.label) b.dataset.label = b.textContent;
        // In an exercise a tempo shows the medal it earns (100 bronze, 120 silver, 160 gold): a ring until it has
        // a day, half filled after one day, filled after two. 80 earns none.
        if (!b.dataset.icon) b.textContent = b.dataset.label; // (an icon button keeps its drawing)
        const lv = pref === 'tempo' && cur && !cur.quiz && !cur.tune ? LEVELS.findIndex(([T]) => T === v) + 1 : 0;
        if (lv) { const d = tempoDays([exercise().id], cur.key, v); b.append(el('i', 'tmedal n' + lv + ' d' + d)); b.setAttribute('aria-label', v + ', ' + LEVELS[lv - 1][1] + ', ' + d + ' of 2 days'); } else b.removeAttribute('aria-label');
      });
    });
    $('exercise-name').textContent = exercise().label; $('exercise').disabled = $('chord-quiz').disabled = !!run; $('ex-row').hidden = !!(cur && cur.quiz); $('chord-quiz').hidden = !!(cur && cur.prog);
    $('ask-row').hidden = !(cur && cur.quiz && !cur.only);
    $('quiz-days').textContent = cur && !cur.quiz && !cur.prog ? ' ' + daysAt(['quiz'], cur.key) + '/2' : '';
    $('rt-opts').hidden = prefs.mode !== 'rt';
    $('go').textContent = run ? 'Stop' : 'Start';
    $('go').classList.toggle('stop', !!run);
    $('restart').hidden = !run; // while a run is on, Start becomes Stop and Restart
    $('report-btn').hidden = !!run || !lastReport || !exercise().walk; // the last Walking report, whichever card it was on
    $('undo').hidden = !run || run.rt;
    const quiz = !!(cur && cur.quiz), keys = quiz && !!prefs.kbd;
    $('kbd-toggle').hidden = !quiz; $('kbd-toggle').classList.toggle('on', keys);
    $('kbd').hidden = !keys;
  }

  // The running score at the bottom: points so far out of 16, and a bar that fills toward the pass mark.
  function score(points) {
    $('score').hidden = false;
    const ex = run.ex, max = maxOf(ex);
    const st = $('score-text'); // the score over the total, with a line between: narrower than '88 / 100'
    st.textContent = ''; st.append(el('b', '', String(points)), el('span', '', String(max)));
    st.setAttribute('aria-label', points + ' out of ' + max);
    $('score-fill').style.width = (points / max) * 100 + '%';
    $('score').classList.toggle('pass', points >= passOf(ex));
    // A one-chord quiz played on the instrument shows which octaves of each note are used up, in place of the bar.
    const octs = !!(ex.quiz && cur.only && !prefs.kbd), grid = marks(ex) || octs;
    // Chord tones has two pictures of the same run, and a switch between them: the marks, or the sixteen bars.
    const asBars = !!ex.moves && prefs.view === 'bars';
    $('scorebar').hidden = grid; $('tone-grid').hidden = !grid || asBars; $('bar-grid').hidden = !grid || !asBars;
    $('grid-view').hidden = !ex.moves; viewButtons(asBars);
    $('grids').classList.toggle('both', !!ex.moves); // the bars take exactly the room the marks take, so the switch moves nothing
    $('tone-grid').classList.toggle('oct', octs);
    if (octs) octTally();
  }
  // Rows are the chord's four notes (by degree, so the answers are not given away), columns the three octaves each
  // one has between F1 and E4, lowest first. A square lights when its note is played in that octave, and stays lit.
  // Each note is asked at least five times, so filling all nine squares gets every point.
  function octTally() {
    const box = $('tone-grid');
    box.classList.remove('join', 'one');
    box.textContent = '';
    box.append(el('span'));
    ['low', 'middle', 'high'].forEach((h) => box.append(el('span', 'tg-head', h)));
    cur.only.pcs.forEach((pc, k) => {
      if (!k) return; // the root is not asked
      const used = octState(BARS, pc).used;
      box.append(el('span', 'tg-name', cur.only.degs[k]));
      for (let m = LOW; m <= HIGH; m++) {
        if (m % 12 !== pc) continue;
        const cell = el('span', 'tg-cell');
        cell.append(el('i', used.has(m) ? 'on' : ''));
        box.append(cell);
      }
    });
  }

  // Grid scoring. How many times each chord tone (row) has been played on each beat (column) in this run.
  function counts(bars) {
    const g = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    (bars || run.bars).forEach((bar) => { bar.notes.forEach((n, j) => { if (n && n.k >= 0 && n.state !== 'no' && n.state !== 'free') g[n.k][j] += half(n); }); });
    return g;
  }
  // Chord tones: the moves. How many times each chord tone (row) has been followed, on the very next beat, by each
  // other chord tone (column), inside a bar. The move over the barline does not count: with it, one shape started on
  // each note in turn would score four more moves for nothing. A wrong or missing note breaks the chain.
  function moveCounts(bars) {
    const g = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), ok = (n) => !!n && n.k >= 0 && n.state !== 'no' && n.state !== 'free';
    (bars || run.bars).forEach((bar) => { for (let j = 1; j < 4; j++) { const p = bar.notes[j - 1], n = bar.notes[j]; if (ok(p) && ok(n) && p.k !== n.k) g[p.k][n.k] += half(p, n); } });
    return g;
  }
  // Approach notes and Climb. Landings so far: rows are the note landed on (1, 3, 5, 7), columns the side it was
  // approached from (0 from below, 1 from above). Over 16 bars each note is landed on four times (the last bar leads
  // back to the 1), so a square holds 2 marks: 16 in all, and only when both sides are used.
  // In Climb a landing counts only if the bar it leaves climbed properly on beats 2 and 3.
  // In Arpeggio, then exit there are 8 landings, two on each note (1 mark a square), and a landing counts only after a right arpeggio.
  const JOINCAP = 2, B3CAP = 4;
  const joinCap = (ex) => (ex.two ? 1 : JOINCAP) * SCALE(), b3Cap = () => B3CAP * SCALE(); // (a 32-bar chorus: twice the marks a square)
  const good = (n) => !!n && n.state !== 'no';
  function joins() {
    const g = [[0, 0], [0, 0], [0, 0], [0, 0]];
    run.bars.forEach((bar, b) => bar.notes.forEach((n, slot) => {
      if (!n || !n.join) return;
      const from = run.bars[slot ? b : b - 1]; // the bar the approach note is in
      if (run.ex.enc && !good(from.notes[2])) return; // an enclosure needs both of its notes
      if (run.ex.climb && !(good(from.notes[1]) && good(from.notes[2]))) return;
      if (run.ex.two && !run.bars[(slot ? b : b - 1) - 1].notes.every(good)) return;
      const used = [n, from.notes[3]]; // the notes this landing rests on: any of them 'near' halves it
      if (run.ex.enc) used.push(from.notes[2]);
      if (run.ex.climb) used.push(from.notes[1], from.notes[2]);
      if (run.ex.two) used.push(...run.bars[(slot ? b : b - 1) - 1].notes);
      g[n.join.row][n.join.col] += half(...used);
    }));
    return g;
  }
  // Targets on 1 and 3. How often each chord tone has been on beat 3, counting only bars with a right start, a right
  // beat 3 and a right approach note. Each tone holds 4 marks.
  function beat3s() {
    const g = [0, 0, 0, 0];
    run.bars.forEach((bar) => { const n = bar.notes; if (good(n[0]) && good(n[2]) && good(n[3])) g[n[2].k] += half(n[0], n[2], n[3]); });
    return g;
  }
  // Called tones. How often each called note has been landed on from its approach note. Each note holds 4 marks.
  function landings() {
    const g = [0, 0, 0, 0];
    run.bars.forEach((bar, b) => bar.notes.forEach((n, slot) => {
      const from = n && n.join && run.bars[slot ? b : b - 1];
      if (from && good(from.notes[3])) g[n.join.row] += half(n, from.notes[3]);
    }));
    return g;
  }
  function tallyJoin() {
    const one = !!(run.ex.beat3 || run.ex.called), box = $('tone-grid');
    const g = one ? (run.ex.called ? landings() : beat3s()).map((v) => [v]) : joins(), cap = one ? b3Cap() : joinCap(run.ex);
    let points = 0;
    box.classList.toggle('one', one);
    box.textContent = '';
    box.append(el('span'));
    (one ? [run.ex.called ? 'landed on' : 'on beat 3'] : (run.ex.enc ? ['above, below', 'below, above'] : ['from below', 'from above'])).forEach((h) => box.append(el('span', 'tg-head', h)));
    g.forEach((row, k) => {
      box.append(el('span', 'tg-name', cur.prog ? '1357'[k] : cur.degs[k]));
      row.forEach((v) => {
        const n = Math.min(v, cap), cell = el('span', 'tg-cell' + (n === cap ? ' full' : ''));
        for (let i = 0; i < cap; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
        points += n;
        box.append(cell);
      });
    });
    run.good = points;
    score(points);
  }

  // The score is the marks in the grid, each square holding CELL of them. Draws the grid too.
  function tally() {
    $('tone-grid').classList.remove('oct');
    $('tone-grid').classList.toggle('join', !!(run.ex.join || run.ex.beats)); // (two columns, like the landings grid)
    if (run.ex.join) return tallyJoin();
    $('tone-grid').classList.remove('one');
    const g = counts(), box = $('tone-grid'), beats = beatsOf(run.ex);
    let points = 0;
    box.textContent = '';
    box.append(el('span'));
    beats.forEach((j) => box.append(el('span', 'tg-head', (run.ex.beats ? 'on beat ' : '') + (j + 1))));
    const CELL = cellOf(run.ex);
    g.slice(0, run.ex.tones).forEach((row, k) => {
      box.append(el('span', 'tg-name', cur.prog ? '1357'[k] : cur.degs[k])); // the degree, not the note: the grid must not give the chord away
      beats.map((j) => row[j]).forEach((v) => {
        const n = Math.min(v, CELL), cell = el('span', 'tg-cell' + (n === CELL ? ' full' : ''));
        for (let i = 0; i < CELL; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
        points += n;
        box.append(cell);
      });
    });
    if (run.ex.moves) { // the second grid: from each chord tone (row) to each other one (column)
      const m = moveCounts(), cap = run.ex.moves * SCALE(), name = (k) => (cur.prog ? '1357'[k] : cur.degs[k]);
      box.append(el('span', 'tg-sub', 'then'));
      for (let k = 0; k < 4; k++) box.append(el('span', 'tg-head', 'to ' + name(k)));
      m.forEach((row, k) => {
        box.append(el('span', 'tg-name', name(k)));
        row.forEach((v, t) => {
          if (t === k) return box.append(el('span', 'tg-cell none'));
          const n = Math.min(v, cap), cell = el('span', 'tg-cell' + (n === cap ? ' full' : ''));
          for (let i = 0; i < cap; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
          points += n;
          box.append(cell);
        });
      });
    }
    if (run.ex.moves) barGrid();
    run.good = points;
    score(points);
  }
  // Chord tones, the other picture: the sixteen bars that fill both grids (four shapes, each started on each of its
  // notes in turn), and a box lit for each one played in this run. It shows what has not been played yet; the score
  // is still the marks. A bar outside the sixteen, or one with a wrong or missing note, lights nothing.
  // The last two rows are the other eight orders, so all 24 are here. A 16-bar run cannot light them all; the first
  // four rows are the ones that fill both grids.
  const SHAPES = [['Up', [0, 1, 2, 3]], ['Down', [3, 2, 1, 0]], ['Skip up', [0, 2, 1, 3]], ['Skip down', [3, 1, 2, 0]], ['Turn up', [0, 1, 3, 2]], ['Turn down', [2, 3, 1, 0]]];
  function viewButtons(asBars) {
    document.querySelectorAll('#grid-view button').forEach((b) => { const on = (b.dataset.v === 'bars') === asBars; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  // A box is lit once its bar has been played, on any chord: the marks count the chord tones (1 3 5 7), not the
  // chord, so the same shape on a second chord adds nothing. (Boxes used to have a dot for each chord, which read as
  // if every shape had to be played on every chord; a 16-bar run has no room for that.)
  function barGrid() {
    const box = $('bar-grid'), played = new Set();
    run.bars.forEach((bar) => {
      if (bar.notes.every((n) => n && n.k >= 0 && n.state !== 'no' && n.state !== 'free')) played.add(bar.notes.map((n) => n.k).join(''));
    });
    box.textContent = '';
    SHAPES.forEach(([name, sh]) => {
      box.append(el('span', 'bg-name', name));
      for (let r = 0; r < 4; r++) {
        const ks = sh.map((_, j) => sh[(j + r) % 4]);
        box.append(el('span', 'bg-bar' + (played.has(ks.join('')) ? ' on' : ''), ks.map((k) => '1357'[k]).join(' ')));
      }
    });
  }

  function say(text, cls) { const s = $('status'); s.textContent = text; s.className = cls || ''; }
  // What was wrong with a bar is not said while playing: the bar turns red or orange, and once the run is over a tap
  // on it shows the reason.
  let whys = [];
  function note(b, text, cls) {
    whys[b] = text ? { text, cls } : null;
    barEls[b].classList.toggle('why', !!text);
  }

  let slots = [], barEls = [], labels = [], showNotes = false;
  // Called tones: the chord tone each bar starts on. Bar 1 is the root; the other fifteen are each tone four times
  // (the root three times, since the last bar leads back to it), shuffled so that no note is called twice running.
  // seen = the last bar whose called note is showing: a bar's note is revealed when the bar before it begins.
  let calls = [], seen = 0;
  function newCalls() {
    do {
      calls = [];
      for (let k = 0; k < 4; k++) for (let n = k ? 0 : 1; n < BARS / 4; n++) calls.push(k); // (16 bars: the root three times, the others four)
      for (let i = calls.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [calls[i], calls[j]] = [calls[j], calls[i]]; }
      calls.unshift(0);
    } while (calls.some((c, i) => c === calls[i + 1]) || calls[BARS - 1] === 0);
  }
  // The quiz questions: for each box a chord that is open and one of its four notes, never the same question twice running.
  let qs = [];
  function newQuiz() {
    if (cur.only) { // one chord: each of its four notes four times, never the same one twice running
      let ks;
      do {
        ks = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 1 + Math.floor(Math.random() * 3)]; // the 3, 5 and 7 five times each and one more: the root is never asked
        for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
      } while (ks.some((k, i) => k === ks[i + 1]));
      qs = ks.map((k) => ({ chord: cur.only, k }));
      return;
    }
    const open = [];
    ROOTS.forEach((_, r) => TYPES.forEach((type, t) => { if (isOpen(r, t)) open.push(chordOf(r, type)); }));
    qs = [];
    if (prefs.ask !== 'all') { // one interval: the same note of every open chord, each chord as often as the others, never the same answer twice running when there is another
      const k = +prefs.ask;
      let bag = [];
      while (qs.length < BARS) {
        if (!bag.length) { bag = open.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
        const p = qs[qs.length - 1], at = Math.max(0, bag.findIndex((c) => !p || c.pcs[k] !== p.chord.pcs[k]));
        qs.push({ chord: bag.splice(at, 1)[0], k });
      }
      return;
    }
    while (qs.length < BARS) {
      const chord = open[Math.floor(Math.random() * open.length)], k = 1 + Math.floor(Math.random() * 3), p = qs[qs.length - 1]; // never the root
      if (!p || p.chord.key !== chord.key || p.k !== k) qs.push({ chord, k });
    }
  }
  function buildBars() {
    const box = $('bars');
    box.textContent = ''; slots = []; barEls = []; labels = []; whys = [];
    newCalls(); seen = !cur.quiz && exercise().called ? 1 : 0; // Called tones starts with two notes showing: the first, and the one its approach note leads to
    box.classList.toggle('quiz', !!cur.quiz);
    if (cur.quiz) newQuiz();
    for (let b = 0; b < BARS; b++) {
      const bar = el('div', 'bar');
      for (let i = 0; i < 4; i++) { const s = el('div', 'slot'); slots.push(s); bar.append(s); }
      const wrap = el('div', 'barwrap' + (cur.tune && b >= 8 && !((b >> 2) & 1) ? ' sect' : '')), label = el('div', 'barname'); // a tune: a gap before each eight bars
      wrap.append(label, bar);
      bar.onclick = () => { if (!run && whys[b]) { say(whys[b].text, whys[b].cls); barEls.forEach((x) => x.classList.toggle('asked', x === bar)); } };
      barEls.push(bar); labels.push(label); box.append(wrap);
    }
    slots.forEach((_, i) => show(i));
    labelBars();
  }
  function flash(bar) {
    bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash');
    setTimeout(() => bar.classList.remove('flash'), 2000);
  }
  let nowSlot = -1;
  function markNow(i) {
    const ex = run ? run.ex : exercise();
    if (ex.quiz && i >= 0) i -= i & 3; // the quiz has one note a box
    if (i === nowSlot) return;
    if (slots[nowSlot]) slots[nowSlot].classList.remove('now');
    if (slots[i]) slots[i].classList.add('now');
    nowSlot = i;
    // On a short screen the bars scroll inside their own box: keep the bar being played, and the one after it, in view.
    const box = $('bars');
    if (i >= 0 && box.scrollHeight > box.clientHeight) [Math.min((i >> 2) + 1, BARS - 1), i >> 2].forEach((b) => barEls[b] && barEls[b].parentElement.scrollIntoView({ block: 'nearest' }));
    if (i >= 0 && (ex.called || ex.quiz)) {
      while (seen < Math.min((i >> 2) + 1, BARS - 1)) { seen++; if (!run || !run.bars[seen].notes[0]) show(seen * 4); }
    }
    labelBars();
  }
  // Above each bar: its chord. With Show notes on, the bar being played shows the chord's notes there.
  function labelBars() {
    if (!cur) return;
    if (cur.quiz) { labels.forEach((l, b) => { l.textContent = b > seen ? '' : qs[b].chord.name + (slots[b * 4].querySelector('.ghost') ? '' : ' · ' + qs[b].chord.degs[qs[b].k]); l.classList.remove('notes'); }); return; }
    const active = nowSlot >= 0 ? nowSlot >> 2 : 0;
    labels.forEach((l, b) => {
      const notes = showNotes && b === active, two = halfAt(b), text = (ch) => (notes ? ch.names.slice(0, exercise().tones).join(' ') : ch.name);
      l.textContent = '';
      if (two) l.append(el('span', '', text(chordAt(b))), el('span', '', text(two))); else l.textContent = text(chordAt(b)); // two chords: the second sits over beat 3
      l.classList.toggle('two', !!two);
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
    // Approach notes and its relatives: an empty slot says what goes there (the degree, or the half step on beat 4).
    const ex = run ? run.ex : exercise();
    if (ex.quiz) { if (!cls && !name && !(i & 3)) s.append((i >> 2) > seen ? el('span', 'ghost blank') : el('span', 'ghost', qs[i >> 2].chord.degs[qs[i >> 2].k])); return; }
    if (!cls && !name && cur && ex.line && lineAt(i).label) s.append(el('span', 'ghost', lineAt(i).label)); // every note of the line is written in
    if (!cls && !name && ex.walk && (i & 3) !== 1) s.append(el('span', 'ghost', (i & 3) === 3 ? '½' : 'ct')); // Walking: chord tone, anything, chord tone, half step
    if (!cls && !name && ex.beats && ex.beats.includes(i & 3)) s.append(el('span', 'ghost', 'ct')); // Chord tones, 1 & 3: any chord tone here
    if (!cls && !name && cur && ex.join) {
      const slot = i & 3, st = startOf(i >> 2);
      const arp = ex.two && !((i >> 2) & 1), exit = ex.two && !arp; // Arpeggio, then exit: which of the two bars this is
      if (ex.called && slot === 0 && (i >> 2) > seen) s.append(el('span', 'ghost blank')); // not called yet: an empty square, which no number can be taken for
      else if (arp || (!exit && (slot === 0 || (ex.climb && slot < 3)))) s.append(el('span', 'ghost', chordAt(i >> 2).degs[(st + slot) % 4]));
      if (ex.beat3 && slot === 2) s.append(el('span', 'ghost', 'ct')); // any chord tone but the one on beat 1
      if (ex.enc && slot >= 2) s.append(el('span', 'ghost', '↕')); // one of the two notes around the next bar's start
      else if (slot === 3 && !arp) s.append(el('span', 'ghost', '½'));
    }
  }

  // Approach notes and its relatives: which chord tone (0 root, 1 third, 2 fifth, 3 seventh) bar b starts on.
  // Bar 17 would start on the root.
  // (In Arpeggio, then exit it is the tone the two-bar unit's arpeggio starts on; unit 9 would start on the root.)
  const startOf = (b) => { const ex = run ? run.ex : exercise(); return ex.called ? (b < BARS ? calls[b] : 0) : ex.units ? ex.units[(b >> 1) % 8] : (ex.starts || [0, 1, 2, 3])[(b + (cur && cur.prog ? b >> 2 : 0)) % 4]; }; // on a progression the starts move round one step each line, so every chord gets every starting note
  // Approach notes, Climb and Targets on 1 and 3: a note heard for slot i.
  //  - Beat 1 has to be the bar's starting tone. After an approach note it also has to be the note right next to it
  //    (a half step away, not the same note name in another octave): that landing is what scores.
  //  - Beats 2 and 3 are free, except: in Climb each has to be the next chord tone up from the note before it, and
  //    in Targets beat 3 has to be a chord tone other than the one the bar started on.
  //  - Beat 4 has to be a half step above or below the note the next bar starts on.
  function placeJoin(i, midi) {
    const b = i >> 2, slot = i & 3, bar = run.bars[b], pc = midi % 12, ch = chordAt(b), k = ch.pcs.indexOf(pc);
    const ex = run.ex, full = (j) => !ex.beat3 && !ex.called && joins()[j.row][j.col] >= joinCap(ex);
    const arp = ex.two && !(b & 1), exit = ex.two && !arp; // Arpeggio, then exit: 1 3 5 7 up, then a free bar ending on an approach note
    let state = 'free', join = null, aim = null, order = 0; // aim: the pitch an enclosure leads to; order: 0 above then below, 1 below then above
    if (exit && slot < 3) state = 'free';
    else if (slot === 0) {
      const prev = b > 0 ? run.bars[b - 1].notes[3] : null;
      if (k !== startOf(b)) state = 'no';
      else if (b === 0) state = 'ok';
      else if (!prev || prev.state === 'no') state = 'over'; // real time: nothing to land from, so nothing to score
      else if (ex.enc ? midi !== prev.aim : Math.abs(midi - prev.midi) !== 1) state = 'no';
      else { join = { row: k, col: ex.called ? 0 : ex.enc ? prev.order : midi > prev.midi ? 0 : 1 }; state = full(join) ? 'over' : 'ok'; }
      if (ex.called && bar.missed && state === 'ok') { state = 'over'; join = null; } // stepped: found, but not on the first try
    } else if ((slot < 3 && ex.climb) || arp) {
      const prev = bar.notes[slot - 1]; // (in real time it can be missing or wrong: then only the note's name is checked)
      state = k === (startOf(b) + slot) % 4 && (!prev || prev.k !== (k + 3) % 4 || (midi > prev.midi && midi - prev.midi < 12)) ? 'ok' : 'no';
    } else if (slot === 2 && ex.beat3) {
      const used = run.bars.filter((o, j) => j !== b && good(o.notes[2]) && o.notes[2].k === k).length;
      state = k < 0 || k === startOf(b) ? 'no' : used >= b3Cap() ? 'over' : 'ok';
    } else if (ex.enc && slot >= 2) {
      // Enclosures: beats 3 and 4 sit either side of the note the next bar starts on, one a half or whole step above
      // it and one a half step below, in either order, and both around the same pitch.
      const d = (pc - chordAt(b + 1).pcs[startOf(b + 1)] + 12) % 12, up = d === 1 || d === 2, down = d === 11;
      const first = slot === 3 ? bar.notes[2] : null; // (in real time it can be missing or wrong: then this note stands alone)
      aim = down ? midi + 1 : midi - d;
      if ((!up && !down) || aim < LOW || aim > HIGH) state = 'no';
      else if (first && first.state !== 'no' && (first.aim !== aim || (first.midi > aim) === up)) state = 'no'; // same side twice, or around another octave
      else {
        state = 'ok'; order = up ? 1 : 0;
        if (slot === 3 && b === BARS - 1) { join = { row: 0, col: order }; state = full(join) ? 'over' : 'ok'; } // the last bar leads back to the root
      }
    } else if (slot === 3) {
      const d = (pc - chordAt(b + 1).pcs[startOf(b + 1)] + 12) % 12; // 11 = a half step below the target, 1 = a half step above
      const land = d === 11 ? midi + 1 : d === 1 ? midi - 1 : null;
      if (land === null || land < LOW || land > HIGH) state = 'no'; // (the note it leads to has to be one the app takes)
      else if (b === BARS - 1) { join = { row: 0, col: d === 11 ? 0 : 1 }; state = full(join) ? 'over' : 'ok'; } // the last bar leads back to the root
      else state = 'ok';
    }
    // An approach note is spelled by where it is going: a sharp when it leads up (F♯ to G), a flat when it leads down (A♭ to G).
    const lead = (slot === 3 || (ex.enc && slot === 2)) && ROOTS[pc].length > 1 ? (pc - chordAt(b + 1).pcs[startOf(b + 1)] + 12) % 12 : 0;
    const name = lead === 11 ? SHARPS[pc] : lead === 1 ? ROOTS[pc] : ch.scale[pc];
    bar.notes[slot] = { pc, midi, k, state, join, aim, order };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
  }

  // A note heard for slot i (0..63). It is 'ok' (a chord tone not yet played this bar), 'rep' (a chord tone already
  // played this bar, in another octave: allowed, but not ideal) or 'no' (not in the chord, or the very same note again).
  // The quiz: the note has to be the one the box asks for (in any octave). Stepped: found after a wrong try, it
  // is shown but scores nothing.
  // The quiz's second point: is this the note in an octave it has not been played in yet in this run? Each note has
  // three octaves (F1 to E4). Once a note has been played in all three, any octave earns the point for it.
  // Typed notes have no octave: they always earn the point and fill nothing in.
  function octState(upto, pc) {
    const used = new Set();
    const take = (m) => { const fresh = used.size >= 3 || !used.has(m); used.add(m); return fresh; };
    for (let j = 0; j < upto; j++) {
      const n = run.bars[j].notes[0];
      if (n && n.state !== 'no' && !n.keyed && n.pc === pc) take(n.midi);
    }
    return { take, used };
  }
  const freshOctave = (b, pc, midi) => octState(b, pc).take(midi);
  // A wrong answer: what was played, crossed out, with the right note next to it.
  function fix(i, wrong, right) {
    const s = slots[i], row = el('span', 'fixrow');
    s.textContent = ''; s.className = 'slot fix' + (i === nowSlot ? ' now' : '');
    row.append(wrong ? el('s', '', wrong) : el('span', 'miss', '–')); // a dash: nothing was heard for this box
    row.append(el('b', '', right));
    s.append(row);
  }
  function placeQuiz(i, midi) {
    const b = i >> 2, bar = run.bars[b], q = qs[b], pc = midi % 12, k = q.chord.pcs.indexOf(pc);
    const state = k !== q.k ? 'no' : bar.missed ? 'over' : keyed || freshOctave(b, pc, midi) ? 'ok' : 'same', name = q.chord.scale[pc];
    bar.notes[0] = { pc, midi, k, state, keyed };
    if (!keyed) run.bass = true; // an answer played on the bass: the run is practice, and does not count toward knowing the chord
    if (run.rt && state === 'no') return fix(i, name, q.chord.names[q.k]); // real time only: stepped waits for the right note instead
    show(i, state, name, keyed ? undefined : Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // a typed note has no octave
  }
  function judgeQuiz(b) {
    const n = run.bars[b].notes[0], q = qs[b], point = (n && n.state === 'ok' ? 2 : n && n.state === 'same' ? 1 : 0) * half(n);
    if (!n) fix(b * 4, '', q.chord.names[q.k]);
    barEls[b].classList.add(point === 2 ? 'good' : point ? 'part' : 'bad');
    run.bars[b].points = point;
    run.good += point;
    score(run.good);
    if (point && n.near && n.state !== 'same') note(b, 'Box ' + (b + 1) + ': ' + q.chord.names[q.k] + ' counted for half' + (n.cents === undefined ? '' : ', ' + offBy(n.cents)) + '.', 'warn');
    else if (n && n.state === 'same') note(b, 'Box ' + (b + 1) + ': ' + q.chord.names[q.k] + ' again in octave ' + (Math.floor(n.midi / 12) - 1) + '. Another octave scores more.', 'warn');
    else note(b, point ? '' : 'Box ' + (b + 1) + ': ' + (n ? '' : 'no note was heard in the first half of the bar. ') + (n ? 'the ' : 'The ') + q.chord.degs[q.k] + ' of ' + q.chord.name + ' is ' + q.chord.names[q.k] + '.', 'bad');
    run.judged = b + 1;
    if (run.judged === BARS) finish();
  }

  // Bebop scale: the note has to be the one written in the slot (in any octave), and it has to come from the right
  // side of the note before it: above it in the arpeggio, below it in the scale. Bar 4 starts on the very note the
  // round began on. Its beat 2 is a whole step from the next round's starting note, its beats 3 and 4 enclose that
  // note, and the next round then starts on the note right next to the last of them.
  function placeLine(i, midi) {
    const b = i >> 2, slot = i & 3, u = b & 3, bar = run.bars[b], pc = midi % 12, k = cur.pcs.indexOf(pc), want = lineAt(i);
    const prev = slot ? bar.notes[slot - 1] : b ? run.bars[b - 1].notes[3] : null, rel = (off) => (pc - cur.pcs[0] - off + 24) % 12;
    let state = 'no', turned = false, side = null;
    if (want.step) { if (rel(want.target) === 2 || rel(want.target) === 10) state = 'ok'; }
    else if (want.enc) {
      const d = rel(want.target);
      side = d === 1 || d === 2 ? 'a' : d === 11 ? 'b' : null;
      if (side && !(slot === 3 && good(prev) && prev.side === side)) state = 'ok';
    } else if (rel(want.off) === 0) {
      const first = !slot && u === 3 ? run.bars[b - 3].notes[0] : null; // the note the round began on
      if (good(first)) turned = midi !== first.midi;
      else if (!slot && u === 0 && good(prev) && prev.side) turned = prev.side === 'a' ? !(prev.midi - midi === 1 || prev.midi - midi === 2) : midi - prev.midi !== 1; // the landing: the note the enclosure was around
      else turned = !!want.dir && good(prev) && (want.dir < 0 ? midi >= prev.midi : midi <= prev.midi);
      if (!turned) state = 'ok';
    }
    // A note of the chord's scale keeps its name there; one from outside is a sharp when it leads up into the target, a flat when it leads down.
    const name = cur.inside[pc] ? cur.scale[pc] : want.enc && side ? (side === 'b' ? SHARPS : ROOTS)[pc] : cur.scale[pc];
    bar.notes[slot] = { pc, midi, k, state, turned, side };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
  }
  // Walking. Beats 1 and 3 are notes of the chord sounding there, beat 2 is free, and beat 4 waits ('wait') for the
  // note that follows it: see landWalk.
  function placeWalk(i, midi) {
    const slot = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc);
    const state = slot === 1 ? 'free' : slot === 3 ? 'wait' : k >= 0 ? 'ok' : 'no', name = ch.scale[pc];
    bar.notes[slot] = { pc, midi, k, state };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
  }
  // Bar b's first note has come, or will not: settle the approach note before it. It is right when the landing is a
  // chord tone exactly a half step from it. A pitch 50 to 75 cents out that would have been right as the half step on
  // its other side is taken as that one, 'near'. With no right landing to go by (none played, a wrong one, or the end
  // of the run, which leads back to the first chord) it is right when it is a half step from any note of that chord.
  function landWalk(b) {
    const from = b > 0 ? run.bars[b - 1] : null, prev = from && from.notes[3];
    if (!prev || prev.state !== 'wait') return;
    const n = b < BARS ? run.bars[b].notes[0] : run.carry || null, ch = chordOn((b % BARS) * 4), i = (b - 1) * 4 + 3;
    let ok, up;
    if (n && n.state !== 'no') {
      ok = Math.abs(n.midi - prev.midi) === 1;
      if (!ok && prev.exact !== undefined && Math.abs(prev.exact - prev.midi) >= 1 - NEAR) {
        const alt = prev.midi + (prev.exact > prev.midi ? 1 : -1);
        if (Math.abs(n.midi - alt) === 1) { ok = true; prev.midi = alt; prev.pc = alt % 12; prev.near = true; prev.cents = Math.round((prev.exact - alt) * 100); }
      }
      up = n.midi > prev.midi;
    } else {
      up = ch.pcs.includes((prev.pc + 1) % 12);
      ok = up || ch.pcs.includes((prev.pc + 11) % 12);
    }
    prev.state = ok ? 'ok' : 'no';
    // spelled by where it goes: a sharp when it leads up, a flat when it leads down
    const name = ROOTS[prev.pc].length > 1 ? (up ? SHARPS : ROOTS)[prev.pc] : chordOn(i).scale[prev.pc];
    show(i, prev.state, name, Math.floor(prev.midi / 12) - 1);
    if (prev.near) slots[i].classList.add('near');
  }
  function place(i, midi) {
    if (run.ex.quiz) return placeQuiz(i, midi);
    if (run.ex.walk) return placeWalk(i, midi);
    if (run.ex.join) return placeJoin(i, midi);
    if (run.ex.line) return placeLine(i, midi);
    const bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc);
    const ex = run.ex, offStart = (i & 3) === 0 && ex.first !== null && k !== ex.first; // the bar has to start on the exercise's tone
    const count = (p) => bar.notes.filter((n) => n && n.pc === p).length;
    let state;
    if (ex.beats && !ex.beats.includes(i & 3)) state = 'free'; // beats 2 and 4 of Chord tones: any note
    else if (k < 0 || k >= ex.tones || offStart) state = 'no';
    else if (ex.grid) state = counts()[k][i & 3] >= cellOf(ex) ? 'over' : 'ok'; // 'over': its square is already full
    else if (!count(pc)) state = 'ok';
    // Triads: one note is played twice, in any octave. A third time, or a second pair, is wrong.
    else if (ex.tones === 3) state = count(pc) === 1 && !bar.notes.some((n) => n && count(n.pc) > 1) ? 'ok' : 'no';
    else state = bar.notes.some((n) => n && n.midi === midi) ? 'no' : 'rep';
    const name = ch.scale[pc];
    bar.notes[i & 3] = { pc, midi, k, state, offStart };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // C♭2 is the note below C2
  }

  let late = false; // judge() is giving a Walking bar its verdict, a bar after it was played
  const orderOf = (bar) => bar.notes.map((n) => '1357'[n.k]).join('');
  const pitchesOf = (bar) => bar.notes.map((n) => n.midi).join(' ');
  // Is the order of chord tones in bar b one that is not allowed? Returns { kind, from } or null. A recent bar's
  // order played again with a note in another octave is { kind: 'octaves' }: allowed, but not ideal.
  function banned(b) {
    if (marks(run.ex)) return null; // the grid does the judging: any order is allowed
    const bar = run.bars[b], order = orderOf(bar), pitches = pitchesOf(bar);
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
    if (run.ex.quiz) return judgeQuiz(b);
    const bar = run.bars[b];
    let why = '', soft = '';
    bar.notes.forEach((n, i) => { if (!n) show(b * 4 + i, 'no', '–'); });
    if (run.ex.walk && !late) { // Walking: this bar's last note is judged by the next bar's first, so the verdict is on the bar before
      late = true;
      if (b > 0) judge(b - 1);
      if (b === BARS - 1) judge(b);
      late = false;
      run.judged = b + 1;
      if (run.judged === BARS) again();
      return;
    }
    if (run.ex.walk) {
      landWalk(b + 1); // (if the landing never came)
      countBar(run, b);
      const bad = (n) => !n || n.state === 'no', there = cur.prog ? ' of ' : '';
      why = bar.notes.some((n) => !n) ? 'missed a beat'
        : bad(bar.notes[0]) ? 'beat 1 has to be a chord tone' + (there && there + chordOn(b * 4).name)
        : bad(bar.notes[2]) ? 'beat 3 has to be a chord tone' + (there && there + chordOn(b * 4 + 2).name)
        : bad(bar.notes[3]) ? 'beat 4 has to be a half step from the note you land on' : '';
    } else if (run.ex.join) {
      const bad = (n) => !n || n.state === 'no';
      const tgt = (x) => { const c = chordAt(x), d = c.degs[startOf(x)]; return cur.prog ? d + ' of ' + c.name : d; }; // the note bar x starts on
      why = run.ex.two ? (b & 1 ? (bad(bar.notes[3]) ? 'beat 4 has to be a half step from the next ' + tgt(b + 1) : '') : bar.notes.some(bad) ? 'has to be ' + [0, 1, 2, 3].map((n) => cur.degs[(startOf(b) + n) % 4]).join(' ') + ' going up' : '')
        : bad(bar.notes[0]) ? 'has to start on the ' + tgt(b)
        : run.ex.climb && (bad(bar.notes[1]) || bad(bar.notes[2])) ? 'beats 2 and 3 have to climb to the next chord tones'
        : run.ex.enc && (bad(bar.notes[2]) || bad(bar.notes[3])) ? 'beats 3 and 4 have to enclose the next ' + tgt(b + 1) + ': one just above it, one a half step below'
        : run.ex.beat3 && bad(bar.notes[2]) ? 'beat 3 has to be a chord tone other than the ' + tgt(b)
        : bad(bar.notes[3]) ? 'beat 4 has to be a half step from the next ' + tgt(b + 1) : '';
    } else if (bar.notes.every((n) => n && n.state !== 'no')) {
      const ban = banned(b);
      bar.order = orderOf(bar); bar.pitches = pitchesOf(bar);
      if (ban && ban.kind === 'octaves') soft = 'same order as bar ' + (ban.from + 1) + ', in another octave';
      else if (ban) why = 'same order as bar ' + (ban.from + 1);
    } else if (run.ex.line) {
      const u = b & 3, bad = (n) => !n || n.state === 'no', next = lineAt(((b + 1) * 4) % 64).label; // the note the next round starts on
      why = bar.notes.some((n) => !n) ? 'missed a beat'
        : u === 3 ? (bad(bar.notes[0]) ? 'has to start on the same ' + lineAt(b * 4).label + ' the round began on' : bad(bar.notes[1]) ? 'beat 2 has to be a whole step above or below the next ' + next : 'beats 3 and 4 have to enclose the next ' + next + ': one just above it, one a half step below')
        : bar.notes.some((n) => n.turned) ? (u === 0 ? (bar.notes[0].turned ? 'has to start on the ' + lineAt(b * 4).label + ' you just enclosed' : 'the arpeggio goes up') : 'the scale comes down from the ' + lineAt((b - u + 1) * 4).label + ' above')
        : 'has to be ' + [0, 1, 2, 3].map((s) => lineAt(b * 4 + s).label).join(' ');
    }
    else why = bar.notes.some((n) => !n) ? 'missed a beat' : run.ex.beats ? 'beats ' + run.ex.beats.map((j) => j + 1).join(' and ') + ' have to be chord tones' : bar.notes.some((n) => n && (n.k < 0 || n.k >= run.ex.tones)) ? 'wrong note' : bar.notes[0].offStart ? 'has to start on the ' + ['root', '3rd', '5th'][run.ex.first] : run.ex.tones === 3 ? 'needs all three notes, one of them twice' : 'same note twice';
    // Stepped: a bar that needed a second try is not a clean bar.
    if (marks(run.ex)) { // the notes score, not the bar: the border only says whether the bar was four chord tones
      barEls[b].classList.add(why ? 'bad' : 'good');
      tally();
    } else {
      const points = bar.points = why || bar.flawed || bar.slips ? 0 : soft || bar.notes.some((n) => n.state === 'rep' || n.near) ? 0.5 : 1;
      barEls[b].classList.add(points === 1 ? 'good' : points ? 'part' : 'bad');
      run.good += points;
      if (run.ex.walk) { // for the session's summary: bars judged, what they earned, and what cost a bar its point
        run.sBars++; run.sGood += points;
        const w = !why ? (bar.slips || bar.flawed ? 'slip' : points < 1 ? 'half' : '') : why.startsWith('missed') ? 'miss' : why.startsWith('beat 1') ? 'b1' : why.startsWith('beat 3') ? 'b3' : 'b4';
        if (w) run.sWhy[w] = (run.sWhy[w] || 0) + 1;
      }
      score(run.good);
    }
    // A beat with no note: what was heard there, or next to it, and why it did not count.
    let lost = '';
    if (run.rt && !run.ex.quiz) bar.notes.forEach((n, s) => {
      if (n) return;
      const i = b * 4 + s, said = run.drops[i] || run.crowd[i - 1] || run.crowd[i + 1] || run.crowd[i];
      lost += ' Beat ' + (s + 1) + ': ' + (said || 'nothing was heard') + '.';
    });
    // A wrong note, or one taken as the wanted note from more than half a semitone away: how far off it was.
    bar.notes.forEach((n, s) => {
      if (!n || n.cents === undefined) return;
      if (n.state !== 'no' && !n.near) return;
      lost += ' Beat ' + (s + 1) + ': ' + noteName(n.midi) + (n.near ? ' counted for half, ' : ', ') + offBy(n.cents) + '.';
    });
    const head = why || soft;
    note(b, head ? 'Bar ' + (b + 1) + ': ' + head + (lost ? '.' + lost : '') : lost ? 'Bar ' + (b + 1) + ':' + lost : '', why ? 'bad' : 'warn');
    if (late) return;
    run.judged = b + 1;
    if (run.judged === BARS) finish();
  }

  // Real time: an attack the listener heard and threw away, or a note that arrived for a beat that already had
  // one. Kept by beat, so that a tap on a bar with a missing beat can say what happened there.
  const noteName = (midi) => { const m = Math.round(midi); return ROOTS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  function beatOf(t) { return Math.round((t - latency - run.start) / run.spb); }
  function dropped(d) {
    if (!run || !run.rt || run.start === undefined) return;
    const i = beatOf(d.t), x = (v) => (Math.round(v * 100) / 100);
    if (i < 0 || i >= BARS * 4 || run.drops[i]) return;
    const what = d.midi === null ? 'something' : noteName(d.midi);
    run.drops[i] = d.why === 'soft' ? what + ' was heard but not counted: no louder than the note before it (new ' + x(d.rise) + ', sure ' + x(d.conf) + ', level ×' + x(d.ratio) + ')'
      : d.why === 'ring' ? what + ' was heard but taken for the note before it still ringing (level ×' + x(d.ratio) + ')'
      : what + ' was heard but its pitch was not clear (sure ' + x(d.conf) + ')';
  }
  // Out of tune, but nearly there. A pitch is first taken as the semitone nearest to it. When that is wrong for its
  // beat and the semitone on its other side is right, and the pitch is within NEAR of a semitone of that one (75 cents),
  // the right one is taken instead and marked 'near': the slot is orange and whatever the note scores is halved.
  // "Right" is whatever the exercise's own placing says, so the note a beat wants is the only one that pulls.
  const NEAR = 0.75, half = (...ns) => (ns.some((n) => n && n.near) ? 0.5 : 1);
  const offBy = (c) => (Math.abs(c) < 5 ? 'in tune' : Math.abs(c) + ' cents ' + (c > 0 ? 'sharp' : 'flat'));
  // only: the nearest semitone is the note before, so it is not a candidate (see 'moved' in heard): the other one or nothing.
  function take(i, note, only) {
    const m = Math.round(note.midi), off = note.midi - m, slot = run.ex.quiz ? 0 : i & 3, bar = run.bars[i >> 2];
    let midi = m;
    if (only) {
      midi = m + (off > 0 ? 1 : -1);
      if (midi < LOW || midi > HIGH) return null;
      place(i, midi);
      if (bar.notes[slot].state === 'no') { bar.notes[slot] = null; show(i); return null; }
      bar.notes[slot].near = true; slots[i].classList.add('near');
    } else place(i, m);
    if (!only && bar.notes[slot] && bar.notes[slot].state === 'no' && !note.key && Math.abs(off) >= 1 - NEAR) {
      const alt = m + (off > 0 ? 1 : -1);
      if (alt >= LOW && alt <= HIGH) {
        bar.notes[slot] = null; place(i, alt);
        if (bar.notes[slot].state !== 'no') { midi = alt; bar.notes[slot].near = true; slots[i].classList.add('near'); }
        else { bar.notes[slot] = null; place(i, m); }
      }
    }
    // How far the pitch was from the note it was taken as, in cents, for the bar's text. (A pitch that comes exactly
    // on a semitone was not measured that finely: nothing is kept.)
    const n = bar.notes[slot];
    if (n && !note.key && !Number.isInteger(note.midi)) { n.cents = Math.round((note.midi - midi) * 100); n.exact = note.midi; }
    if (n && run.ex.walk && !(i & 3) && n.state !== 'no') landWalk(i >> 2); // a landing: the approach note before it can be judged now
    return midi;
  }
  let keyed = false; // the note being taken was typed on the quiz keyboard, not played
  function heard(note) {
    if (!run) return;
    run.act = Date.now();
    keyed = !!note.key;
    let midi = Math.round(note.midi);
    if (midi < LOW || midi > HIGH) return;
    if (run.dead && midi === run.dead.midi && note.t - run.dead.at < 0.25) return;
    // Inside a bar the very same note twice in a row is never taken: that is how the note just played, still
    // ringing, shows up when it is heard as a new one. The first note of a bar may repeat the last note of the bar
    // before, when it is a pluck of its own: it starts at least a quarter of a second after that note did (so it is
    // not the same attack read twice), and the listener only reports a note again when its level more than doubles,
    // not when it merely rings on. After a bar is cleared, that first note also has to wait until the ring from the
    // last one has had time to be heard and thrown away.
    // In the approach exercises beat 4 may repeat beat 3 on the same terms (5 7 1, then that 1 again to land on the 7).
    // moved: the pitch rounds to the note before, but sits well off where that note was and within reach of the next
    // semitone: a new note played out of tune (the landing after a half-step approach, say), not the old one ringing.
    const moved = !note.key && midi === run.last && run.lastExact !== undefined && Math.abs(note.midi - midi) >= 1 - NEAR && Math.abs(note.midi - run.lastExact) >= 0.3;
    const sameAgain = (slot) => !moved && midi === run.last && !((slot === 0 || (slot === 3 && run.ex.join)) && note.t > (run.sameOkAfter || 0) && note.t - run.lastAt > 0.25);
    if (!run.rt) {
      const b = run.pos >> 2, bar = run.bars[b], slot = run.pos & 3;
      if (sameAgain(slot)) return;
      const got = take(run.pos, note, moved);
      if (got === null) return;
      midi = run.last = got; run.lastExact = note.midi; run.lastAt = note.t; run.sameOkAfter = 0;
      if (bar.notes[slot].state === 'no') { bar.notes[slot] = null; bar.slips = (bar.slips || 0) + 1; if (!slot) bar.missed = true; return; } // stays red until a right note comes
      if (run.ex.quiz) { run.pos += 4; judge(b); if (run) markNow(run.pos); return; }
      run.pos++;
      if (slot === 3) {
        const ban = banned(b);
        if (ban && ban.kind !== 'octaves') { // not an order that counts: clear the bar and play it again
          bar.flawed = true; bar.notes = [null, null, null, null];
          for (let i = b * 4; i < b * 4 + 4; i++) show(i);
          run.pos = b * 4; run.sameOkAfter = note.t + 1.2;
          const ago = b - ban.from;
          say('Same order as ' + (ago === 1 ? 'the last bar' : ago + ' bars ago') + '. Play another order.', 'bad');
          if (ban.kind === 'repeat') flash(barEls[ban.from]);
        } else judge(b);
      }
      if (run && marks(run.ex)) tally();
      if (run) markNow(run.pos);
      return;
    }
    // Real time: the note belongs to the beat nearest to when it was played. How late notes arrive (the sound
    // getting out, then back in through USB) is learned from the notes themselves and remembered.
    // (A typed note is not delayed by the USB input: it is only as late as the click the player is tapping along to.)
    const at = note.t - (note.key ? getCtx().outputLatency || 0 : latency), x = (at - run.start) / run.spb;
    let i = Math.round(x), onBeat = true;
    if (run.ex.quiz) { // a box's answer: the first note from just before beat 1 to the end of beat 2
      const b = Math.floor((x + 0.5) / 4), off = x - b * 4;
      if (off >= 2) return;
      i = b * 4; onBeat = off < 0.5;
    }
    if (run.ex.walk && i >= BARS * 4 && i < BARS * 8 && run.round < ROUNDS) { // Walking goes round: this note belongs to the next time, so close this one first
      if (i === BARS * 4) run.carry = { midi, pc: midi % 12, state: chordOn(0).pcs.includes(midi % 12) ? 'ok' : 'no' }; // the landing the last bar's approach note was waiting for
      const round = run.round;
      while (run.round === round) judge(run.judged);
      i -= BARS * 4;
    }
    if (i >= 0 && i < BARS * 4 && !note.key && !run.ex.quiz && !run.crowd[i]) { // not taken: remember why, for the bar's own note
      if (run.bars[i >> 2].notes[i & 3]) run.crowd[i] = noteName(midi) + ' was heard too, but nearest to beat ' + ((i & 3) + 1) + ', which already had a note';
      else if (sameAgain(i & 3)) run.crowd[i] = noteName(midi) + ' was heard on beat ' + ((i & 3) + 1) + ' but is the same note as the one before it';
    }
    if (i < 0 || i >= BARS * 4 || i < run.judged * 4 || run.bars[i >> 2].notes[i & 3] || sameAgain(i & 3)) return;
    const got = take(i, note, moved);
    if (got === null) return;
    midi = run.last = got; run.lastExact = note.midi; run.lastAt = note.t;
    if (!note.key && onBeat) latency = Math.max(0, Math.min(0.4, latency + 0.15 * (at - (run.start + i * run.spb)))); // (a quiz answer played late in its window says nothing about the delay)
    if (marks(run.ex)) tally();
  }

  // Stepped: take back the last note heard (a ringing string read as a note, say). A red note that is waiting goes
  // first; after that the last note taken, even when it closed a bar.
  function backspace() {
    if (!run || run.rt) return;
    run.dead = { midi: run.last, at: run.lastAt }; // the note being taken back: don't take that same attack again
    run.last = null;
    const bar = run.bars[run.pos >> 2];
    if (run.ex.quiz) { // a red answer is wiped and forgotten; otherwise the last box answered is opened again
      if (slots[run.pos].classList.contains('no')) { show(run.pos); bar.missed = false; return; }
      if (run.pos === 0) return;
      run.pos -= 4;
      const q = run.pos >> 2, last = run.bars[q];
      run.good -= last.points || 0; run.judged = q;
      barEls[q].classList.remove('good', 'part', 'bad'); note(q, '');
      last.notes[0] = null; last.missed = false;
      show(run.pos); say(''); score(run.good); markNow(run.pos);
      return;
    }
    if (slots[run.pos].classList.contains('no')) { show(run.pos); bar.slips--; return; }
    if (run.pos === 0) return;
    run.pos--;
    const b = run.pos >> 2, prev = run.bars[b];
    if ((run.pos & 3) === 3) { // the bar had been closed: open it again
      if (!marks(run.ex)) run.good -= prev.points;
      run.judged = b; prev.order = prev.pitches = null;
      barEls[b].classList.remove('good', 'part', 'bad'); note(b, '');
    }
    prev.notes[run.pos & 3] = null;
    show(run.pos); say('');
    if (marks(run.ex)) tally(); else score(run.good);
    markNow(run.pos);
  }

  async function start() {
    if (run || !cur) return;
    $('go').disabled = true;
    try {
      const keys = cur.quiz && prefs.kbd; // the quiz can be answered on its keyboard, with nothing plugged in
      if (!input && !keys) await connect();
      if (!input && !keys) { say('Plug in your USB input, then tap Start.', 'bad'); return; }
      const c = getCtx();
      await c.resume();
      const rt = prefs.mode === 'rt', tempo = +prefs.tempo;
      let loop = null;
      if (rt && prefs.backing === 'drums') { try { loop = await drumLoop(tempo); } catch (e) { /* falls back to the metronome */ } }
      buildBars();
      run = { rt, act: Date.now(), ex: exercise(), stage: rt ? prefs.tempo : 's', pos: 0, good: 0, judged: 0, round: 1, stats: {}, hi: 0, total: 0, sBars: 0, sGood: 0, sWhy: {}, cN: 0, cSum: 0, cIn: 0, cLean: 0, drops: [], crowd: [], bars: Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null })) };
      if (marks(run.ex)) tally(); else score(0);
      if (rt) {
        if (latency === null) latency = (c.outputLatency || 0.04) + 0.02;
        const spb = 60 / tempo, t0 = c.currentTime + 0.3, first = t0 + 4 * spb, end = first + BARS * 4 * spb;
        run.spb = spb; run.start = first;
        run.bus = c.createGain(); run.bus.connect(c.destination);
        for (let i = 0; i < 4; i++) click(run.bus, t0 + i * spb, i === 0);
        if (loop) drums(run.bus, loop, tempo, first, run.ex.walk ? first + ROUNDS * BARS * 4 * spb : end); // (Walking is four times round)
        else if (run.ex.walk) run.metro = { from: first, n: 0 }; // its clicks are laid down as it goes: see tick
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
    markNow(run.ex.walk && beat >= 0 && run.round < ROUNDS ? beat % (BARS * 4) : beat < BARS * 4 ? beat : -1);
    if (run.metro) while (run.metro.n < ROUNDS * BARS * 4 && run.metro.from + run.metro.n * run.spb < c.currentTime + 1.5) { click(run.bus, run.metro.from + run.metro.n * run.spb, run.metro.n % 4 === 0); run.metro.n++; }
    while (run && run.judged < BARS && c.currentTime - latency > run.start + (run.ex.quiz ? run.judged * 4 + 2 : (run.judged + 1) * 4) * run.spb + (run.ex.quiz ? 0.25 : 0.4)) judge(run.judged);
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

  // Walking: one time round is done. It is scored and recorded like any finished run, then the bars are cleared and
  // it goes round again, until Stop.
  const ROUNDS = 4; // Walking is four times round: long enough to say something, and the same length every session
  function again() {
    const r = run, m = record(r);
    if (r.round >= ROUNDS) { r.done = true; endRun(); say('All ' + ROUNDS + ' rounds done. Last round: ' + m[0], m[1]); renderPrefs(); openReport(r); return; }
    r.round++; r.good = 0; r.judged = 0; r.pos = 0; r.drops = []; r.crowd = []; r.carry = null;
    r.bars = Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null }));
    if (r.rt) r.start += BARS * 4 * r.spb;
    markNow(-1);
    buildBars();
    score(0);
    say('Round ' + r.round + ' of ' + ROUNDS + '. Last round: ' + m[0], m[1]);
    renderPrefs();
    if (!r.rt) markNow(0);
  }
  // Walking's report. Every chord tone played on a chord, by pitch: stats[chord name] = { ch, n: { midi: count } }.
  function countBar(r, b) {
    const bar = r.bars[b];
    if (bar.counted) return;
    bar.counted = true;
    bar.notes.forEach((n, s) => {
      if (!n) return;
      const ch = chordOn(b * 4 + s);
      if (n.cents !== undefined) { r.cN++; r.cSum += Math.abs(n.cents); r.cLean += n.cents; if (Math.abs(n.cents) <= 20) r.cIn++; } // intonation: every note whose pitch was measured
      if (!ch.pcs.includes(n.pc)) return;
      const st = r.stats[ch.name] = r.stats[ch.name] || { n: {} };
      st.n[n.midi] = (st.n[n.midi] || 0) + 1; r.total++; r.hi = Math.max(r.hi, n.midi);
    });
  }
  // On Stop: each chord in the order it comes, as a small fingerboard, two to a row: only the chord's own notes are
  // drawn (in the degree's shape, see fbShape), and the heel line. A note is filled more strongly the more often it
  // was played on that chord, and one never played is a dim outline. The listener hears a pitch, not a string, so a
  // pitch that can be played on two strings is filled the same on both.
  // Am I better than I was? Every Walking session of eight bars or more leaves a summary ('walker-sessions'): the
  // card and tempo, the share of bars that were right, the share of notes within 20 cents (when played, not typed),
  // how many of the card's chord tones, counting each octave from F1 to E4, were played at all, and n, how often
  // each was played: { chord name: { pitch: count } }. The report, top to bottom:
  //   This session: the three numbers, each against the average of the last seven sessions on the same card at the
  //     same tempo, and a small chart of each over those sessions.
  //   Targets ('walker-targets', by card and tempo): two notes to start using, each a note never played an octave
  //     from one played a lot. A target stays, with a chart of its share of its chord session by session, until it
  //     has been played in three sessions running; then another takes its place.
  //   What cost bars.
  //   Each chord: a grid, a row for each of its notes from low to high and a column a session, brighter the more
  //     that note was played on that chord in that session.
  const sessions = load('walker-sessions', []), targets = load('walker-targets', {});
  function openReport(r) {
    for (let b = 0; b < BARS; b++) countBar(r, b); // (the bars of the round that was stopped)
    if (!r.total) return;
    const list = $('report-list');
    list.textContent = '';
    const chords = [], tries = [], spell = (ch, m) => { const nm = ch.scale[m % 12]; return nm + (Math.floor(m / 12) - 1 + (nm[0] === 'C' && m % 12 === 11 ? 1 : 0)); };
    for (let i = 0; i < BARS * 4; i += 2) { const ch = chordOn(i); if (!chords.some((o) => o.name === ch.name)) chords.push(ch); }
    const rows = (ch) => { const out = []; for (let m = LOW; m <= HIGH; m++) if (ch.pcs.includes(m % 12)) out.push(m); return out; }; // a chord's notes, every octave
    const n = {};
    let used = 0, of = 0;
    chords.forEach((ch) => {
      const st = (r.stats[ch.name] || { n: {} }).n;
      let top = null;
      rows(ch).forEach((m) => { of++; if (st[m]) { used++; (n[ch.name] = n[ch.name] || {})[m] = st[m]; if (top === null || st[m] > st[top]) top = m; } });
      if (top !== null) [top + 12, top - 12].forEach((o) => { if (o >= LOW && o <= HIGH && !st[o]) tries.push({ ch, m: o, from: top, n: st[top] }); });
    });
    tries.sort((x, y) => y.n - x.n);
    const s = { d: today(), t: Date.now(), key: cur.key, stage: r.stage, rounds: r.done ? ROUNDS : r.round - 1, bars: r.sBars, acc: r.sBars ? Math.round(r.sGood / r.sBars * 100) : null, tune: r.cN ? Math.round(r.cIn / r.cN * 100) : null, cents: r.cN ? Math.round(r.cSum / r.cN) : null, used, of, n };
    const same = (x) => x.key === s.key && x.stage === s.stage, prev = sessions.filter(same).slice(-7), keep = r.sBars >= 8;
    if (keep) { sessions.push(s); if (sessions.length > 400) sessions.shift(); save('walker-sessions', sessions); }
    const avg = (list7, f) => { const v = list7.map(f).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
    const delta = (now, was, fmt, step) => { const d = now - was, cls = d >= step ? 'up' : d <= -step ? 'down' : 'same'; return el('span', 'rep-d ' + cls, (cls === 'up' ? '▲ up from ' : cls === 'down' ? '▼ down from ' : '= level with ') + fmt(was)); };
    const line = (label, text, now, was, fmt, step) => {
      const p = el('p', 'rep-line');
      p.append(el('span', 'rep-k', label), el('b', '', text));
      if (now !== null && was !== null) p.append(delta(now, was, fmt, step));
      list.append(p);
    };
    // A small line chart: a point a session, the last one in white with its value.
    const chart = (label, v, fmt, hot) => {
      const got = v.filter((x) => x !== null && x !== undefined);
      if (got.length < 2) return;
      const W = 360, H = 60, L = 6, R = 52, lo = Math.min(...got), hi = Math.max(...got), pad = Math.max(1, (hi - lo) * 0.15), y0 = lo - pad, y1 = hi + pad, col = hot ? '#f0c93a' : '#6ea0ff';
      const X = (i) => Math.round((L + (W - L - R) * (v.length > 1 ? i / (v.length - 1) : 0)) * 10) / 10, Y = (x) => Math.round((H - 8 - (H - 16) * (x - y0) / (y1 - y0)) * 10) / 10;
      const pts = v.map((x, i) => (x === null || x === undefined ? null : [X(i), Y(x)])).filter(Boolean), last = pts[pts.length - 1];
      let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + label + ' over your sessions"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - 4) + '" y2="' + (H - 4) + '" stroke="#263243"/>';
      g += '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      pts.forEach((p, i) => { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === pts.length - 1 ? 4 : 2.5) + '" fill="' + (i === pts.length - 1 ? '#fff' : col) + '"/>'; });
      g += '<text x="' + (last[0] + 9) + '" y="' + (last[1] + 4) + '" font-size="13" font-weight="700" fill="#fff">' + fmt(got[got.length - 1]) + '</text></svg>';
      const box = el('div', 'rep-chart');
      box.append(el('span', 'rep-k', label));
      box.insertAdjacentHTML('beforeend', g);
      list.append(box);
    };
    const pct = (v) => Math.round(v) + '%', what = r.stage === 's' ? 'stepped' : 'at ' + r.stage;
    list.append(el('h3', 'day-head', 'This session'), el('p', 'pick-note', (r.done ? 'All ' + ROUNDS + ' rounds. ' : r.round > 1 ? r.round - 1 + ' full round' + (r.round > 2 ? 's' : '') + ' and part of another. ' : 'Part of one round. ') + (!keep ? 'Under eight bars, so this one is not kept or compared.' : prev.length ? 'Against the average of your last ' + (prev.length > 1 ? prev.length + ' sessions' : 'session') + ' on this card ' + what + '.' : 'Your first session on this card ' + what + ': this is the baseline the next one is compared with.')));
    line('Bars right', s.acc === null ? 'no bar finished' : s.acc + '%', keep ? s.acc : null, avg(prev, (x) => x.acc), pct, 2);
    line('In tune', s.tune === null ? 'not measured (typed notes)' : s.tune + '% within 20 cents', keep ? s.tune : null, avg(prev, (x) => x.tune), pct, 2);
    line('Notes used', used + ' of ' + of, keep ? used : null, avg(prev, (x) => x.used), (v) => String(Math.round(v)), 1);
    const all = sessions.filter(same).slice(-30);
    if (keep && all.length > 1) {
      chart('Bars right', all.map((x) => x.acc), pct);
      chart('In tune', all.map((x) => x.tune), pct);
      chart('Notes used', all.map((x) => x.used), (x) => String(x));
    }
    // The sessions that have their notes, this one last (kept or not): for the targets and the grids.
    const hist = sessions.filter((x) => same(x) && x.n && x !== s).concat([s]);
    const cnt = (x, c, m) => (x.n[c] || {})[m] || 0, sumOf = (x, c) => Object.values(x.n[c] || {}).reduce((p, q) => p + q, 0), share = (x, c, m) => { const t = sumOf(x, c); return t ? Math.round(cnt(x, c, m) / t * 100) : 0; };
    // Targets.
    const tk = s.key + '@' + s.stage, fresh = [], won = [];
    let tg = (targets[tk] || []).filter((t) => chords.some((ch) => ch.name === t.c));
    if (keep) {
      tg = tg.filter((t) => { const since = hist.filter((x) => x.t > t.t).slice(-3); if (since.length === 3 && since.every((x) => cnt(x, t.c, t.m))) { won.push(t); return false; } return true; });
      tries.forEach((t) => { if (tg.length < 2 && !tg.some((o) => o.c === t.ch.name && o.m === t.m) && !won.some((o) => o.c === t.ch.name && o.m === t.m)) { const o = { c: t.ch.name, m: t.m, t: s.t, from: t.from }; tg.push(o); fresh.push(o); } });
      targets[tk] = tg; save('walker-targets', targets);
    }
    const chordOf2 = (name) => chords.find((ch) => ch.name === name);
    if (tg.length || won.length) list.append(el('h3', 'day-head', 'Your targets'), el('p', 'pick-note', 'Notes to start using. A target stays until you have played it in three sessions running. Each chart is the note’s share of everything you played on its chord.'));
    won.forEach((t) => list.append(el('p', 'rep-line rep-won', '✓ ' + spell(chordOf2(t.c), t.m) + ' over ' + t.c + ' is part of your playing now: three sessions running.')));
    tg.forEach((t) => {
      const ch = chordOf2(t.c), nm = spell(ch, t.m), k = cnt(s, t.c, t.m), p = el('p', 'rep-line');
      p.append(el('b', 'rep-tg', nm + ' over ' + t.c), fresh.includes(t) ? ' · new: you played ' + spell(ch, t.from) + ' ' + cnt(s, t.c, t.from) + ' time' + (cnt(s, t.c, t.from) > 1 ? 's' : '') + ' and ' + nm + ' never.' : k ? ' · played ' + k + ' time' + (k > 1 ? 's' : '') + ' this session, ' + share(s, t.c, t.m) + '% of ' + t.c + '.' : ' · not played this session.');
      list.append(p);
      chart(nm, hist.slice(-30).map((x) => share(x, t.c, t.m)), pct, true);
    });
    // What cost bars.
    const WHY = { slip: 'a wrong note came before the right one', miss: 'a beat had no note', b1: 'beat 1 was not a chord tone', b3: 'beat 3 was not a chord tone', b4: 'beat 4 was not a half step from the note you landed on' };
    const lost = Object.keys(WHY).reduce((x, k) => x + (r.sWhy[k] || 0), 0), worst = Object.keys(WHY).sort((x, y) => (r.sWhy[y] || 0) - (r.sWhy[x] || 0))[0], tips = [];
    if (lost) tips.push('Most lost bars: ' + WHY[worst] + ' (' + r.sWhy[worst] + ' of ' + lost + ').');
    if (r.sWhy.half) tips.push(r.sWhy.half + ' bar' + (r.sWhy.half > 1 ? 's' : '') + ' earned half for a note 50 to 75 cents out.');
    if (s.tune !== null && s.tune < 70) { const lean = r.cLean / r.cN; tips.push('Intonation: on average ' + s.cents + ' cents off' + (Math.abs(lean) >= 5 ? ', leaning ' + (lean > 0 ? 'sharp' : 'flat') : '') + '.'); }
    if (!lost && r.sBars) tips.push('No bar was lost. A faster tempo, or your targets, is the next step.');
    if (tips.length) list.append(el('h3', 'day-head', 'What cost you bars'));
    tips.forEach((t) => list.append(el('p', 'rep-line', t)));
    // Each chord's notes, session by session.
    const cols = hist.slice(-10), CW = 15, CH = 13, LW = 36, W = LW + 10 * CW + 2, grid = el('div', 'rep-grid');
    list.append(el('h3', 'day-head', 'Each chord, session by session'), el('p', 'pick-note', 'A row for each of the chord’s notes, low to high. A column for each session on this card ' + what + ', oldest on the left, this one on the right. Brighter is played more; a dot is not played. Targets are in yellow.'));
    list.append(grid);
    chords.forEach((ch) => {
      const rs = rows(ch), H = rs.length * CH + 4, f = (v) => Math.round(v * 10) / 10;
      let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + ch.name + ', its notes over your sessions">';
      rs.forEach((m, i) => {
        const y = 2 + i * CH, hot = tg.some((t) => t.c === ch.name && t.m === m);
        g += '<text x="0" y="' + (y + 10) + '" font-size="10.5" font-weight="' + (hot ? 700 : 500) + '" fill="' + (hot ? '#f0c93a' : '#aab6c5') + '">' + spell(ch, m) + '</text>';
        cols.forEach((x, j) => {
          const k = cnt(x, ch.name, m), most = Math.max(1, ...Object.values(x.n[ch.name] || {})), cx = LW + j * CW;
          g += k ? '<rect x="' + (cx + 1) + '" y="' + (y + 1) + '" width="' + (CW - 2) + '" height="' + (CH - 2) + '" rx="2.5" fill="' + (hot ? '#f0c93a' : '#4d8dff') + '" fill-opacity="' + f(0.25 + 0.75 * k / most) + '"/>' : '<circle cx="' + (cx + CW / 2) + '" cy="' + (y + CH / 2) + '" r="1.3" fill="#2f3b4d"/>';
        });
      });
      const card = el('div', 'rep-card'), mine = Object.keys(n[ch.name] || {}).length, before = avg(hist.slice(0, -1).slice(-7), (x) => Object.keys(x.n[ch.name] || {}).length), sub = el('p', 'rep-sub', mine + ' of ' + rs.length + ' notes');
      if (before !== null) sub.append(delta(mine, before, (v) => String(Math.round(v)), 1));
      card.append(el('h3', '', ch.name), sub);
      card.insertAdjacentHTML('beforeend', g + '</svg>');
      grid.append(card);
    });
    lastReport = { html: list.innerHTML, name: cur.name, key: cur.key, stage: r.stage }; // kept ('walker-report'), for the button beside Start
    save('walker-report', lastReport);
    showReport();
  }
  let lastReport = load('walker-report', null);
  // The daily check-in: one tune at one tempo (prefs.checkin = { key, stage, name }), chosen under a report of a
  // tune played in real time. Until it has been played through today, all four rounds, the Next button offers it first.
  const checkinDue = () => { const ci = prefs.checkin; return ci && isTune(ci.key) && !sessions.some((x) => x.d === today() && x.key === ci.key && x.stage === ci.stage && x.rounds >= ROUNDS) ? ci : null; };
  function checkinRow() {
    const box = $('report-ci'), lr = lastReport, ci = prefs.checkin;
    box.textContent = '';
    if (!lr || !lr.key || !isTune(lr.key) || lr.stage === 's') return;
    const mine = !!ci && ci.key === lr.key && ci.stage === lr.stage;
    box.append(el('p', 'pick-note', mine ? 'This is your daily check-in: ' + lr.name + ' at ' + lr.stage + '. The Next button offers it first each day.' : ci ? 'Your daily check-in is ' + ci.name + ' at ' + ci.stage + '.' : 'A daily check-in is the same tune at the same tempo, once a day, so the days can be compared.'));
    const b = el('button', 'pick', mine ? 'Stop using it as my check-in' : 'Make ' + lr.name + ' at ' + lr.stage + ' my daily check-in');
    b.onclick = () => { if (mine) delete prefs.checkin; else prefs.checkin = { key: lr.key, stage: lr.stage, name: lr.name }; save('walker-prefs', prefs); checkinRow(); renderHome(); };
    box.append(b);
  }
  function showReport() {
    if (!lastReport) return;
    const list = $('report-list');
    list.innerHTML = lastReport.html;
    document.querySelector('#report h2').textContent = lastReport.name;
    checkinRow();
    history.pushState({ report: 1 }, '');
    $('report').hidden = false;
    list.scrollTop = 0;
  }
  function finish() {
    const r = endRun(), m = record(r);
    say(m[0] + (whys.some(Boolean) ? ' Tap a red or orange ' + (r.ex.quiz ? 'box' : 'bar') + ' to see why.' : ''), m[1]);
    renderPrefs();
  }
  function record(r) {
    if (cur.tune) { // a tune has no medals and is never complete: its sessions are compared in the report instead
      const how = r.stage, d = log[today()] = log[today()] || {}, l = d[pkey(cur.key)] = d[pkey(cur.key)] || [];
      if (!l.includes(how)) { l.push(how); save('walker-log', log); }
      return [r.good + ' of ' + maxOf(r.ex) + ' bars.', ''];
    }
    const key = pkey(cur.key), p = progress[key] = progress[key] || {};
    p[r.stage] = Math.max(p[r.stage] || 0, r.good);
    save('walker-progress', progress);
    const pass = passOf(r.ex);
    let star = '';
    if (r.good >= pass) {
      const how = r.stage + (r.rt && cur.quiz && r.bass ? 'b' : ''), d = log[today()] = log[today()] || {}, l = d[key] = d[key] || [];
      if (!l.includes(how)) { l.push(how); save('walker-log', log); }
    }
    if (cur.quiz && cur.only && r.rt && r.good >= pass && r.bass) star = ' Played on the bass, so this one is practice. A typed pass in real time is what counts toward knowing the chord.';
    else if ((!cur.quiz || cur.only) && r.rt && r.good >= pass) {
      const id = r.ex.id, all = days[key] = dayList(days[key]), d = all[r.stage] = all[r.stage] || [], was = known(cur.key), before = todayCount(), rowWas = !!cur.prog && !cur.tune && rowDone(cur.tonic, cur.minor), wasOpen = openCount(), lvWas = levelOf([id], cur.key).lv;
      if (!d.includes(today())) { d.push(today()); save('walker-days', days); }
      const NAMES = ['', 'bronze', 'silver', 'gold'], lv = levelOf([id], cur.key).lv, mine = LEVELS.findIndex(([T]) => T === r.stage) + 1, dd = tempoDays([id], cur.key, r.stage); // mine: the medal this tempo earns
      if (r.ex.quiz) star = daysAt(['quiz'], cur.key) === NEED ? ' Day 2 of 2: the quiz is done on ' + cur.name + '.' : ' Day 1 of 2: pass it again on another day and it is done here. More passes today add nothing.';
      else if (!mine) star = ' 80 is a warm-up and earns no medal: bronze starts at 100.';
      else if (lv > lvWas) star = ' ' + NAMES[lv][0].toUpperCase() + NAMES[lv].slice(1) + ' in ' + r.ex.label + ' on ' + cur.name + '.' + (mine > lv && dd === 1 ? ' Day 1 of 2 for ' + NAMES[mine] + ' as well.' : '');
      else if (dd === 1) star = ' Day 1 of 2 for ' + NAMES[mine] + ': pass it again on another day. More passes today add nothing.';
      else star = ' You already have ' + NAMES[Math.max(lv, mine)] + ' here.';
      if (!r.ex.quiz && isReq(id) && lv < 2 && +r.stage < 120) star += ' Silver, at 120, is what completes the card.';
      const more = openCount() > wasOpen ? ' New cards are open.' : '';
      if (cur.prog && !cur.tune && !rowWas && rowDone(cur.tonic, cur.minor)) toast('The ' + keyLabel(cur.tonic, cur.minor) + ' row is finished.' + more);
      else if (!was && known(cur.key)) toast(cur.name + ' is complete.' + more);
      else if (before < DAILY && todayCount() >= DAILY) toast('That is ' + DAILY + ' passes today. Done for today: go play some music.');
    }
    return [r.good + ' of ' + maxOf(r.ex) + (r.ex.quiz ? ' points' : marks(r.ex) ? ' marks' : ' bars') + (r.good >= pass ? '. Passed ✓' + star : '. ' + pass + ' to pass.'), r.good >= pass ? '' : 'bad'];
  }

  function stop(report) { const r = endRun(); if (r) { if (report && r.ex.walk) openReport(r); say('Stopped.' + (whys.some(Boolean) ? ' Tap a red or orange ' + (cur && cur.quiz ? 'box' : 'bar') + ' to see why.' : '')); renderPrefs(); } }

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
    src.start(when); if (until !== null) src.stop(until);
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
    const bad = !input && label !== 'Connect USB';
    $('input-label').textContent = label;
    $('input').title = label;
    $('input').classList.toggle('on', !!input);
    $('input').classList.toggle('bad', bad);
    if (bad) toast(label === 'Allow the mic' ? 'Walker needs permission to use the microphone input.' : label + '.'); // the icon alone does not say why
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
    const listener = window.RP.analysis.liveListener(c.sampleRate, 0.5, dropped);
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
    $('level').style.height = Math.max(0, Math.min(100, ((db + 60) / 60) * 100)) + '%';
    $('level').style.background = level > 0.95 ? 'var(--bad)' : '';
    requestAnimationFrame(meter);
  }

  /* ---------------- wiring ---------------- */

  $('input').onclick = connect;
  $('back').onclick = () => history.back();
  // The quiz keyboard: the seven note letters where they sit on a phone keyboard, and two buttons to hold for a
  // flat or a sharp. A letter tapped while one is held is that note flattened or sharpened.
  let accidental = 0;
  $('kbd-toggle').onclick = () => {
    prefs.kbd = !prefs.kbd; save('walker-prefs', prefs); renderPrefs();
    if (run) score(run.good); else if (prefs.kbd) { $('tone-grid').hidden = true; $('scorebar').hidden = false; } // the octave tally goes with the keyboard closed
  };
  document.querySelectorAll('#kbd .mod').forEach((b) => {
    const set = (on) => { accidental = on ? +b.dataset.d : accidental === +b.dataset.d ? 0 : accidental; b.classList.toggle('held', on); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, () => set(false)));
  });
  document.querySelectorAll('#kbd .key').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('held'); setTimeout(() => b.classList.remove('held'), 120);
      if (run) heard({ t: getCtx().currentTime, midi: 36 + (NATURAL[LETTERS.indexOf(b.dataset.n)] + accidental + 12) % 12, key: true });
    });
  });
  $('quiz').onclick = () => { history.pushState({ chord: 1 }, ''); openChord(); };
  $('chord-quiz').onclick = () => { if (run || !cur || cur.quiz || cur.prog) return; history.pushState({ quiz: 1 }, ''); openChord(null, null, cur); };
  $('today-btn').onclick = openToday;
  window.addEventListener('popstate', () => { if (!$('report').hidden) $('report').hidden = true; else if (!$('fb').hidden) $('fb').hidden = true; else if (!$('today').hidden) $('today').hidden = true; else if (!$('backup').hidden) $('backup').hidden = true; else if (!$('info').hidden) $('info').hidden = true; else if (!$('picker').hidden) $('picker').hidden = true; else if (cur && cur.only) { stop(); openChord(cur.only.root, cur.only.type); } else if (cur) closeChord(); });
  $('go').onclick = () => (run ? stop(true) : start());
  $('report-btn').onclick = showReport;
  $('restart').onclick = () => { if (endRun()) { say(''); start(); } };
  $('undo').onclick = backspace;
  document.querySelectorAll('#grid-view button').forEach((b) => {
    b.onclick = () => {
      prefs.view = b.dataset.v; save('walker-prefs', prefs);
      const asBars = prefs.view === 'bars'; // (works after the run too: both pictures are already drawn)
      $('tone-grid').hidden = asBars; $('bar-grid').hidden = !asBars; viewButtons(asBars);
    };
  });
  $('show-notes').onclick = () => { if (!cur || cur.quiz) return; history.pushState({ fb: 1 }, ''); $('fb').hidden = false; fingerboards(); $('fb-body').scrollTop = 0; };
  // An example line for the picker, drawn like the bars. 'C2:1 D2:any ...': note, then what it is (a degree, the
  // half-step approach, or "any" for a free beat, which is drawn white). Bars are split by ' | '.
  function demo(text) {
    const box = el('div', 'demo');
    text.split(' | ').forEach((bar) => {
      const notes = bar.split(' '), d = el('div', 'demo-bar');
      d.style.flex = notes.length;
      notes.forEach((n) => {
        const [note, what] = n.split(':'), c = el('div', 'demo-note' + (what === 'any' ? ' any' : ''));
        c.append(el('i', '', what), el('b', '', note.slice(0, -1)), el('small', '', note.slice(-1)));
        d.append(c);
      });
      box.append(d);
    });
    return box;
  }
  // The exercise picker: a full screen of exercises, each with what it asks for and what it does not allow.
  $('exercise').onclick = $('home-ex').onclick = () => {
    const list = $('picker-list');
    list.textContent = '';
    // Required first: the exercises a chord needs two stars in before it counts as known and opens others.
    const req = (e) => isReq(e.id), shut = !extraOpen(cur && !cur.quiz ? cur.key : null), onProg = !!(cur && cur.prog), okHere = cur && cur.tune ? TUNE_OK : PROG_OK; // are the Additional ones locked here?
    const either = GATES.filter((g) => g.ids.length > 1).flatMap((g) => g.ids);
    let group = null;
    REQUIRED.map((id) => EXERCISES.find((e) => e.id === id)).filter(Boolean).concat(EXERCISES.filter((e) => !req(e))).forEach((e) => { // the Required ones in the order a card takes them
      if (group !== req(e)) {
        group = req(e);
        list.append(el('h3', 'pick-group', group ? 'Required' : 'Additional'), el('p', 'pick-note', group ? (onProg ? (cur.tune ? 'On a tune Walking, further down, is the one exercise. A tune has no medals and is never complete: each session’s report compares you with your earlier ones.' : 'Pass each of these at 120 on two different days (silver) and the progression is complete. 160 on two days is gold.') : 'Pass each of these at 120 on two different days (silver), and the chord’s own quiz, typed in real time, on two days, and the chord is complete. 160 on two days is gold.') : shut ? (cur ? 'Locked here until this card is complete.' : 'Locked until a chord is complete. They open card by card.') : 'More practice. These open nothing.'));
      }
      const off = onProg && !okHere.includes(e.id), locked = off || (shut && !openEx(e.id) && !(cur && cur.tune && TUNE_OK.includes(e.id))); // off: not played on a progression (a tune's own exercise is never locked on it)
      const b = el('button', 'pick' + (e.id === exercise().id ? ' on' : '') + (locked ? ' locked' : ''));
      // Top right: how many of the 60 chords are at gold in this exercise, and how many are started.
      const st = el('div', 'pick-stats');
      let done = 0, going = 0;
      ROOTS.forEach((_, root) => TYPES.forEach((type) => {
        const chord = root + '-' + type.id;
        if (levelOf([e.id], chord).lv === 3) done++; else if (progress[pre(e.id) + ':' + chord]) going++;
      }));
      if (done) st.append(el('b', 'done', done + ' at gold'));
      if (going) st.append(el('b', 'going', going + ' in progress'));
      if (!done && !going) st.append(el('b', '', 'not started'));
      const head = el('div', 'pick-top');
      const name = el('strong', '', e.label);
      if (either.includes(e.id)) name.append(el('small', '', 'either one counts'));
      if (locked) name.insertAdjacentHTML('beforeend', LOCK);
      head.append(name, st);
      b.append(head); // what to play is on the exercise's (i) screen
      b.onclick = () => {
        if (off) return toast(e.label + ' is not played on a progression.');
        if (locked) return toast(e.label + ' opens ' + (cur ? 'here once this card is complete' : 'on a card once it is complete') + ': each Required exercise passed at 120 on two different days' + (onProg ? '.' : ', and the chord’s quiz.'));
        prefs.exercise = e.id; save('walker-prefs', prefs); if (cur) { renderPrefs(); buildBars(); $('score').hidden = true; say(''); } renderHome(); history.back();
      };
      list.append(b);
    });
    history.pushState({ picker: 1 }, '');
    $('picker').hidden = false;
    const on = list.querySelector('.pick.on'); // open with the chosen exercise in view
    list.scrollTop = on ? on.offsetTop - list.offsetTop : 0;
  };
  $('report-close').onclick = $('today-close').onclick = $('picker-close').onclick = $('info-close').onclick = $('backup-close').onclick = $('fb-close').onclick = () => history.back();

  // Backup. Everything Walker keeps (scores, pass days, settings, the learned delay) goes into one small text file,
  // shared through the phone's share sheet or saved as a download. Importing a file replaces what is on this device.
  const KEPT = ['walker-progress', 'walker-days', 'walker-prefs', 'walker-latency', 'walker-time', 'walker-log', 'walker-legacy', 'walker-sessions', 'walker-targets'];
  const backupSay = (text, bad) => { $('backup-msg').textContent = text; $('backup-msg').className = bad ? 'bad' : ''; };
  function backupFile() {
    const data = {};
    KEPT.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) data[k] = v; });
    const now = new Date(), day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    return new File([JSON.stringify({ app: 'walker', version: 1, saved: now.toISOString(), data })], 'walker-backup-' + day + '.txt', { type: 'text/plain' });
  }
  function backupDone(how) {
    save('walker-backup', new Date().toISOString());
    backupSay(how);
    renderBackup();
  }
  function renderBackup() {
    const last = load('walker-backup', null);
    $('backup-last').textContent = last ? 'Last export from this device: ' + new Date(last).toLocaleString() + '.' : 'No export from this device yet.';
  }
  function download(file) {
    const a = el('a'), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    backupDone('Saved ' + file.name + ' to your downloads.');
  }
  $('backup-btn').onclick = () => { history.pushState({ backup: 1 }, ''); backupSay(''); renderBackup(); $('backup').hidden = false; };
  $('backup-share').onclick = async () => {
    const file = backupFile();
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) return download(file);
    try { await navigator.share({ files: [file], title: 'Walker backup' }); backupDone('Shared ' + file.name + '.'); }
    catch (e) { if (!e || e.name !== 'AbortError') download(file); }
  };
  $('backup-save').onclick = () => download(backupFile());
  $('backup-import').onclick = () => { $('backup-pick').value = ''; $('backup-pick').click(); };
  $('backup-pick').onchange = async () => {
    const file = $('backup-pick').files[0];
    if (!file) return;
    let got = null;
    try { got = JSON.parse(await file.text()); } catch (e) { /* not a backup */ }
    if (!got || got.app !== 'walker' || !got.data || typeof got.data !== 'object') return backupSay('That file is not a Walker backup.', true);
    const when = got.saved ? new Date(got.saved).toLocaleString() : 'an unknown date';
    if (!window.confirm('Replace everything on this device with the backup from ' + when + '? This cannot be undone.')) return;
    KEPT.forEach((k) => { if (typeof got.data[k] === 'string') localStorage.setItem(k, got.data[k]); else localStorage.removeItem(k); });
    location.reload();
  };
  // Start fresh: scores, stars and the days behind them go; settings and the learned latency stay.
  $('reset').onclick = () => {
    if (!window.confirm('Clear all your progress? Every score and star on this device will be erased, and the chords lock again. This cannot be undone.')) return;
    localStorage.removeItem('walker-progress'); localStorage.removeItem('walker-days'); localStorage.removeItem('walker-legacy');
    location.reload();
  };
  // The (i) button: what the home page shows, or, from a quiz, how the quiz works.
  $('info-btn').onclick = () => {
    const quiz = !!(cur && cur.quiz), ex = !!cur && !quiz; // home, a quiz, or an exercise on a chord
    history.pushState({ info: 1 }, '');
    $('info-title').textContent = quiz ? 'The quiz' : ex ? exercise().label : 'What it all means';
    $('info-list').hidden = quiz || ex; $('info-quiz').hidden = !quiz; $('info-ex').hidden = !ex;
    if (ex) {
      const e = exercise(), box = $('info-ex');
      box.textContent = '';
      box.append(el('h3', '', 'What to play'));
      if (cur.tune) box.append(el('p', '', 'This is one chorus of ' + cur.name + ': ' + BARS + ' bars, the chords written above them.' + (cur.half.some(Boolean) ? ' A bar with two chords changes on beat 3: beats 1 and 2 are notes of the first chord, beats 3 and 4 notes of the second.' : '') + ' Every beat uses the chord it is on. The chorus is ' + BARS + ' bars, a point a bar. A tune earns no medals: the report after each session is how you tell whether you are getting better at it.'));
      else if (cur.prog) box.append(el('p', '', 'On a progression every bar is on its own chord, written above the bar: ' + cur.prog.map((c) => c.name).join(', ') + ', four times over. What follows is the exercise as it is on one chord; here each bar uses the notes of its own chord.' + (e.join && !e.called ? ' The starting notes move round one step each line (1 3 5 7, then 3 5 7 1, and so on), so every chord gets every starting note.' : '')));
      box.append(el('p', '', e.play));
      if (e.demo) box.append(el('p', 'cap', e.cap || 'Example in C△7:'), demo(e.demo));
      if (e.id === 'tones' && !cur.tune) { // the sixteen bars that fill both grids: four shapes, each started on each of its notes in turn
        const dg = cur.prog ? ['1', '3', '5', '7'] : cur.degs, t = el('div', 'best');
        SHAPES.forEach(([name, sh], i) => {
          t.append(el('span', 'best-name', name));
          for (let r = 0; r < 4; r++) t.append(el('span', 'best-bar' + (i > 3 ? ' more' : ''), sh.map((_, j) => dg[sh[(j + r) % 4]]).join(' ')));
        });
        box.append(el('h3', '', 'The highest score'), el('p', '', 'The first four rows, sixteen bars, one to each bar of the run and in any order, score 100. Each row is one shape; each bar is the one before it with its first note moved to the end. The numbers are the notes of the chord' + (cur.prog ? ', each bar on its own chord. The chord does not matter to the score: a shape played again on the next chord adds almost nothing, so play sixteen different bars.' : '.')), t,
          el('p', '', 'Every note lands on every beat four times, which fills the first grid, and every move from one note to another is made three times, which fills the second. A note played a fifth time on the same beat adds nothing, so if you lose your place, start the row again. The last two rows, Turn up and Turn down, are the other eight orders the four notes can take. They earn marks too, but a run of the first four rows needs none of them.'));
      }
      box.append(el('h3', '', 'Passing'), el('p', '', 'A pass is ' + passOf(e) + ' of ' + maxOf(e) + (marks(e) ? ' marks.' : ' bars.') + ' Stepped earns nothing. Real time earns medals: bronze at 100, silver at 120 and gold at 160, each for a pass on two different days. A faster pass counts for the slower medals too.'));
      if (renderKnow()) box.append(el('h3', '', cur.name), el('p', '', renderKnow()));
    }
    $('info').hidden = false;
    $('info-list').scrollTop = $('info-quiz').scrollTop = $('info-ex').scrollTop = 0;
  };
  document.querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => {
      const pref = b.parentElement.dataset.pref;
      prefs[pref] = b.dataset.v; save('walker-prefs', prefs);
      if (pref === 'ask' && cur && cur.quiz && !cur.only) openChord(); else renderPrefs();
    };
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) stop(); });
  $('build').textContent = 'Version ' + BUILD;
  // A new version: when the app comes back on screen with its files changed on the server, load them. An installed
  // app can sit open for days, and would otherwise keep running the version it was opened with.
  const FILES = ['index.html', 'styles.css', 'app.js', 'listen.js'];
  const latest = () => Promise.all(FILES.map((f) => fetch(f, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject())))).then((t) => t.join('')).catch(() => null);
  let loaded = null;
  latest().then((t) => { loaded = t; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || run || !loaded) return;
    latest().then((t) => { if (t && t !== loaded && !run) location.reload(); });
  });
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
