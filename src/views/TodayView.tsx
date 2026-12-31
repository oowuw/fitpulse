import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Link2,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { BODY_ISSUE_MAP } from '../data/bodyIssues';
import { EQUIPMENT_LABELS, EXERCISES, getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import { evaluateMesocycleFeedback, getExerciseOverloadSuggestion } from '../engine/autoregulation';
import { getSmartAlternatives } from '../engine/planGenerator';
import { getLastExerciseSets } from '../engine/progression';
import { useFitness } from '../store/FitnessContext';
import { BioFeedback, PlannedExercise, WorkoutSessionLog } from '../types/fitness';
import { MuscleBodyMap } from '../components/MuscleBodyMap';
import { NativeDialog } from '../components/NativeDialog';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { WorkoutSummaryModal } from '../components/WorkoutSummaryModal';

interface TodayViewProps {
  onOpenOnboarding: () => void;
  onOpenRehabPlayer: (phase?: 'all' | 'activate' | 'daily_flow' | 'recover') => void;
  onJumpToTab: (tab: 'plan' | 'rehab' | 'progress') => void;
}

const TAG_NAMES: Record<string, string> = {
  N: '正式组',
  W: '热身组（不计容量）',
  D: '递减组',
  F: '力竭组',
};

export const TodayView: React.FC<TodayViewProps> = ({
  onOpenOnboarding,
  onOpenRehabPlayer,
  onJumpToTab,
}) => {
  const {
    state,
    recoveryMap,
    activeSessionDay,
    sessionStartedAt,
    startWorkoutSession,
    startFreshMuscleSession,
    cancelWorkoutSession,
    updateSessionSet,
    cycleSetTag,
    addSetToExercise,
    removeSetFromExercise,
    injectWarmupSets,
    swapSessionExercise,
    toggleSupersetWithNext,
    addExerciseToSession,
    finishWorkoutSession,
    triggerRestTimer,
    showToast,
  } = useFitness();

  const [elapsedMin, setElapsedMin] = useState(0);
  const [expandedCuesId, setExpandedCuesId] = useState<string | null>(null);
  const [plateTarget, setPlateTarget] = useState<{ plannedExId: string; weight: number } | null>(null);
  const [swapTarget, setSwapTarget] = useState<PlannedExercise | null>(null);
  const [addExOpen, setAddExOpen] = useState(false);

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryMode, setSummaryMode] = useState<'feedback' | 'report'>('feedback');
  const [finishedLog, setFinishedLog] = useState<WorkoutSessionLog | null>(null);

  useEffect(() => {
    if (!activeSessionDay || !sessionStartedAt) {
      setElapsedMin(0);
      return;
    }
    const tick = () => setElapsedMin(Math.floor((Date.now() - sessionStartedAt) / 60000));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [activeSessionDay, sessionStartedAt]);

  // 匹配今日默认课表
  const todayDow = new Date().getDay() === 0 ? 7 : new Date().getDay();
  const todayPlan = useMemo(() => {
    return (
      state.plan.days.find((d) => d.dayOfWeek === todayDow) ??
      state.plan.days.find((d) => !d.isRestDay) ??
      state.plan.days[0]
    );
  }, [state.plan.days, todayDow]);

  const cycleAdvice = useMemo(() => evaluateMesocycleFeedback(state.logs), [state.logs]);

  // 当前会话实时统计
  const liveStats = useMemo(() => {
    if (!activeSessionDay) return { totalSets: 0, doneSets: 0, liveVolume: 0 };
    let totalSets = 0;
    let doneSets = 0;
    let liveVolume = 0;
    activeSessionDay.exercises.forEach((ex) => {
      const def = getExerciseById(ex.exerciseId);
      ex.sets.forEach((s) => {
        totalSets += 1;
        if (s.completed) {
          doneSets += 1;
          if (s.tag !== 'W') {
            const load = def.isBodyweight ? state.profile.bodyWeightKg * 0.45 : s.weight;
            liveVolume += Math.round(load * s.reps);
          }
        }
      });
    });
    return { totalSets, doneSets, liveVolume };
  }, [activeSessionDay, state.profile.bodyWeightKg]);

  const handleCompleteSetToggle = (exIndex: number, ex: PlannedExercise, setId: string, currentlyDone: boolean) => {
    const nextDone = !currentlyDone;
    updateSessionSet(ex.id, setId, { completed: nextDone });

    if (nextDone && state.plugins.superset_timer.enabled) {
      const def = getExerciseById(ex.exerciseId);
      const nextEx = activeSessionDay?.exercises[exIndex + 1];
      // 若为超级组且下一个动作同属该超级组，提示直接衔接下一动作，不弹长休息
      if (ex.supersetGroup && nextEx && nextEx.supersetGroup === ex.supersetGroup) {
        const nextDef = getExerciseById(nextEx.exerciseId);
        showToast(`超级组 ${ex.supersetGroup}：请立即衔接「${nextDef.name}」`);
      } else {
        triggerRestTimer(ex.restSec, def.name);
      }
    }
  };

  const handleStartFinish = () => {
    if (liveStats.doneSets === 0) {
      showToast('请至少勾选完成 1 组再结束结算哦');
      return;
    }
    setSummaryMode('feedback');
    setSummaryOpen(true);
  };

  const handleSubmitFeedback = (fb: BioFeedback) => {
    const log = finishWorkoutSession(fb);
    if (log) {
      setFinishedLog(log);
      setSummaryMode('report');
    } else {
      setSummaryOpen(false);
    }
  };

  // ==================== 状态 A：实时训练记录台 ====================
  if (activeSessionDay) {
    const progressPct = liveStats.totalSets > 0 ? Math.round((liveStats.doneSets / liveStats.totalSets) * 100) : 0;

    return (
      <div className="responsive-split-grid">
        <div className="responsive-col-stack">
        {/* 实时训练顶部状态条 */}
        <section className="card-hero" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-brand">
              <Flame size={12} />
              训练进行中 · {elapsedMin} 分钟
            </span>
            <button
              type="button"
              className="btn-ghost-sm"
              style={{ color: 'var(--danger)' }}
              onClick={cancelWorkoutSession}
            >
              放弃本次
            </button>
          </div>

          <div>
            <h2 className="card-title" style={{ fontSize: 17 }}>{activeSessionDay.title}</h2>
            <p className="card-subtitle">
              点击组号可切 <strong style={{ color: 'var(--info)' }}>W热身</strong>/N正式/
              <strong style={{ color: 'var(--amber)' }}>D递减</strong>/
              <strong style={{ color: 'var(--danger)' }}>F力竭</strong>；勾选完成自动触发组间计时
            </p>
          </div>

          <div className="stat-grid-3">
            <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
              <span className="stat-val tabular">{liveStats.doneSets}/{liveStats.totalSets}</span>
              <span className="stat-lbl">已完成组数</span>
            </div>
            <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
              <span className="stat-val tabular">{liveStats.liveVolume.toLocaleString()}</span>
              <span className="stat-lbl">有效容量 (kg)</span>
            </div>
            <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
              <span className="stat-val tabular">{progressPct}%</span>
              <span className="stat-lbl">完成进度</span>
            </div>
          </div>

          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </section>

        {/* 动作列表卡片 */}
        {activeSessionDay.exercises.map((pe, exIdx) => {
          const def = getExerciseById(pe.exerciseId);
          const lastSets = getLastExerciseSets(pe.exerciseId, state.logs);
          const overload = getExerciseOverloadSuggestion(
            pe.exerciseId,
            state.logs,
            state.plugins.autoregulation.enabled
          );
          const matchedRiskIssues = state.plugins.joint_shield.enabled
            ? (def.riskForIssues ?? []).filter((id) => state.profile.activeIssues.includes(id))
            : [];
          const hasNext = exIdx < activeSessionDay.exercises.length - 1;
          const isSupersetLinkedNext =
            hasNext &&
            !!pe.supersetGroup &&
            activeSessionDay.exercises[exIdx + 1].supersetGroup === pe.supersetGroup;
          const isCueExpanded = expandedCuesId === pe.id;

          return (
            <article
              key={pe.id}
              className={`card ${pe.supersetGroup ? 'superset-wrapper' : ''}`}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              {/* 动作头部 */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {pe.supersetGroup && (
                      <span className="badge badge-amber">超级组 {pe.supersetGroup}</span>
                    )}
                    <strong style={{ fontSize: 15 }}>{def.name}</strong>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {MUSCLE_LABELS[def.primaryMuscle]} · {EQUIPMENT_LABELS[def.equipment]} · 建议组休 {pe.restSec}s
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => setExpandedCuesId(isCueExpanded ? null : pe.id)}
                >
                  要领
                  {isCueExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>

              {/* 关节风险护盾预警 */}
              {matchedRiskIssues.length > 0 && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 11,
                    background: 'var(--danger-soft)',
                    color: 'var(--danger)',
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldAlert size={15} style={{ flexShrink: 0 }} />
                    <span>
                      关节护盾预警：可能刺激你的「
                      {matchedRiskIssues.map((id) => BODY_ISSUE_MAP[id]?.name.split(' / ')[0]).join('、')}」
                    </span>
                  </div>
                  <button
                    type="button"
                    className="badge badge-danger"
                    style={{ border: '1px solid currentColor', padding: '4px 8px' }}
                    onClick={() => setSwapTarget(pe)}
                  >
                    一键安全替换
                  </button>
                </div>
              )}

              {/* 已智能替换提示 */}
              {pe.swappedReason && matchedRiskIssues.length === 0 && (
                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--brand)',
                    background: 'var(--brand-soft)',
                    padding: '6px 9px',
                    borderRadius: 9,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <ShieldCheck size={13} />
                  {pe.swappedReason}
                </div>
              )}

              {/* 渐进超负荷插件建议 */}
              {overload && (
                <div
                  style={{
                    fontSize: 11.5,
                    padding: '6px 9px',
                    borderRadius: 9,
                    background: overload.action === 'deload' ? 'var(--amber-soft)' : 'var(--info-soft)',
                    color: overload.action === 'deload' ? 'var(--amber)' : 'var(--info)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Zap size={13} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>{overload.badge}</strong>：{overload.detail}
                  </span>
                </div>
              )}

              {/* 展开动作要领 */}
              {isCueExpanded && (
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    background: 'var(--bg-subtle)',
                    padding: '8px 10px 8px 24px',
                    borderRadius: 10,
                  }}
                >
                  {def.cues.map((cue, idx) => (
                    <li key={idx}>{cue}</li>
                  ))}
                </ul>
              )}

              {/* 专业工具条：热身组 / 配重片 / 换动作 / 超级组 */}
              <div className="chip-row">
                {state.plugins.warmup_generator.enabled && !def.isBodyweight && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => injectWarmupSets(pe.id)}
                  >
                    <Flame size={12} style={{ color: 'var(--info)' }} />
                    一键热身组
                  </button>
                )}
                {state.plugins.plate_calculator.enabled && !def.isBodyweight && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() =>
                      setPlateTarget({
                        plannedExId: pe.id,
                        weight: pe.sets.find((s) => s.tag !== 'W')?.weight || 60,
                      })
                    }
                  >
                    <Calculator size={12} style={{ color: 'var(--brand)' }} />
                    配重片计算
                  </button>
                )}
                <button type="button" className="btn-ghost-sm" onClick={() => setSwapTarget(pe)}>
                  <RefreshCw size={12} />
                  器械被占/换动作
                </button>
                {state.plugins.superset_timer.enabled && hasNext && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    style={
                      isSupersetLinkedNext
                        ? { background: 'var(--amber-soft)', color: 'var(--amber)' }
                        : undefined
                    }
                    onClick={() => toggleSupersetWithNext(pe.id)}
                  >
                    <Link2 size={12} />
                    {isSupersetLinkedNext ? '解绑超级组' : '与下项组超级组'}
                  </button>
                )}
              </div>

              {/* 组数打卡表 */}
              <div className="set-table">
                <div className="set-row-header">
                  <span>组别</span>
                  <span style={{ textAlign: 'left', paddingLeft: 4 }}>上次参考</span>
                  <span>{def.isBodyweight ? '负重' : '重量kg'}</span>
                  <span>{def.id === 'wall_sit_iso' || def.id === 'side_plank' ? '秒数' : '次数'}</span>
                  <span>RIR</span>
                  <span>完成</span>
                </div>

                {pe.sets.map((s, setIdx) => {
                  const workingIndex =
                    pe.sets.slice(0, setIdx).filter((item) => item.tag !== 'W').length;
                  const refSet = s.tag === 'W' ? null : lastSets[workingIndex];

                  return (
                    <div key={s.id} className={`set-row ${s.completed ? 'done' : ''}`}>
                      <button
                        type="button"
                        className={`set-tag-btn tag-${s.tag} tabular`}
                        title={`当前：${TAG_NAMES[s.tag]}，点击切换组别类型`}
                        onClick={() => cycleSetTag(pe.id, s.id)}
                      >
                        {s.tag === 'N' ? workingIndex + 1 : s.tag}
                      </button>

                      <div style={{ fontSize: 11, color: 'var(--text-muted)', paddingLeft: 4 }} className="tabular">
                        {s.tag === 'W'
                          ? '热身不计容'
                          : refSet
                            ? `${refSet.weight > 0 ? `${refSet.weight}kg` : '自重'}×${refSet.reps}`
                            : `目标 ${s.targetWeight > 0 ? `${s.targetWeight}kg` : '自重'}×${s.targetReps}`}
                      </div>

                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        className="num-input tabular"
                        aria-label={`第${setIdx + 1}组重量`}
                        value={s.weight}
                        onChange={(e) =>
                          updateSessionSet(pe.id, s.id, {
                            weight: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />

                      <input
                        type="number"
                        min={1}
                        className="num-input tabular"
                        aria-label={`第${setIdx + 1}组次数`}
                        value={s.reps}
                        onChange={(e) =>
                          updateSessionSet(pe.id, s.id, {
                            reps: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />

                      <input
                        type="number"
                        min={0}
                        max={5}
                        className="num-input tabular"
                        aria-label={`第${setIdx + 1}组保留次数RIR`}
                        value={s.rir}
                        onChange={(e) =>
                          updateSessionSet(pe.id, s.id, {
                            rir: Math.min(5, Math.max(0, Number(e.target.value) || 0)),
                          })
                        }
                      />

                      <button
                        type="button"
                        className={`check-set-btn ${s.completed ? 'checked' : ''}`}
                        aria-label={s.completed ? '取消本组完成' : '标记本组完成'}
                        onClick={() => handleCompleteSetToggle(exIdx, pe, s.id, s.completed)}
                      >
                        <Check size={16} strokeWidth={2.8} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 增删组按钮 */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => addSetToExercise(pe.id)}
                >
                  <Plus size={13} />
                  增加一组
                </button>
                {pe.sets.length > 1 && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    style={{ color: 'var(--text-muted)' }}
                    onClick={() => removeSetFromExercise(pe.id, pe.sets[pe.sets.length - 1].id)}
                  >
                    <Trash2 size={12} />
                    删末组
                  </button>
                )}
              </div>
            </article>
          );
        })}

        {/* 训练底部操作区 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            onClick={() => setAddExOpen(true)}
          >
            <Plus size={15} />
            临时追加动作
          </button>

          <button type="button" className="btn-primary" onClick={handleStartFinish}>
            <Check size={17} />
            完成训练 · 填写生物反馈并生成战报
          </button>
        </div>
        </div>

        {/* 宽屏右侧吸顶辅助栏：实时肌群恢复参考与快捷操作 */}
        <div className="responsive-col-stack desktop-sticky-col">
          {state.plugins.muscle_recovery.enabled && (
            <section className="card">
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div>
                  <h3 className="card-title">肌群状态速览</h3>
                  <p className="card-subtitle">训练中可随时参照各部位恢复度</p>
                </div>
              </div>
              <MuscleBodyMap recoveryMap={recoveryMap} compact />
            </section>
          )}
        </div>

        {/* 杠铃配重片计算器 */}
        <PlateCalculatorModal
          open={!!plateTarget}
          initialWeightKg={plateTarget?.weight ?? 60}
          defaultBarWeightKg={Number(state.plugins.plate_calculator.config?.barWeightKg) || 20}
          onClose={() => setPlateTarget(null)}
          onApplyWeight={(w) => {
            if (!plateTarget) return;
            const ex = activeSessionDay.exercises.find((item) => item.id === plateTarget.plannedExId);
            ex?.sets
              .filter((s) => s.tag !== 'W')
              .forEach((s) => updateSessionSet(plateTarget.plannedExId, s.id, { weight: w }));
            showToast(`已将正式组重量同步更新为 ${w} kg`);
          }}
        />

        {/* 器械被占 / 关节不适智能换动作抽屉 */}
        <NativeDialog
          open={!!swapTarget}
          onClose={() => setSwapTarget(null)}
          title="智能安全换动作（Fitbod 模式）"
          variant="sheet"
        >
          {swapTarget && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                正在为 <strong>{getExerciseById(swapTarget.exerciseId).name}</strong> 寻找同肌群且匹配你当前器械与关节保护规则的替代动作：
              </div>
              {getSmartAlternatives(
                swapTarget.exerciseId,
                state.profile.activeIssues,
                state.profile.scene
              ).map(({ exercise, matchTag, isJointSafe }) => (
                <button
                  key={exercise.id}
                  type="button"
                  onClick={() => {
                    swapSessionExercise(swapTarget.id, exercise.id, `已按「${matchTag}」智能替换`);
                    setSwapTarget(null);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 13,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{exercise.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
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

        {/* 临时追加动作 */}
        <NativeDialog
          open={addExOpen}
          onClose={() => setAddExOpen(false)}
          title="向本次训练追加动作"
          variant="sheet"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EXERCISES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  addExerciseToSession(ex.id);
                  setAddExOpen(false);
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
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{ex.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                  </div>
                </div>
                <Plus size={16} style={{ color: 'var(--brand)' }} />
              </button>
            ))}
          </div>
        </NativeDialog>

        <WorkoutSummaryModal
          open={summaryOpen}
          mode={summaryMode}
          completedLog={finishedLog}
          onSubmitFeedback={handleSubmitFeedback}
          onClose={() => setSummaryOpen(false)}
        />
      </div>
    );
  }

  // ==================== 状态 B：今日训练总览首页 ====================
  return (
    <div className="responsive-split-grid">
      <div className="responsive-col-stack">
        {/* 新手快速重定计划引导条（如未完成向导或随时可触发） */}
        {!state.profile.onboardingCompleted && (
          <section
            className="card"
            style={{
              background: 'var(--amber-soft)',
              borderColor: 'color-mix(in srgb, var(--amber) 35%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--amber)' }}>
                欢迎来到体衡！30 秒定制你的第一份科学计划
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                选定目标、器械与身体困扰，自动规避伤痛风险动作
              </div>
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', minHeight: 36, padding: '0 12px', fontSize: 12.5, flexShrink: 0 }}
              onClick={onOpenOnboarding}
            >
              立即定制
            </button>
          </section>
        )}

        {/* 今日课表主 Hero 卡 */}
        <section className="card-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-brand">
              <Sparkles size={12} />
              今日推荐课表
            </span>
            <button type="button" className="btn-ghost-sm" onClick={onOpenOnboarding}>
              30 秒重定计划
            </button>
          </div>

          <div>
            <h2 className="card-title" style={{ fontSize: 18 }}>
              {todayPlan.title}
            </h2>
            <p className="card-subtitle">
              {todayPlan.focusLabel} · 预计 {todayPlan.estimatedMin} 分钟
              {todayPlan.isRestDay ? '' : ` · 共 ${todayPlan.exercises.length} 个动作`}
            </p>
          </div>

          {!todayPlan.isRestDay && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {todayPlan.exercises.map((pe, i) => {
                const ex = getExerciseById(pe.exerciseId);
                return (
                  <div
                    key={pe.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 10,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <span
                        className="tabular"
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 6,
                          background: pe.supersetGroup ? 'var(--amber-soft)' : 'var(--bg-subtle)',
                          color: pe.supersetGroup ? 'var(--amber)' : 'var(--text-secondary)',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {pe.supersetGroup ?? i + 1}
                      </span>
                      <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ex.name}
                      </span>
                    </div>
                    <span className="tabular" style={{ fontSize: 11.5, color: 'var(--text-secondary)', flexShrink: 0 }}>
                      {pe.sets.length} 组 × {pe.sets[0]?.targetReps ?? 10}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {todayPlan.isRestDay ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onOpenRehabPlayer('daily_flow')}
              >
                <Activity size={16} />
                开始 5 分钟主动恢复流
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ flexShrink: 0 }}
                onClick={() => onJumpToTab('plan')}
              >
                换练其他日
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => startWorkoutSession(todayPlan)}
            >
              <Play size={16} fill="currentColor" />
              开始今日实时训练记录
            </button>
          )}
        </section>

        {/* GOWOD 练前激活快捷挂接卡 */}
        {state.plugins.mobility_coach.enabled && state.profile.activeIssues.length > 0 && (
          <section
            className="card"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="badge badge-info">GOWOD 练前激活</span>
                <strong style={{ fontSize: 13.5 }}>5 分钟针对性热身</strong>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                已围绕你的「
                {state.profile.activeIssues
                  .map((id) => BODY_ISSUE_MAP[id]?.name.split(' / ')[0])
                  .join(' + ')}
                」自动匹配激活流
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{ flexShrink: 0 }}
              onClick={() => onOpenRehabPlayer('activate')}
            >
              <Play size={14} />
              跟练
            </button>
          </section>
        )}

        {/* RP 生物反馈自调节洞察 */}
        {state.plugins.autoregulation.enabled && (
          <section className="card">
            <div className="card-header" style={{ marginBottom: 6 }}>
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Zap size={15} style={{ color: 'var(--brand)' }} />
                  {cycleAdvice.title}
                </h3>
                <p className="card-subtitle">{cycleAdvice.summary}</p>
              </div>
              <span
                className={`badge ${
                  cycleAdvice.status === 'deload_recommended'
                    ? 'badge-amber'
                    : cycleAdvice.status === 'progress'
                      ? 'badge-brand'
                      : 'badge-neutral'
                }`}
              >
                RP 自调节
              </span>
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--brand)',
                background: 'var(--brand-soft)',
                padding: '7px 10px',
                borderRadius: 10,
              }}
            >
              下周建议：{cycleAdvice.nextWeekDelta}
            </div>
          </section>
        )}
      </div>

      {/* 右栏（桌面/平板宽屏吸顶常驻）：可视化 12 肌群恢复热力图 */}
      <div className="responsive-col-stack desktop-sticky-col">
        {state.plugins.muscle_recovery.enabled && (
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">肌群恢复度实时模型</h3>
                <p className="card-subtitle">基于近 96 小时有效训练组与 RIR 强度动态推算</p>
              </div>
              <span className="badge badge-neutral">Fitbod / 训记</span>
            </div>
            <MuscleBodyMap
              recoveryMap={recoveryMap}
              onGenerateFreshWorkout={startFreshMuscleSession}
            />
          </section>
        )}
      </div>

      {/* 独立呼出杠铃配重片计算器 */}
      <PlateCalculatorModal
        open={!!plateTarget}
        initialWeightKg={plateTarget?.weight ?? 60}
        onClose={() => setPlateTarget(null)}
      />

      <WorkoutSummaryModal
        open={summaryOpen}
        mode={summaryMode}
        completedLog={finishedLog}
        onSubmitFeedback={handleSubmitFeedback}
        onClose={() => setSummaryOpen(false)}
      />
    </div>
  );
};
