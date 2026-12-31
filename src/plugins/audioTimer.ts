/**
 * 使用浏览器原生 Web Audio API 合成轻快不刺耳的双音阶提示音，并按需调用 Vibration API。
 * 无需加载外部 MP3，离线 PWA 100% 可用。
 */
export function playRestCompleteCue(options: { sound?: boolean; vibrate?: boolean } = {}): void {
  const { sound = true, vibrate = true } = options;

  if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([120, 70, 160]);
    } catch {
      // 忽略桌面或权限限制
    }
  }

  if (!sound || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 清脆上扬双音

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.24);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 700);
  } catch {
    // 浏览器未解锁音频上下文时静默降级
  }
}
