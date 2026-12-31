import React, { useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Plus, Scale, Trophy } from 'lucide-react';
import { getExerciseById } from '../data/exercises';
import {
  analyzeVolumeBalance,
  computeStrengthRanks,
  formatVolumeFunEquivalence,
} from '../engine/progression';
import { useFitness } from '../store/FitnessContext';
import {
  ActivityHeatmap28,
  TrendLineChart,
  WeeklyVolumeBarChart,
} from '../components/Charts';
import { NativeDialog } from '../components/NativeDialog';

export const ProgressView: React.FC = () => {
  const { state, addBodyMetric } = useFitness();
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [metricModalOpen, setMetricModalOpen] = useState(false);

  const latestMetric = state.bodyMetrics[state.bodyMetrics.length - 1];
  const [weightKg, setWeightKg] = useState<number>(latestMetric?.weightKg ?? state.profile.bodyWeightKg);
  const [bodyFatPct, setBodyFatPct] = useState<number>(latestMetric?.bodyFatPct ?? 18);
  const [restingHr, setRestingHr] = useState<number>(latestMetric?.restingHr ?? 64);

  const sortedLogsDesc = useMemo(
    () =>
      [...state.logs].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [state.logs]
  );

  const totalVolumeTon = useMemo(() => {
    const kg = state.logs.reduce((s, l) => s + l.totalVolumeKg, 0);
    return (kg / 1000).toFixed(1);
  }, [state.logs]);

  const totalPRs = useMemo(
    () => state.logs.reduce((s, l) => s + l.prHits.length, 0),
    [state.logs]
  );

  const workoutDateSet = useMemo(
    () => new Set(state.logs.map((l) => l.date.slice(0, 10))),
    [state.logs]
  );
  const rehabDateSet = useMemo(
    () => new Set(state.completedRehabDates),
    [state.completedRehabDates]
  );

  const recentVolumeBars = useMemo(
    () =>
      [...state.logs]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-6)
        .map((l) => ({
          label: `${new Date(l.date).getMonth() + 1}/${new Date(l.date).getDate()}`,
          volumeKg: l.totalVolumeKg,
        })),
    [state.logs]
  );

  const balance = useMemo(() => analyzeVolumeBalance(state.logs, 21), [state.logs]);
  const strengthRanks = useMemo(
    () => computeStrengthRanks(state.logs, state.profile.bodyWeightKg),
    [state.logs, state.profile.bodyWeightKg]
  );

  const totalBalanceSets = Math.max(
    1,
    balance.pushSets + balance.pullSets + balance.lowerSets + balance.coreSets
  );

  const handleSaveMetric = () => {
    addBodyMetric({
      date: new Date().toISOString().slice(0, 10),
      weightKg,
      bodyFatPct,
      restingHr,
    });
    setMetricModalOpen(false);
  };

  return (
    <div className="responsive-two-col">
      {/* 左列：总览统计 + 28 天热力图 + 容量柱图 + 肌群结构均衡度 */}
      <div className="responsive-col-stack">
      {/* 顶层总览统计 */}
      <section className="card-hero">
        <div className="card-header" style={{ marginBottom: 10 }}>
          <div>
            <h2 className="card-title" style={{ fontSize: 17 }}>长期训练档案与成长趋势</h2>
            <p className="card-subtitle">
              {formatVolumeFunEquivalence(state.logs.reduce((s, l) => s + l.totalVolumeKg, 0))}
            </p>
          </div>
          <span className="badge badge-brand tabular">{state.logs.length} 次完练</span>
        </div>

        <div className="stat-grid-3">
          <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
            <span className="stat-val tabular">{totalVolumeTon}t</span>
            <span className="stat-lbl">累计有效容量</span>
          </div>
          <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
            <span className="stat-val tabular">{totalPRs}</span>
            <span className="stat-lbl">突破 PR 次数</span>
          </div>
          <div className="stat-box" style={{ background: 'var(--bg-surface)' }}>
            <span className="stat-val tabular">{state.profile.bodyWeightKg}kg</span>
            <span className="stat-lbl">最新体重</span>
          </div>
        </div>
      </section>

      {/* 近 28 天打卡热力图 */}
      <section className="card">
        <ActivityHeatmap28 workoutDates={workoutDateSet} rehabDates={rehabDateSet} />
      </section>

      {/* 有效容量柱状图 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title">近 6 次有效训练容量</h3>
            <p className="card-subtitle">已自动剔除热身组（W），专注追踪真实渐进超负荷</p>
          </div>
        </div>
        <WeeklyVolumeBarChart bars={recentVolumeBars} />
      </section>

      {/* 肌群推/拉与上下肢容量均衡分析 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title">近 21 天肌群结构均衡度</h3>
            <p className="card-subtitle">拉 : 推比例 <strong className="tabular">{balance.pullToPushRatio} : 1</strong>（体态友好目标 ≥ 1.0）</p>
          </div>
        </div>

        {[
          { label: '上肢拉类（背/肩后束）', val: balance.pullSets, color: 'var(--brand)' },
          { label: '上肢推类（胸/肩前/三头）', val: balance.pushSets, color: 'var(--info)' },
          { label: '下肢臀腿（股四/臀/后链）', val: balance.lowerSets, color: 'var(--amber)' },
          { label: '核心与脊柱稳定', val: balance.coreSets, color: '#8b5cf6' },
        ].map((row) => (
          <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span>{row.label}</span>
              <strong className="tabular">{row.val} 有效组</strong>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.round((row.val / totalBalanceSets) * 100)}%`,
                  background: row.color,
                }}
              />
            </div>
          </div>
        ))}

        <div
          style={{
            fontSize: 12,
            color: 'var(--brand)',
            background: 'var(--brand-soft)',
            padding: '8px 10px',
            borderRadius: 10,
          }}
        >
          {balance.balanceTip}
        </div>
      </section>
      </div>

      {/* 右列：1RM 力量段位 + 身体指标追踪 + 历史训练日志 */}
      <div className="responsive-col-stack">
      {/* 核心动作估算 1RM 与力量段位徽章 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={15} style={{ color: 'var(--amber)' }} />
              核心动作 1RM 与力量段位
            </h3>
            <p className="card-subtitle">基于 Epley 公式与体重倍率评定（借鉴 Keep / Strong）</p>
          </div>
        </div>

        {strengthRanks.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            完成杠铃卧推、深蹲、罗马尼亚硬拉等主项记录后，将自动点亮力量段位徽章。
          </div>
        ) : (
          strengthRanks.map((item) => (
            <div
              key={item.exercise.id}
              style={{
                padding: '10px 11px',
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: 13.5 }}>{item.exercise.name}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    估算 1RM <strong className="tabular">{item.est1RM} kg</strong>（{item.ratioToBW}× 体重）
                  </div>
                </div>
                <span className="badge badge-amber">{item.tierLabel}</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${item.progressToNextPct}%`, background: 'var(--amber)' }}
                />
              </div>
            </div>
          ))
        )}
      </section>

      {/* 身体指标变化曲线（体重 / 体脂 / 静息心率） */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Scale size={15} style={{ color: 'var(--brand)' }} />
              身体指标追踪
            </h3>
            <p className="card-subtitle">
              最新：{latestMetric?.weightKg ?? state.profile.bodyWeightKg}kg
              {latestMetric?.bodyFatPct ? ` · 体脂 ${latestMetric.bodyFatPct}%` : ''}
              {latestMetric?.restingHr ? ` · 静息心率 ${latestMetric.restingHr} bpm` : ''}
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost-sm"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
            onClick={() => setMetricModalOpen(true)}
          >
            <Plus size={13} />
            记录体测
          </button>
        </div>

        <TrendLineChart
          points={state.bodyMetrics.slice(-6).map((m) => ({
            label: m.date.slice(5),
            value: m.weightKg,
          }))}
          unit="kg"
          height={104}
        />
      </section>

      {/* 完整历史训练日志回看 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <h3 className="card-title">历史训练日志</h3>
        {sortedLogsDesc.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>暂无历史训练记录</div>
        ) : (
          sortedLogsDesc.map((log) => {
            const expanded = expandedLogId === log.id;
            return (
              <div
                key={log.id}
                style={{
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => setExpandedLogId(expanded ? null : log.id)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 13.5 }}>{log.title}</strong>
                      {log.prHits.length > 0 && (
                        <span className="badge badge-amber">
                          <Award size={11} />
                          {log.prHits.length} PR
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }} className="tabular">
                      {new Date(log.date).toLocaleDateString('zh-CN')} · {log.totalVolumeKg.toLocaleString()} kg · {log.totalEffectiveSets} 组 · {log.durationMin}m
                    </div>
                  </div>
                  {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {expanded && (
                  <div
                    style={{
                      padding: '8px 12px 12px',
                      borderTop: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                      fontSize: 12,
                    }}
                  >
                    {log.exercises.map((ex, i) => (
                      <div key={`${ex.exerciseId}-${i}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong>{getExerciseById(ex.exerciseId).name}</strong>
                        <span className="tabular" style={{ color: 'var(--text-secondary)', textAlign: 'right' }}>
                          {ex.sets
                            .filter((s) => s.tag !== 'W')
                            .map((s) => `${s.weight > 0 ? `${s.weight}kg` : '自重'}×${s.reps}`)
                            .join(' / ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
      </div>

      {/* 录入体测数据弹窗 */}
      <NativeDialog
        open={metricModalOpen}
        onClose={() => setMetricModalOpen(false)}
        title="记录今日身体指标"
        variant="sheet"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span style={{ fontWeight: 700 }}>体重 (kg)</span>
            <input
              type="number"
              step="0.1"
              className="num-input tabular"
              style={{ height: 40 }}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value) || 65)}
            />
          </label>
          <div className="stat-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
              <span style={{ fontWeight: 700 }}>体脂率 (%)</span>
              <input
                type="number"
                step="0.1"
                className="num-input tabular"
                style={{ height: 40 }}
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(Number(e.target.value) || 18)}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
              <span style={{ fontWeight: 700 }}>静息心率 (bpm)</span>
              <input
                type="number"
                className="num-input tabular"
                style={{ height: 40 }}
                value={restingHr}
                onChange={(e) => setRestingHr(Number(e.target.value) || 64)}
              />
            </label>
          </div>
          <button type="button" className="btn-primary" onClick={handleSaveMetric}>
            保存今日身体指标
          </button>
        </div>
      </NativeDialog>
    </div>
  );
};
