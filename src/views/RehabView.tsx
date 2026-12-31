import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Compass,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { BODY_ISSUE_MAP, BODY_ISSUES, MOBILITY_JOINTS } from '../data/bodyIssues';
import { getExerciseById } from '../data/exercises';
import { useFitness } from '../store/FitnessContext';
import { BodyIssueId } from '../types/fitness';
import { MobilityRadarChart, TrendLineChart } from '../components/Charts';
import { MobilityTestModal } from '../components/MobilityTestModal';
import { NativeDialog } from '../components/NativeDialog';

interface RehabViewProps {
  onOpenRehabPlayer: (phase?: 'all' | 'activate' | 'daily_flow' | 'recover', issueId?: BodyIssueId) => void;
}

export const RehabView: React.FC<RehabViewProps> = ({ onOpenRehabPlayer }) => {
  const { state, toggleTrackedIssue, addIssueCheckIn } = useFitness();
  const [mobilityModalOpen, setMobilityModalOpen] = useState(false);
  const [checkInTarget, setCheckInTarget] = useState<BodyIssueId | null>(null);
  const [painScore, setPainScore] = useState(3);
  const [stiffnessScore, setStiffnessScore] = useState(3);
  const [note, setNote] = useState('');

  const latestMobility = state.mobilityAssessments[state.mobilityAssessments.length - 1];
  const firstMobility =
    state.mobilityAssessments.length > 1 ? state.mobilityAssessments[0] : undefined;
  const mobilityDelta =
    latestMobility && firstMobility
      ? latestMobility.overallScore - firstMobility.overallScore
      : 0;

  // 找出最薄弱的两个关节
  const weakestJoints = latestMobility
    ? [...MOBILITY_JOINTS]
        .sort(
          (a, b) =>
            (latestMobility.jointScores[a.id] ?? 50) - (latestMobility.jointScores[b.id] ?? 50)
        )
        .slice(0, 2)
    : [];

  const handleOpenCheckIn = (issueId: BodyIssueId) => {
    const tracked = state.trackedIssues.find((t) => t.issueId === issueId);
    const last = tracked?.checkIns[tracked.checkIns.length - 1];
    setPainScore(last?.painScore ?? 4);
    setStiffnessScore(last?.stiffnessScore ?? 4);
    setNote('');
    setCheckInTarget(issueId);
  };

  const handleSubmitCheckIn = () => {
    if (!checkInTarget) return;
    addIssueCheckIn(checkInTarget, {
      date: new Date().toISOString().slice(0, 10),
      painScore,
      stiffnessScore,
      completedMicroRoutine: true,
      note: note.trim() || '日常自我评估记录',
    });
    setCheckInTarget(null);
  };

  return (
    <div className="responsive-split-grid rehab-layout">
      {/* 左栏（大屏吸顶）：活动度评分雷达图 + 身体问题档案勾选 */}
      <div className="responsive-col-stack desktop-sticky-col">
      {/* GOWOD 风格活动度评分 & 六边形雷达图 */}
      {state.plugins.mobility_coach.enabled && (
        <section className="card-hero" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-brand">
              <Compass size={12} />
              GOWOD 关节活动度模型
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              已坚持矫正 <strong className="tabular">{state.completedRehabDates.length}</strong> 天
            </span>
          </div>

          {latestMobility ? (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>综合关节活动度评分</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span className="tabular" style={{ fontSize: 34, fontWeight: 900, color: 'var(--brand)' }}>
                      {latestMobility.overallScore}%
                    </span>
                    {mobilityDelta !== 0 && (
                      <span className={`badge ${mobilityDelta > 0 ? 'badge-brand' : 'badge-amber'} tabular`}>
                        较初测 {mobilityDelta > 0 ? `+${mobilityDelta}%` : `${mobilityDelta}%`}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setMobilityModalOpen(true)}
                >
                  3 分钟复测
                </button>
              </div>

              <MobilityRadarChart
                current={latestMobility.jointScores}
                baseline={firstMobility?.jointScores}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                <span>
                  当前优先改善项：
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {weakestJoints.map((j) => `${j.name}(${latestMobility.jointScores[j.id]}%)`).join(' · ')}
                  </strong>
                </span>
                {firstMobility && <span>虚线=初测</span>}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 800 }}>还没有你的关节活动度基准分</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                花 3 分钟完成胸椎、肩、髋、踝、核心与颈椎 6 项自测，精准找到影响动作质量与酸痛的根因短板。
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setMobilityModalOpen(true)}
              >
                <Compass size={16} />
                立即开始 6 关节活动度基准自测
              </button>
            </div>
          )}

          {/* 三段式微矫正快捷跟练入口 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, marginTop: 2 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 12, flexDirection: 'column', gap: 2, padding: '8px 6px' }}
              onClick={() => onOpenRehabPlayer('activate')}
            >
              <strong>Activate</strong>
              <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>练前激活</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{
                fontSize: 12,
                flexDirection: 'column',
                gap: 2,
                padding: '8px 6px',
                borderColor: 'var(--brand)',
                background: 'var(--brand-soft)',
                color: 'var(--brand)',
              }}
              onClick={() => onOpenRehabPlayer('daily_flow')}
            >
              <strong>Daily 5min</strong>
              <span style={{ fontSize: 10.5 }}>日常微矫正</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 12, flexDirection: 'column', gap: 2, padding: '8px 6px' }}
              onClick={() => onOpenRehabPlayer('recover')}
            >
              <strong>Recover</strong>
              <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>练后放松</span>
            </button>
          </div>
        </section>
      )}

      {/* 管理当前追踪的身体问题 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title">我的身体问题档案（点击增减）</h3>
            <p className="card-subtitle">勾选后将自动同步至训练计划的「关节安全护盾」</p>
          </div>
        </div>

        <div className="chip-row">
          {BODY_ISSUES.map((issue) => {
            const active = state.profile.activeIssues.includes(issue.id);
            return (
              <button
                key={issue.id}
                type="button"
                className={`chip-btn ${active ? 'selected' : ''}`}
                onClick={() => toggleTrackedIssue(issue.id)}
              >
                {active ? <CheckCircle2 size={13} /> : <Plus size={13} />}
                {issue.name.split(' / ')[0]}
              </button>
            );
          })}
        </div>
      </section>
      </div>

      {/* 右栏：各个已追踪问题的深度改善闭环卡 */}
      <div className="responsive-col-stack">
      {/* 每个已追踪问题的深度改善闭环卡 */}
      {state.trackedIssues.length === 0 ? (
        <section className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
          暂未勾选身体困扰。如果你有圆肩、腰酸或膝盖弹响等问题，点上方标签即可开启持续改善追踪。
        </section>
      ) : (
        state.trackedIssues.map((tracked) => {
          const def = BODY_ISSUE_MAP[tracked.issueId];
          if (!def) return null;
          const first = tracked.checkIns[0];
          const latest = tracked.checkIns[tracked.checkIns.length - 1];
          const improved = first && latest ? first.painScore - latest.painScore : 0;

          return (
            <article key={tracked.issueId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <h3 className="card-title">{def.name}</h3>
                    {improved > 0 && (
                      <span className="badge badge-brand">
                        <TrendingDown size={11} />
                        不适感已降 {improved} 分
                      </span>
                    )}
                  </div>
                  <p className="card-subtitle">{def.subtitle}</p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="tabular" style={{ fontSize: 22, fontWeight: 900, color: (latest?.painScore ?? 5) <= 2 ? 'var(--brand)' : 'var(--amber)' }}>
                    {latest?.painScore ?? '-'}
                    <span style={{ fontSize: 11, fontWeight: 600 }}>/10</span>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>当前不适分</div>
                </div>
              </div>

              {/* 不适度趋势折线图 */}
              <div style={{ background: 'var(--bg-subtle)', borderRadius: 12, padding: '8px 8px 2px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', paddingLeft: 4 }}>
                  VAS 不适度改善曲线（越低越轻松）
                </div>
                <TrendLineChart
                  points={tracked.checkIns.map((c) => ({
                    label: c.date.slice(5),
                    value: c.painScore,
                  }))}
                  unit="分"
                  height={98}
                />
              </div>

              {/* 红绿灯动作处方联动 */}
              <div className="stat-grid-2">
                <div style={{ background: 'var(--brand-soft)', borderRadius: 11, padding: '9px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 800, color: 'var(--brand)', marginBottom: 4 }}>
                    <ShieldCheck size={13} />
                    推荐强化动作
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {def.recommendedExerciseIds.slice(0, 3).map((id) => getExerciseById(id).name).join('、')}
                  </div>
                </div>
                <div style={{ background: 'var(--danger-soft)', borderRadius: 11, padding: '9px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 800, color: 'var(--danger)', marginBottom: 4 }}>
                    <ShieldAlert size={13} />
                    计划中建议暂避
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {def.avoidExerciseIds.map((id) => getExerciseById(id).name).join('、')}
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="stat-grid-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleOpenCheckIn(tracked.issueId)}
                >
                  <Activity size={14} />
                  记录今日不适分
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ minHeight: 38, fontSize: 13 }}
                  onClick={() => onOpenRehabPlayer('all', tracked.issueId)}
                >
                  <Play size={14} fill="currentColor" />
                  5 分钟专属跟练
                </button>
              </div>
            </article>
          );
        })
      )}
      </div>

      {/* 关节活动度 3 分钟自测弹窗 */}
      <MobilityTestModal open={mobilityModalOpen} onClose={() => setMobilityModalOpen(false)} />

      {/* 记录今日疼痛/僵硬评分弹窗 */}
      <NativeDialog
        open={!!checkInTarget}
        onClose={() => setCheckInTarget(null)}
        title={checkInTarget ? `今日评估：${BODY_ISSUE_MAP[checkInTarget]?.name}` : '评估记录'}
        variant="sheet"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              <span>VAS 不适 / 酸痛程度</span>
              <span className="tabular" style={{ color: painScore <= 2 ? 'var(--brand)' : 'var(--amber)' }}>
                {painScore} / 10
              </span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={10}
              value={painScore}
              onChange={(e) => setPainScore(Number(e.target.value))}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
              <span>0 完全无感</span>
              <span>5 久坐明显发酸</span>
              <span>10 强烈疼痛</span>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              <span>关节僵硬 / 活动受限度</span>
              <span className="tabular">{stiffnessScore} / 10</span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={10}
              value={stiffnessScore}
              onChange={(e) => setStiffnessScore(Number(e.target.value))}
            />
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span style={{ fontWeight: 700 }}>体感备注（可选）</span>
            <input
              type="text"
              className="num-input"
              style={{ textAlign: 'left', padding: '0 11px', height: 40 }}
              placeholder="例如：今天做完靠墙天使与面拉后轻松很多"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <button type="button" className="btn-primary" onClick={handleSubmitCheckIn}>
            保存本次评估并更新改善曲线
          </button>
        </div>
      </NativeDialog>
    </div>
  );
};
