import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { BODY_ISSUES } from '../data/bodyIssues';
import { useFitness } from '../store/FitnessContext';
import {
  BodyIssueId,
  ExperienceLevel,
  FitnessGoal,
  GymScene,
  UserProfile,
} from '../types/fitness';
import { NativeDialog } from './NativeDialog';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

const GOALS: { id: FitnessGoal; title: string; desc: string }[] = [
  { id: 'posture_rehab', title: '改善体态与身体酸痛', desc: '缓解圆肩腰酸，循序建立无痛肌力' },
  { id: 'fat_loss', title: '减脂塑形提代谢', desc: '中次数组合 + 超级组提高单位耗能' },
  { id: 'hypertrophy', title: '科学增肌与线条雕刻', desc: '分化容量均衡 + RIR 渐进超负荷' },
  { id: 'strength', title: '提升三大项力量水平', desc: '低次大重量周期 + 1RM 段位冲刺' },
];

const SCENES: { id: GymScene; title: string; desc: string }[] = [
  { id: 'home_bodyweight', title: '居家徒手 / 弹力带', desc: '零门槛随时开练，护关节首选' },
  { id: 'home_dumbbell', title: '居家一对可调哑铃', desc: '兼顾空间与力量进阶的黄金配置' },
  { id: 'commercial_gym', title: '商业健身房全器械', desc: '杠铃/龙门架/哑铃全面覆盖' },
];

const LEVELS: { id: ExperienceLevel; title: string; desc: string }[] = [
  { id: 'beginner', title: '健身新手（0–6个月）', desc: '自动精简组数、重点打好动作模式' },
  { id: 'intermediate', title: '规律锻炼（6个月–2年）', desc: '上下肢/推拉分化 + 渐进超负荷' },
  { id: 'advanced', title: '长期老手（2年以上）', desc: '更高有效容量 + 超级组/自调节' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ open, onClose }) => {
  const { state, applyOnboardingProfile } = useFitness();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<UserProfile>(state.profile);

  React.useEffect(() => {
    if (open) {
      setDraft(state.profile);
      setStep(1);
    }
  }, [open, state.profile]);

  const toggleIssue = (id: BodyIssueId) => {
    setDraft((prev) => ({
      ...prev,
      activeIssues: prev.activeIssues.includes(id)
        ? prev.activeIssues.filter((item) => item !== id)
        : [...prev.activeIssues, id],
    }));
  };

  const handleFinish = () => {
    applyOnboardingProfile(draft);
    onClose();
  };

  return (
    <NativeDialog open={open} onClose={onClose} title={`30 秒定制科学计划（${step}/4）`} variant="sheet">
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(step / 4) * 100}%` }} />
      </div>

      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>1. 你当前最想优先达成什么目标？</div>
          {GOALS.map((g) => {
            const active = draft.goal === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setDraft((p) => ({ ...p, goal: g.id }))}
                style={{
                  textAlign: 'left',
                  padding: '12px 13px',
                  borderRadius: 14,
                  border: active ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                  background: active ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{g.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{g.desc}</div>
                </div>
                {active && <Check size={18} style={{ color: 'var(--brand)', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>2. 训练场景与基础经验</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {SCENES.map((s) => {
              const active = draft.scene === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, scene: s.id }))}
                  style={{
                    textAlign: 'left',
                    padding: '11px 13px',
                    borderRadius: 13,
                    border: active ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{s.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>{s.desc}</div>
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>训练经验</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {LEVELS.map((l) => {
              const active = draft.experience === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, experience: l.id }))}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: active ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{l.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{l.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>3. 每周可投入频次与基础信息</div>
          <div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
              每周训练天数：<strong className="tabular">{draft.daysPerWeek} 天 / 周</strong>
            </div>
            <div className="chip-row">
              {[2, 3, 4, 5].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip-btn tabular ${draft.daysPerWeek === d ? 'selected' : ''}`}
                  onClick={() => setDraft((p) => ({ ...p, daysPerWeek: d }))}
                >
                  每周 {d} 练
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
              单次训练预算时长：<strong className="tabular">{draft.sessionMinutes} 分钟</strong>
            </div>
            <div className="chip-row">
              {[25, 35, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip-btn tabular ${draft.sessionMinutes === m ? 'selected' : ''}`}
                  onClick={() => setDraft((p) => ({ ...p, sessionMinutes: m }))}
                >
                  {m} 分钟
                </button>
              ))}
            </div>
          </div>

          <div className="stat-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)' }}>称呼</span>
              <input
                type="text"
                className="num-input"
                style={{ textAlign: 'left', padding: '0 10px', height: 38 }}
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)' }}>当前体重 (kg)</span>
              <input
                type="number"
                className="num-input tabular"
                style={{ height: 38 }}
                min={35}
                max={160}
                value={draft.bodyWeightKg}
                onChange={(e) => setDraft((p) => ({ ...p, bodyWeightKg: Number(e.target.value) || 65 }))}
              />
            </label>
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700 }}>
            <ShieldCheck size={17} style={{ color: 'var(--brand)' }} />
            4. 勾选你想持续改善的身体问题（可多选 / 跳过）
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            系统将自动规避高风险动作、替换为低冲击安全动作，并在每次训练自动挂载 5 分钟激活与拉伸处方。
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {BODY_ISSUES.map((issue) => {
              const picked = draft.activeIssues.includes(issue.id);
              return (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => toggleIssue(issue.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 13,
                    border: picked ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                    background: picked ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{issue.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>{issue.subtitle}</div>
                  </div>
                  {picked && <Check size={17} style={{ color: 'var(--brand)', flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        {step > 1 && (
          <button type="button" className="btn-secondary" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft size={15} />
            上一步
          </button>
        )}
        {step < 4 ? (
          <button type="button" className="btn-primary" onClick={() => setStep((s) => s + 1)}>
            下一步
            <ArrowRight size={15} />
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={handleFinish}>
            <Sparkles size={16} />
            立即生成我的专属计划
          </button>
        )}
      </div>
    </NativeDialog>
  );
};
