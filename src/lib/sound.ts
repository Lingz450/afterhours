import { useEffect, useRef } from "react";
export function useSound(enabled: boolean) {
  const context = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void context.current?.close();
    },
    [],
  );
  return (reveal = false) => {
    if (!enabled) return;
    try {
      const ctx = (context.current ??= new AudioContext());
      if (ctx.state === "suspended") void ctx.resume();
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(reveal ? 440 : 660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(
        reveal ? 660 : 440,
        ctx.currentTime + 0.13,
      );
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.21);
    } catch {
      /* Audio is optional. */
    }
  };
}
