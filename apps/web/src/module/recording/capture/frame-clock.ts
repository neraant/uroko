/** Ticks from a Worker, because the browser slows down the timers of a hidden tab. */
export function startFrameClock(framesPerSecond: number, onTick: () => void): () => void {
  const source = `
    let isHandled = true;
    onmessage = () => { isHandled = true; };
    setInterval(() => {
      if (!isHandled) return;
      isHandled = false;
      postMessage(null);
    }, ${1000 / framesPerSecond});
  `;
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  worker.onmessage = () => {
    onTick();
    worker.postMessage(null);
  };

  return () => {
    worker.terminate();
    URL.revokeObjectURL(url);
  };
}
