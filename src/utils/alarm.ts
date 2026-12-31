/**
 * Plays a gentle two-tone transit chime using the Web Audio API
 * and triggers device vibration when supported.
 */
export function triggerTramAlarm(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([220, 120, 220, 120, 360]);
    }
  } catch {
    // ignore
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    // Classic European railway chime (two-note warm bell)
    playTone(587.33, now, 0.35);       // D5
    playTone(440.0, now + 0.32, 0.55); // A4

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // ignore audio restrictions
  }
}

export function requestBrowserNotification(title: string, body: string): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'granted') {
    const options = { body, icon: './pwa-192x192.png' };
    // Chrome en Android solo admite notificaciones a través del service worker.
    navigator.serviceWorker
      ?.getRegistration()
      .then((reg) => (reg ? reg.showNotification(title, options) : void new Notification(title, options)))
      .catch(() => {});
  }
}
