import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, SkipForward, Wind } from 'lucide-react';
import { BODY_ISSUE_MAP, BODY_ISSUES } from '../data/bodyIssues';
import { playRestCompleteCue } from '../plugins/audioTimer';
import { useFitness } from '../store/FitnessContext';
import { BodyIssueId, RehabExerciseStep } from '../types/fitness';
import { NativeDialog } from './NativeDialog';

interface QuickRehabPlayerProps {
  open: boolean;
  onClose: () => void;
  initialIssueId?: BodyIssueId;
  initialPhase?: 'all' | 'activate' | 'daily_flow' | 'recover';
}

export const QuickRehabPlayer: React.FC<QuickRehabPlayerProps> = ({
  open,
  onClose,
  initialIssueId,
  initialPhase = 'all',
}) => {
  const { state, recordRehabCompletedToday } = useFitness();
  const [phase, setPhase] = useState<'all' | 'activate' | 'daily_flow' | 'recover'>(initialPhase);
  const [stepIdx, setStepIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45);

  const steps: (RehabExerciseStep & { issueName: string })[] = useMemo(() => {
    const targetIds = initialIssueId
      ? [initialIssueId]
      : state.profile.activeIssues.length > 0
        ? state.profile.activeIssues
        : [BODY_ISSUES[0].id];

    const list: (RehabExerciseStep & { issueName: string })[] = [];
    for (const id of targetIds) {
      const def = BODY_ISSUE_MAP[id];
      if (!def) continue;
      def.protocols.forEach((p) => {
        if (phase === 'all' || p.phase === phase) {
          list.push({ ...p, issueName: def.name });
        }
      });
    }
    if (list.length === 0) {
      const fallback = BODY_ISSUE_MAP[targetIds[0]] ?? BODY_ISSUES[0];
      return fallback.protocols.map((p) => ({ ...p, issueName: fallback.name }));
    }
    return list;
  }, [initialIssueId, state.profile.activeIssues, phase]);

  const current = steps[Math.min(stepIdx, steps.length - 1)];

  useEffect(() => {
    if (open) {
      setPhase(initialPhase);
      setStepIdx(0);
      setRunning(false);
    }
  }, [open, initialPhase, initialIssueId]);

  useEffect(() => {
    if (current) {
      setSecondsLeft(current.durationSec);
      setRunning(false);
    }
  }, [current]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playRestCompleteCue({ sound: true, vibrate: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft]);

  const phaseLabels: Record<typeof phase, string> = {
    all: '完整 5 分钟',
    activate: 'Activate 练前激活',
    daily_flow: 'Daily 日常流',
    recover: 'Recover 练后放松',
  };

  if (!current) return null;

  return (
    <NativeDialog open={open} onClose={onClose} title="GOWOD 三段式微矫正跟练" variant="sheet">
      <div className="segment-control">
        {(['all', 'activate', 'daily_flow', 'recover'] as const).map((p) => (
          <button
            key={p}
            type="button"
            className={`segment-btn ${phase === p ? 'active' : ''}`}
            style={{ fontSize: 11 }}
            onClick={() => {
              setPhase(p);
              setStepIdx(0);
            }}
          >
            {phaseLabels[p]}
          </button>
        ))}
      </div>

      <div
        className="card-hero"
        style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', textAlign: 'center' }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="badge badge-brand">
            第 {stepIdx + 1} / {steps.length} 步
          </span>
          <span className="badge badge-neutral">针对：{current.issueName}</span>
        </div>

        <div style={{ fontSize: 18, fontWeight: 900 }}>{current.name}</div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{current.repsLabel}</div>

        <div
          className="tabular"
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: secondsLeft === 0 ? 'var(--brand)' : 'var(--text-primary)',
            letterSpacing: '-0.03em',
          }}
        >
          {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
        </div>

        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <button
            type="button"
            className="btn-secondary"
            aria-label="重置当前步骤计时"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(current.durationSec);
            }}
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? '暂停计时' : secondsLeft === 0 ? '已完成本步' : '开始计时跟练'}
          </button>
          {stepIdx < steps.length - 1 && (
            <button
              type="button"
              className="btn-secondary"
              aria-label="下一矫正动作"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
            >
              <SkipForward size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ background: 'var(--bg-subtle)', boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: 'var(--brand)' }}>
          <Wind size={15} />
          呼吸节律要领
        </div>
        <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>{current.breathCue}</div>
        <div className="divider" />
        <div style={{ fontSize: 12.5, fontWeight: 700 }}>动作执行细节</div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {current.formCue}
        </div>
      </div>

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          recordRehabCompletedToday();
          onClose();
        }}
      >
        <CheckCircle2 size={16} />
        完成本次微矫正并打卡
      </button>
    </NativeDialog>
  );
};
