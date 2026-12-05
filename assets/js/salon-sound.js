(() => {
  const player = document.querySelector("[data-salon-sound]");
  const button = player.querySelector("[data-sound-toggle]");
  const meter = player.querySelector("progress");
  const timeLabel = player.querySelector("[data-sound-time]");
  const tracks = [
    { seconds: 24, notes: [174.61, 261.63, 220] },
    { seconds: 28, notes: [146.83, 220, 293.66] },
    { seconds: 32, notes: [196, 293.66, 246.94] }
  ];
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { player.hidden = true; return; }

  let context;
  let track = tracks[Math.floor(Math.random() * tracks.length)];
  let startedAt = 0;
  let frame = 0;

  function display(playing, elapsed) {
    button.setAttribute("aria-label", playing ? "Pause spa sounds" : "Play spa sounds");
    button.firstElementChild.className = playing ? "bi bi-pause-fill" : "bi bi-play-fill";
    meter.max = track.seconds;
    meter.value = elapsed;
    const left = Math.ceil(Math.max(0, track.seconds - elapsed));
    timeLabel.textContent = "0:" + String(left).padStart(2, "0");
  }

  function schedule() {
    const out = context.createGain();
    out.gain.value = .11;
    out.connect(context.destination);
    startedAt = context.currentTime;
    for (let i = 0; i < track.notes.length; i++) {
      const begin = startedAt + i * (track.seconds - 7) / track.notes.length;
      for (const [harmonic, level] of [[1, .55], [2.01, .15], [3.15, .055]]) {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        tone.type = "sine";
        tone.frequency.value = track.notes[i] * harmonic;
        envelope.gain.setValueAtTime(.001, begin);
        envelope.gain.exponentialRampToValueAtTime(level, begin + .7);
        envelope.gain.exponentialRampToValueAtTime(.001, begin + 7);
        tone.connect(envelope);
        envelope.connect(out);
        tone.start(begin);
        tone.stop(begin + 7.1);
      }
    }
  }

  function tick() {
    const elapsed = context.currentTime - startedAt;
    if (elapsed >= track.seconds) {
      context.close();
      context = undefined;
      display(false, 0);
      return;
    }
    display(true, elapsed);
    frame = requestAnimationFrame(tick);
  }

  button.addEventListener("click", async () => {
    try {
      if (context?.state === "running") {
        await context.suspend();
        cancelAnimationFrame(frame);
        display(false, context.currentTime - startedAt);
        return;
      }
      if (!context) {
        context = new Audio();
        schedule();
      }
      await context.resume();
      cancelAnimationFrame(frame);
      tick();
    } catch {
      if (context && context.state !== "closed") context.close();
      context = undefined;
      display(false, 0);
    }
  });
  window.addEventListener("pagehide", () => {
    if (context && context.state !== "closed") context.close();
    context = undefined;
    cancelAnimationFrame(frame);
    display(false, 0);
  });
  display(false, 0);
})();
