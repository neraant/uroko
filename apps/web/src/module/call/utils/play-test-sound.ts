const NOTES_HZ = [523.25, 659.25, 783.99];
const NOTE_SECONDS = 0.35;

export async function playTestSound(speakerId: string | undefined): Promise<void> {
  const context = new AudioContext();
  try {
    await context.resume();
    const output = context.createMediaStreamDestination();
    const audio = new Audio();
    audio.srcObject = output.stream;
    if (speakerId !== undefined) {
      await audio.setSinkId(speakerId);
    }
    await audio.play();
    await playNotes(context, output);
    audio.pause();
  } finally {
    await context.close();
  }
}

function playNotes(context: AudioContext, output: AudioNode): Promise<void> {
  return new Promise((resolve) => {
    NOTES_HZ.forEach((frequency, index) => {
      const startsAt = context.currentTime + 0.1 + index * NOTE_SECONDS;
      const endsAt = startsAt + NOTE_SECONDS;
      const oscillator = new OscillatorNode(context, { frequency });
      const volume = new GainNode(context, { gain: 0 });
      volume.gain.setValueAtTime(0, startsAt);
      volume.gain.linearRampToValueAtTime(0.3, startsAt + 0.03);
      volume.gain.linearRampToValueAtTime(0, endsAt);
      oscillator.connect(volume).connect(output);
      oscillator.start(startsAt);
      oscillator.stop(endsAt);
      if (index === NOTES_HZ.length - 1) {
        oscillator.onended = () => resolve();
      }
    });
  });
}
