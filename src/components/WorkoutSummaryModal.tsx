import React, { useState } from 'react';
import { Award, CheckCircle2, Flame, ShieldAlert, Sparkles } from 'lucide-react';
import { BODY_ISSUES } from '../data/bodyIssues';
import { getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import { summarizeSingleBioFeedback } from '../engine/autoregulation';
import { formatVolumeFunEquivalence } from '../engine/progression';
import { BioFeedback, WorkoutSessionLog } from '../types/fitness';
import { NativeDialog } from './NativeDialog';

interface WorkoutSummaryModalProps {
  open: boolean;
  mode: 'feedback' | 'report';
  completedLog: WorkoutSessionLog | null;
  onSubmitFeedback: (fb: BioFeedback) => void;
  onClose: () => void;
}

export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({
  open,
  mode,
  completedLog,
  onSubmitFeedback,
  onClose,
}) => {
  const [pump, setPump] = useState<BioFeedback['pump']>(3);
  const [jointComfort, setJointComfort] = useState<BioFeedback['jointComfort']>('great');
  const [fatigue, setFatigue] = useState<BioFeedback['fatigue']>(3);
  const [painArea, setPainArea] = useState<BioFeedback['painArea']>('');

  const trainedMuscles = React.useMemo(() => {
    if (!completedLog) return [];
    const set = new Set<string>();
    completedLog.exercises.forEach((e) => {
      const def = getExerciseById(e.exerciseId);
      set.add(MUSCLE_LABELS[def.primaryMuscle]);
    });
    return Array.from(set);
  }, [completedLog]);

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={mode === 'feedback' ? '10 秒生物反馈（RP 自调节）' : '本次训练战报卡'}
      variant="sheet"
    >
      {mode === 'feedback' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            记录本次肌肉泵感、关节状态与疲劳度，引擎将据此自动微调你下一次的推荐重量或减载保护。
          </div>

          {/* 泵感 */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 7 }}>1. 目标肌群发力与泵感</div>
            <div className="segment-control">
              {([1, 2, 3, 4] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`segment-btn ${pump === v ? 'active' : ''}`}
                  onClick={() => setPump(v)}
                >
                  {v === 1 ? '较弱' : v === 2 ? '一般' : v === 3 ? '扎实' : '极佳'}
                </button>
              ))}
            </div>
          </div>

          {/* 关节舒适度 */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 7 }}>2. 关节舒适度检查</div>
            <div className="segment-control">
              {[
                { id: 'great' as const, label: '全程无痛' },
                { id: 'mild_tight' as const, label: '轻微发紧' },
                { id: 'painful' as const, label: '明显不适' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`segment-btn ${jointComfort === opt.id ? 'active' : ''}`}
                  onClick={() => setJointComfort(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {jointComfort !== 'great' && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  哪个部位略感不适？（下次自动给出低冲击替代）
                </div>
                <div className="chip-row">
                  {BODY_ISSUES.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      className={`chip-btn ${painArea === issue.id ? 'selected' : ''}`}
                      onClick={() => setPainArea(painArea === issue.id ? '' : issue.id)}
                    >
                      {issue.name.split(' / ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 疲劳度 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              <span>3. 整体精力与疲劳度</span>
              <span className="tabular" style={{ color: 'var(--brand)' }}>{fatigue} / 5</span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={1}
              max={5}
              step={1}
              value={fatigue}
              onChange={(e) => setFatigue(Number(e.target.value) as BioFeedback['fatigue'])}
              aria-label="训练疲劳度评分"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
              <span>1 轻松游刃</span>
              <span>3 恰到好处</span>
              <span>5 非常疲惫</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() =>
              onSubmitFeedback({
                pump,
                jointComfort,
                fatigue,
                painArea: jointComfort === 'great' ? '' : painArea,
              })
            }
          >
            <CheckCircle2 size={16} />
            保存记录并生成战报卡
          </button>
        </div>
      ) : (
        completedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="card-hero" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-brand">
                  <Sparkles size={12} />
                  训练已归档
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {new Date(completedLog.date).toLocaleDateString('zh-CN')}
                </span>
              </div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>{completedLog.title}</div>
              <div className="stat-grid-3">
                <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
                  <span className="stat-val tabular">{completedLog.totalVolumeKg.toLocaleString()}</span>
                  <span className="stat-lbl">有效容量 (kg)</span>
                </div>
                <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
                  <span className="stat-val tabular">{completedLog.totalEffectiveSets}</span>
                  <span className="stat-lbl">正式有效组</span>
                </div>
                <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
                  <span className="stat-val tabular">{completedLog.durationMin}m</span>
                  <span className="stat-lbl">训练耗时</span>
                </div>
              </div>

              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 11,
                  background: 'var(--brand-soft)',
                  color: 'var(--brand)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Flame size={15} />
                {formatVolumeFunEquivalence(completedLog.totalVolumeKg)}
              </div>

              {trainedMuscles.length > 0 && (
                <div className="chip-row">
                  {trainedMuscles.map((m) => (
                    <span key={m} className="badge badge-neutral">
                      已刺激：{m}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {completedLog.prHits.length > 0 && (
              <div
                className="card"
                style={{
                  background: 'var(--amber-soft)',
                  borderColor: 'color-mix(in srgb, var(--amber) 35%, transparent)',
                  boxShadow: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 800, color: 'var(--amber)', marginBottom: 6 }}>
                  <Award size={16} />
                  恭喜打破 {completedLog.prHits.length} 项个人纪录（PR）！
                </div>
                {completedLog.prHits.map((pr) => (
                  <div key={pr.exerciseId} style={{ fontSize: 12.5, fontWeight: 600 }}>
                    {pr.exerciseName}：估算 1RM 提升至{' '}
                    <strong className="tabular">{pr.newEst1RM} kg</strong>
                    {pr.previousEst1RM > 0 ? `（原 ${pr.previousEst1RM} kg）` : '（首次记录）'}
                  </div>
                ))}
              </div>
            )}

            <div className="card" style={{ background: 'var(--bg-subtle)', boxShadow: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                <ShieldAlert size={14} style={{ color: 'var(--brand)' }} />
                本次生物反馈与自调节状态
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {summarizeSingleBioFeedback(completedLog.bioFeedback)}
              </div>
            </div>

            <button type="button" className="btn-primary" onClick={onClose}>
              收下战报，继续保持
            </button>
          </div>
        )
      )}
    </NativeDialog>
  );
};
