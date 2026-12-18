(() => {
  const player = document.querySelector("[data-salon-sound]");
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!player) return;
  if (!Audio) {
    player.hidden = true;
    return;
  }

  const key = "rica-spa-tunes";
  const profiles = [[174.61, 261.63, 220], [146.83, 220, 293.66], [196, 293.66, 246.94]];
  const length = 27;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Storage is optional. */ }
  const preferences = {
    enabled: saved ? saved.enabled !== false && saved.muted !== true && saved.volume !== 0 : !player.hasAttribute("data-sound-opt-in"),
    profile: Number.isInteger(saved?.profile) && profiles[saved.profile] ? saved.profile : Math.floor(Math.random() * profiles.length),
  };
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Use in-memory preferences. */ }
  };

  const play = player.querySelector("[data-sound-toggle]");
  const meter = player.querySelector("progress");
  const time = player.querySelector("[data-sound-time]");

  let context;
  let out;
  let firstStart;
  let nextLoop;
  let scheduler;
  let frame;
  let attempt = 0;
  let suspendTimer;
  let interactionUsed = false;
  let playing = false;

  function render() {
    play.setAttribute("aria-label", playing ? "Pause Spa Tunes" : "Play Spa Tunes");
    play.firstElementChild.className = playing ? "bi bi-pause-fill" : "bi bi-play-fill";
  }

  function fade(target) {
    if (!out) return;
    const now = context.currentTime;
    if (out.gain.cancelAndHoldAtTime) out.gain.cancelAndHoldAtTime(now);
    else {
      const gain = out.gain.value;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(gain, now);
    }
    out.gain.linearRampToValueAtTime(target, now + .26);
  }

  function schedule() {
    const now = context.currentTime;
    if (nextLoop > now + 1) return;
    const start = Math.max(nextLoop, now + .03);
    firstStart ??= start;
    profiles[preferences.profile].forEach((note, index) => {
      const begin = start + index * 9;
      for (const [harmonic, level] of [[1, .55], [2.01, .15], [3.15, .055]]) {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        tone.frequency.value = note * harmonic;
        envelope.gain.setValueAtTime(.0001, begin);
        envelope.gain.exponentialRampToValueAtTime(level, begin + .9);
        envelope.gain.exponentialRampToValueAtTime(.0001, begin + 8.8);
        tone.connect(envelope).connect(out);
        tone.start(begin);
        tone.stop(begin + 9);
      }
    });
    nextLoop = start + length;
  }

  function tick() {
    const elapsed = (context.currentTime - nextLoop) % length;
    meter.value = context.currentTime < firstStart ? 0 : (elapsed + length) % length;
    const remaining = "0:" + String(Math.ceil(length - meter.value)).padStart(2, "0");
    if (time.textContent !== remaining) time.textContent = remaining;
    frame = requestAnimationFrame(tick);
  }

  function resetTimers() {
    clearInterval(scheduler);
    cancelAnimationFrame(frame);
  }

  async function start() {
    if (!preferences.enabled || document.hidden || playing) return;
    const request = ++attempt;
    clearTimeout(suspendTimer);
    try {
      if (!context) {
        context = new Audio();
        out = context.createGain();
        out.gain.value = 0;
        out.connect(context.destination);
        nextLoop = 0;
        context.addEventListener("statechange", () => {
          if (context.state === "running" || !playing) return;
          playing = false;
          resetTimers();
          render();
        });
      }
      await context.resume();
      if (request !== attempt || !preferences.enabled || document.hidden || context.state !== "running") return;
      resetTimers();
      schedule();
      scheduler = setInterval(schedule, 450);
      playing = true;
      fade(.18);
      tick();
      render();
    } catch {
      if (request === attempt) render();
    }
  }

  function pause(immediate = false) {
    ++attempt;
    clearTimeout(suspendTimer);
    resetTimers();
    playing = false;
    if (context) {
      fade(0);
      const suspend = () => context.suspend().catch(() => {});
      if (immediate) suspend();
      else suspendTimer = setTimeout(suspend, 280);
    }
    render();
  }

  function unlock(event) {
    if (!event.isTrusted || interactionUsed || player.contains(event.target) ||
        (event.type === "keydown" && ["Tab", "Escape", "Shift", "Control", "Alt", "Meta"].includes(event.key))) return;
    interactionUsed = true;
    if (preferences.enabled && !playing) start();
  }

  play.addEventListener("click", () => {
    interactionUsed = true;
    preferences.enabled = !playing;
    save();
    if (preferences.enabled) start();
    else pause();
  });
  document.addEventListener("click", unlock);
  document.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", () => document.hidden ? pause(true) : start());
  window.addEventListener("pagehide", () => pause(true));
  window.addEventListener("pageshow", event => { if (event.persisted) start(); });

  save();
  render();
  start();
})();
