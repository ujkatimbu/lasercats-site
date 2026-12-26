/* The recorded sounds: three pieces of music and the lasers, all in one small file. If it is not there, the game plays its own synthesised ones.
   LC_SOUND(): fetch() early, init(ac, out) once there is a tap, mood({want, rate, cut}) every frame, play(name) for a single sound. */
window.LC_SOUND = () => {
  const SETS = [{file: 'assets/sound-neon.mp3', bpm: {duo: 128, mega: 105}, vol: {l1: .66, l2: .66, miss: .8}, at: {main: [0, 64], duo: [64.47, 22.5], mega: [87.44, 9.14286], l1: [97.0528, 0.3], l2: [97.4728, 0.3], miss: [97.8928, 0.42], charge: [98.4328, 0.77], blast: [99.3228, 3.5], w1: [102.9428, 0.67], w2: [103.7328, 0.56]}}];
  let SET = SETS[0], AT = SET.at;
  let ac = null, out = null, raw = null, asked = false, buf = null, lead = 0, T = {}, now = 'off', last = -1;
  function fetchIt() { if (asked) return; asked = true; const get = i => i < SETS.length && fetch(SETS[i].file).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { SET = SETS[i]; AT = SET.at; raw = b; decode() }).catch(() => get(i + 1)); get(0) }
  function decode() { if (!ac || !raw) return; const r = raw; raw = null; ac.decodeAudioData(r).then(b => { /* some decoders put a few milliseconds of nothing in front */ const d = b.getChannelData(0), n = Math.floor(b.sampleRate * .2); let i = 0; while (i < n && Math.abs(d[i]) < .02) i++; lead = i < n ? Math.max(0, i / b.sampleRate - .003) : 0; buf = b }).catch(() => {}) }
  const init = (a, o) => { ac = a; out = o; fetchIt(); decode() };
  /* a parameter is only told once where to go */
  const to = (p, v, tc) => { if (Math.abs((p.want ?? 1e9) - v) < Math.abs(v) * .012 + 1e-4) return; p.want = v; p.setTargetAtTime(v, ac.currentTime, tc) };
  function start(name, vol) { stop(name, .02); const [s, l] = AT[name], n = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime + .01; n.buffer = buf; n.loop = true; n.loopStart = s + lead + .12; n.loopEnd = s + lead + .12 + l; f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = 20000; f.frequency.want = 20000; g.gain.value = vol; g.gain.want = vol; n.playbackRate.want = 1; n.connect(f).connect(g).connect(out); n.start(t, s + lead); return T[name] = {n, g, f} }
  function stop(name, tc) { const t = T[name]; if (!t) return; delete T[name]; t.g.gain.cancelScheduledValues(ac.currentTime); t.g.gain.setTargetAtTime(0, ac.currentTime, tc); t.n.stop(ac.currentTime + tc * 6) }
  /* off, dive (heard through a wall), main, duo, charge (the tape is held), mega, hush (paused or lost) */
  function mood(o) {
    if (!buf || !ac) return false; const w = o.want, was = now, hit = w !== was; now = w;
    if (w === 'off') { stop('main', .25); stop('duo', .2); stop('mega', .2); return true }
    if (!T.main || o.fresh) start('main', w === 'dive' ? .001 : .9); const m = T.main;
    if (w === 'duo' && !T.duo) start('duo', 1); if (w === 'mega' && hit) start('mega', 1.05); if (w !== 'duo' && w !== 'hush' && T.duo) stop('duo', w === 'main' ? .28 : .06); if (w !== 'mega' && w !== 'hush' && T.mega) stop('mega', .14);
    const solo = T.duo || T.mega, v = {dive: .75, main: .9, duo: 0, charge: .0, mega: 0, hush: solo ? 0 : .34}[w], tc = {dive: .5, main: .16, duo: .03, charge: .22, mega: .02, hush: .2}[w];
    to(m.g.gain, v, tc); to(m.f.frequency, w === 'charge' ? 260 : w === 'hush' ? 700 : o.cut || 20000, w === 'main' ? .3 : .16); to(m.n.playbackRate, w === 'charge' ? .42 : o.rate || 1, w === 'charge' ? .28 : .25); if (solo) to(solo.f.frequency, w === 'hush' ? 700 : 20000, .15); if (solo) to(solo.g.gain, w === 'hush' ? .4 : 1, .1); return true;
  }
  function play(name, {rate = 1, gain = 1, pan = 0, at = 0} = {}) { if (!buf || !ac || !AT[name]) return false; const [s, d] = AT[name], n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at; n.buffer = buf; n.playbackRate.value = rate; g.gain.value = gain * (SET.vol[name] || 1); let e = n.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; e = e.connect(p) } e.connect(out); n.start(t, s + lead, d); return true }
  /* two hits that are brothers take turns */
  const laser = () => last = last === 0 ? 1 : 0;
  return {fetch: fetchIt, init, mood, play, laser, get ready() { return !!buf }, get bpm() { return SET.bpm }, get now() { return now }, get T() { return T }};
};
