import React, { useEffect, useState } from 'react';
import { Timer, X } from 'lucide-react';
import { playRestCompleteCue } from '../plugins/audioTimer';
import { useFitness } from '../store/FitnessContext';

export const RestTimerOverlay: React.FC = () => {
  const { restTimer, adjustRestTimer, dismissRestTimer, state, showToast } = useFitness();
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!restTimer) {
      setSecondsLeft(0);
      return;
    }
    setSecondsLeft(restTimer.remainingSec);
  }, [restTimer]);

  useEffect(() => {
    if (!restTimer || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          const cfg = state.plugins.superset_timer.config;
          playRestCompleteCue({
            sound: cfg?.sound !== false,
            vibrate: cfg?.vibrate !== false,
          });
          showToast(`组间休息结束！准备开始下一组：${restTimer.label}`);
          dismissRestTimer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restTimer, secondsLeft, dismissRestTimer, showToast, state.plugins.superset_timer.config]);

  if (!restTimer || secondsLeft <= 0) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <aside className="rest-timer-bar" aria-live="polite" aria-label="组间休息倒计时">
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
        <Timer size={18} style={{ color: '#34d399', flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div className="tabular" style={{ fontSize: 17, fontWeight: 900, lineHeight: 1.1 }}>
            {formatted}
          </div>
          <div
            style={{
              fontSize: 11,
              opacity: 0.78,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            组间休息 · {restTimer.label}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          className="rest-timer-pill tabular"
          onClick={() => adjustRestTimer(-15)}
        >
          -15s
        </button>
        <button
          type="button"
          className="rest-timer-pill tabular"
          onClick={() => adjustRestTimer(15)}
        >
          +15s
        </button>
        <button
          type="button"
          className="rest-timer-pill"
          aria-label="跳过组间休息"
          onClick={dismissRestTimer}
        >
          <X size={14} />
        </button>
      </div>
    </aside>
  );
};
