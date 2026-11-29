(() => {
  const btn = document.getElementById('ambient-audio-toggle');
  const hint = document.getElementById('audio-unlock-hint');
  if (!btn) return;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    btn.hidden = true;
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const iconOff =
    '<svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M192,152a8,8,0,0,1-8-8V112a8,8,0,0,1,16,0v32A8,8,0,0,1,192,152Zm32-40v32a8,8,0,0,0,16,0V112a8,8,0,0,0-16,0Zm-64-80V224a8,8,0,0,1-12.91,6.31L77.25,176H32a16,16,0,0,1-16-16V96A16,16,0,0,1,32,80H77.25l69.84-54.31A8,8,0,0,1,160,32ZM72,96H32v64H72Zm72-47.65L88,91.91v72.18l56,43.56Z"/><line x1="200" y1="56" x2="56" y2="200" stroke="currentColor" stroke-width="16" stroke-linecap="round"/></svg>';
  const iconOn =
    '<svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M155.51,24.81a8,8,0,0,0-8.42.88L77.25,80H32A16,16,0,0,0,16,96v64a16,16,0,0,0,16,16H77.25l69.84,54.31A8,8,0,0,0,160,224V32A8,8,0,0,0,155.51,24.81ZM72,160H32V96H72Zm72,47.65L88,164.09V91.91l56-43.56ZM208,128a39.93,39.93,0,0,1-10,26.46,8,8,0,0,1-12-10.58,24,24,0,0,0,0-31.76,8,8,0,1,1,12-10.58A39.93,39.93,0,0,1,208,128Zm28.78,44.23a72,72,0,0,0,0-88.46,8,8,0,1,0-12.56,9.9,56,56,0,0,1,0,68.66,8,8,0,0,0,12.56,9.9Z"/></svg>';

  let ctx = null;
  let master = null;
  let smokeGain = null;
  let smokeFilter = null;
  let noiseBuf = null;

  let enabled = true;
  let lastT = 0;
  let lastX = 0;
  let lastY = 0;
  let idleTimer;

  const ramp = (param, val, tc) => {
    if (!ctx) return;
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(val, now, tc);
  };

  function buildSeamlessPinkNoise(ac) {
    const sr = ac.sampleRate;
    const len = sr * 2;
    const fade = Math.floor(sr * 0.1);
    const raw = new Float32Array(len + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.153852;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
      b6 = w * 0.115926;
    }
    const buf = ac.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    out.set(raw.subarray(0, len));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      out[i] = out[i] * t + raw[len + i] * (1 - t);
    }
    return buf;
  }

  function initGraph() {
    if (ctx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    noiseBuf = buildSeamlessPinkNoise(ctx);

    const ambSrc = ctx.createBufferSource();
    ambSrc.buffer = noiseBuf;
    ambSrc.loop = true;

    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass';
    ambFilter.frequency.value = 230;
    ambFilter.Q.value = 0.55;

    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.13;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.065;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 65;
    lfo.connect(lfoDepth).connect(ambFilter.frequency);
    lfo.start();

    ambSrc.connect(ambFilter).connect(ambGain).connect(master);
    ambSrc.start();

    const smokeSrc = ctx.createBufferSource();
    smokeSrc.buffer = noiseBuf;
    smokeSrc.loop = true;

    smokeFilter = ctx.createBiquadFilter();
    smokeFilter.type = 'bandpass';
    smokeFilter.frequency.value = 300;
    smokeFilter.Q.value = 1.6;

    smokeGain = ctx.createGain();
    smokeGain.gain.value = 0;

    smokeSrc.connect(smokeFilter).connect(smokeGain).connect(master);
    smokeSrc.start();
  }

  function syncUI() {
    const tip = enabled ? 'Sound On' : 'Sound Off';
    const waiting = enabled && (!ctx || ctx.state !== 'running');
    btn.setAttribute('aria-label', enabled ? 'Mute sound' : 'Enable sound');
    btn.setAttribute('aria-pressed', String(enabled));
    btn.classList.toggle('motion-safe:animate-pulse', waiting);
    if (hint) {
      hint.style.opacity = waiting ? '1' : '0';
      if (!waiting) hint.setAttribute('hidden', '');
      else hint.removeAttribute('hidden');
    }
    btn.innerHTML = `${enabled ? iconOn : iconOff}<span class="pointer-events-none absolute -bottom-7 right-0 whitespace-nowrap rounded bg-[#141413]/90 px-2 py-0.5 font-mono text-[10px] text-[var(--color-fg-muted)] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">${tip}</span>`;
  }

  const unlockEvents = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
  function detachUnlock() {
    for (const ev of unlockEvents) window.removeEventListener(ev, onUnlock, true);
  }

  async function unlockIfEnabled() {
    if (!enabled) return;
    initGraph();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (ctx && ctx.state === 'running' && enabled && master) {
      detachUnlock();
      ramp(master.gain, 1, 0.28);
      syncUI();
    }
  }

  function onUnlock() {
    void unlockIfEnabled();
  }

  for (const ev of unlockEvents) {
    window.addEventListener(ev, onUnlock, { capture: true, passive: true });
  }

  btn.addEventListener('click', async () => {
    enabled = !enabled;
    if (enabled) {
      await unlockIfEnabled();
    } else if (ctx && master) {
      ramp(master.gain, 0, 0.08);
      if (smokeGain) ramp(smokeGain.gain, 0, 0.05);
    }
    syncUI();
  });

  document.addEventListener('visibilitychange', () => {
    if (ctx && master && enabled) ramp(master.gain, document.hidden ? 0 : 1, 0.15);
  });

  if (!reducedMotion) {
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!enabled || !ctx || ctx.state !== 'running' || !smokeGain || !smokeFilter || document.hidden) return;
        const t = performance.now();
        if (!lastT) {
          lastT = t;
          lastX = e.clientX;
          lastY = e.clientY;
          return;
        }
        const dt = Math.max(t - lastT, 8);
        const speed = Math.min(Math.hypot(e.clientX - lastX, e.clientY - lastY) / dt, 2.4);
        lastT = t;
        lastX = e.clientX;
        lastY = e.clientY;

        ramp(smokeGain.gain, speed > 0.05 ? Math.min(0.14, speed * 0.06) : 0, 0.055);
        ramp(smokeFilter.frequency, 260 + (speed / 2.4) * 860, 0.06);

        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          if (smokeGain) ramp(smokeGain.gain, 0, 0.075);
        }, 85);
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!enabled || !ctx || ctx.state !== 'running' || !master || !noiseBuf || document.hidden) return;
        if (e.target?.closest?.('a, button')) return;

        const now = ctx.currentTime;

        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.frequency.setValueAtTime(105, now);
        sub.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.13, now + 0.008);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        sub.connect(subGain).connect(master);
        sub.start(now);
        sub.stop(now + 0.16);

        const puff = ctx.createBufferSource();
        puff.buffer = noiseBuf;
        const puffFlt = ctx.createBiquadFilter();
        puffFlt.type = 'bandpass';
        puffFlt.Q.value = 1.3;
        puffFlt.frequency.setValueAtTime(640, now);
        puffFlt.frequency.exponentialRampToValueAtTime(190, now + 0.24);
        const puffGain = ctx.createGain();
        puffGain.gain.setValueAtTime(0.0001, now);
        puffGain.gain.linearRampToValueAtTime(0.15, now + 0.02);
        puffGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        puff.connect(puffFlt).connect(puffGain).connect(master);
        puff.start(now, Math.random() * 0.6, 0.28);

        for (let i = 0; i < 2; i++) {
          const at = now + 0.015 + i * 0.032;
          const spark = ctx.createBufferSource();
          spark.buffer = noiseBuf;
          const sf = ctx.createBiquadFilter();
          sf.type = 'bandpass';
          sf.frequency.value = 1800 + Math.random() * 1100;
          sf.Q.value = 3.2;
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.0001, at);
          sg.gain.linearRampToValueAtTime(0.06, at + 0.004);
          sg.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
          spark.connect(sf).connect(sg).connect(master);
          spark.start(at, Math.random() * 0.8, 0.05);
        }
      },
      { passive: true }
    );
  }

  syncUI();
})();
