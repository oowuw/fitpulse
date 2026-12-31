import React, { useMemo, useState } from 'react';
import {
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BODY_ISSUE_MAP } from '../data/bodyIssues';
import { EQUIPMENT_LABELS, EXERCISES, getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import { getSmartAlternatives } from '../engine/planGenerator';
import { useFitness } from '../store/FitnessContext';
import { MuscleGroup, PlannedExercise } from '../types/fitness';
import { NativeDialog } from '../components/NativeDialog';

interface PlanViewProps {
  onOpenOnboarding: () => void;
  onStartDayAndGoToday: () => void;
}

const WEEKDAY_SHORT = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export const PlanView: React.FC<PlanViewProps> = ({
  onOpenOnboarding,
  onStartDayAndGoToday,
}) => {
  const {
    state,
    startWorkoutSession,
    swapPlanExercise,
    addExerciseToPlanDay,
    removeExerciseFromPlanDay,
    toggleDeloadWeek,
  } = useFitness();

  const [selectedDayId, setSelectedDayId] = useState<string>(state.plan.days[0]?.id ?? '');
  const [swapModal, setSwapModal] = useState<{ dayId: string; pe: PlannedExercise } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');

  const activeDay = useMemo(
    () => state.plan.days.find((d) => d.id === selectedDayId) ?? state.plan.days[0],
    [state.plan.days, selectedDayId]
  );

  const filteredLibrary = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (muscleFilter !== 'all' && ex.primaryMuscle !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.englishName.toLowerCase().includes(q) ||
        MUSCLE_LABELS[ex.primaryMuscle].includes(q)
      );
    });
  }, [searchTerm, muscleFilter]);

  return (
    <div className="responsive-split-grid">
      {/* 左栏：当前周期计划 + 周课表管理 */}
      <div className="responsive-col-stack">
        {/* 当前周期计划头部卡 */}
      <section className="card-hero" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-brand">
            第 {state.plan.weekNumber} 周 · {state.plan.days.filter((d) => !d.isRestDay).length} 练计划
          </span>
          <button
            type="button"
            className={`badge ${state.plan.isDeloadWeek ? 'badge-amber' : 'badge-neutral'}`}
            style={{ padding: '5px 9px' }}
            onClick={toggleDeloadWeek}
          >
            {state.plan.isDeloadWeek ? '减载保护周：已开启' : '切换为减载周'}
          </button>
        </div>

        <div>
          <h2 className="card-title" style={{ fontSize: 17 }}>{state.plan.name}</h2>
          <p className="card-subtitle">
            {state.profile.activeIssues.length > 0
              ? `已联动关节护盾：自动规避「${state.profile.activeIssues
                  .map((id) => BODY_ISSUE_MAP[id]?.name.split(' / ')[0])
                  .join('、')}」高风险动作`
              : '可根据目标、器械和身体变化随时 30 秒重新生成'}
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={onOpenOnboarding}>
          <Sparkles size={15} />
          30 秒向导重新定制计划（新手推荐）
        </button>
      </section>

      {/* 周课表日程切换 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {state.plan.days.map((day, idx) => {
            const active = day.id === activeDay?.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                style={{
                  minWidth: 74,
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: active ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                  background: active ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                  color: active ? 'var(--brand)' : 'var(--text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700 }}>
                  {WEEKDAY_SHORT[day.dayOfWeek] || `Day ${idx + 1}`}
                </span>
                <span style={{ fontSize: 11, opacity: 0.85 }}>
                  {day.isRestDay ? '恢复日' : `${day.exercises.length} 动作`}
                </span>
              </button>
            );
          })}
        </div>

        {activeDay && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <h3 className="card-title">{activeDay.title}</h3>
                <p className="card-subtitle">
                  {activeDay.focusLabel} · 约 {activeDay.estimatedMin} 分钟
                </p>
              </div>
              {!activeDay.isRestDay && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flexShrink: 0, color: 'var(--brand)', borderColor: 'var(--brand)' }}
                  onClick={() => {
                    startWorkoutSession(activeDay);
                    onStartDayAndGoToday();
                  }}
                >
                  <Play size={14} fill="currentColor" />
                  开练这天
                </button>
              )}
            </div>

            {activeDay.isRestDay ? (
              <div
                style={{
                  padding: '14px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                }}
              >
                今天是主动恢复日，肌群正在超量恢复中。建议前往「身体改善」做 5 分钟胸椎与髋部流动练习，也可直接从下方动作库添加轻量动作。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeDay.exercises.map((pe) => {
                  const ex = getExerciseById(pe.exerciseId);
                  const risk =
                    state.plugins.joint_shield.enabled &&
                    !!ex.riskForIssues?.some((i) => state.profile.activeIssues.includes(i));
                  return (
                    <div
                      key={pe.id}
                      className={pe.supersetGroup ? 'superset-wrapper' : ''}
                      style={{
                        padding: '10px 11px',
                        borderRadius: 12,
                        background: 'var(--bg-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {pe.supersetGroup && (
                            <span className="badge badge-amber">超级组 {pe.supersetGroup}</span>
                          )}
                          <strong style={{ fontSize: 13.5 }}>{ex.name}</strong>
                          {risk && (
                            <span className="badge badge-danger">
                              <ShieldAlert size={11} />
                              关节注意
                            </span>
                          )}
                        </div>
                        <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {pe.sets.length} 组 × {pe.sets[0]?.targetReps ?? 10}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn-ghost-sm"
                            style={{ background: 'var(--bg-surface)' }}
                            onClick={() => setSwapModal({ dayId: activeDay.id, pe })}
                          >
                            <RefreshCw size={12} />
                            替换
                          </button>
                          <button
                            type="button"
                            className="btn-ghost-sm"
                            style={{ background: 'var(--bg-surface)', color: 'var(--danger)' }}
                            aria-label={`移除动作 ${ex.name}`}
                            onClick={() => removeExerciseFromPlanDay(activeDay.id, pe.id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
      </div>

      {/* 右栏（大屏并排）：科学动作库浏览与一键添加 */}
      <div className="responsive-col-stack desktop-sticky-col">
      {/* 科学动作库浏览与添加 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title">科学动作库（带关节红绿灯）</h3>
            <p className="card-subtitle">点击 + 号可直接加入当前选中的训练日</p>
          </div>
          <span className="badge badge-neutral tabular">{filteredLibrary.length} 个动作</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 11px',
            height: 38,
            borderRadius: 11,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Search size={15} style={{ color: 'var(--text-muted)' }} />
          <input
            type="search"
            placeholder="搜索动作或肌群，如：划船、深蹲、面拉..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: 13,
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {(
            [
              ['all', '全部'],
              ['chest', '胸'],
              ['upper_back', '上背'],
              ['lats', '背阔'],
              ['rear_delts', '肩后束'],
              ['quads', '股四'],
              ['glutes', '臀'],
              ['hamstrings', '后链'],
              ['core', '核心'],
            ] as [MuscleGroup | 'all', string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip-btn ${muscleFilter === id ? 'selected' : ''}`}
              style={{ flexShrink: 0, padding: '5px 10px', fontSize: 12 }}
              onClick={() => setMuscleFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filteredLibrary.slice(0, 12).map((ex) => {
            const isRisk = !!ex.riskForIssues?.some((i) => state.profile.activeIssues.includes(i));
            const isHelpful = !!ex.helpsIssues?.some((i) => state.profile.activeIssues.includes(i));
            return (
              <div
                key={ex.id}
                style={{
                  padding: '10px 11px',
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 13 }}>{ex.name}</strong>
                    {isHelpful && (
                      <span className="badge badge-brand">
                        <ShieldCheck size={11} />
                        护体态推荐
                      </span>
                    )}
                    {isRisk && (
                      <span className="badge badge-danger">
                        <ShieldAlert size={11} />
                        关节慎选
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                  </div>
                </div>
                {activeDay && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    style={{ background: 'var(--brand-soft)', color: 'var(--brand)', flexShrink: 0 }}
                    onClick={() => addExerciseToPlanDay(activeDay.id, ex.id)}
                  >
                    <Plus size={13} />
                    加入
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
      </div>

      {/* 替换计划动作抽屉 */}
      <NativeDialog
        open={!!swapModal}
        onClose={() => setSwapModal(null)}
        title="为训练日智能替换动作"
        variant="sheet"
      >
        {swapModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              原动作：<strong>{getExerciseById(swapModal.pe.exerciseId).name}</strong>
            </div>
            {getSmartAlternatives(
              swapModal.pe.exerciseId,
              state.profile.activeIssues,
              state.profile.scene
            ).map(({ exercise, matchTag, isJointSafe }) => (
              <button
                key={exercise.id}
                type="button"
                onClick={() => {
                  swapPlanExercise(swapModal.dayId, swapModal.pe.id, exercise.id);
                  setSwapModal(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{exercise.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {MUSCLE_LABELS[exercise.primaryMuscle]} · {EQUIPMENT_LABELS[exercise.equipment]}
                  </div>
                </div>
                <span className={`badge ${isJointSafe ? 'badge-brand' : 'badge-amber'}`}>
                  {matchTag}
                </span>
              </button>
            ))}
          </div>
        )}
      </NativeDialog>
    </div>
  );
};
