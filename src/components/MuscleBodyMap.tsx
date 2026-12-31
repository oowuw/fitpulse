import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { MUSCLE_LABELS } from '../data/exercises';
import { MuscleRecoveryStatus } from '../engine/muscleRecovery';
import { MuscleGroup } from '../types/fitness';

interface MuscleBodyMapProps {
  recoveryMap: Record<MuscleGroup, MuscleRecoveryStatus>;
  onGenerateFreshWorkout?: () => void;
  compact?: boolean;
}

function getRecoveryColor(pct: number): string {
  if (pct >= 82) return '#10b981'; // 满血翠绿
  if (pct >= 52) return '#f59e0b'; // 恢复中琥珀
  return '#ef4444'; // 高度疲劳珊瑚红
}

function getStatusText(status: MuscleRecoveryStatus['status']): string {
  if (status === 'fresh') return '满血可练';
  if (status === 'recovering') return '恢复中';
  return '疲劳建议休整';
}

export const MuscleBodyMap: React.FC<MuscleBodyMapProps> = ({
  recoveryMap,
  onGenerateFreshWorkout,
  compact = false,
}) => {
  const [selected, setSelected] = useState<MuscleGroup>('chest');
  const active = recoveryMap[selected];

  const fillOf = (m: MuscleGroup) => getRecoveryColor(recoveryMap[m].recoveryPct);
  const strokeOf = (m: MuscleGroup) => (selected === m ? 'var(--text-primary)' : 'rgba(255,255,255,0.45)');
  const strokeWidthOf = (m: MuscleGroup) => (selected === m ? 2.2 : 0.9);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* 图例 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5 }}>
        <div style={{ display: 'flex', gap: 10, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <i style={{ width: 8, height: 8, borderRadius: 99, background: '#10b981', display: 'inline-block' }} />
            满血 ≥82%
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <i style={{ width: 8, height: 8, borderRadius: 99, background: '#f59e0b', display: 'inline-block' }} />
            恢复中
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <i style={{ width: 8, height: 8, borderRadius: 99, background: '#ef4444', display: 'inline-block' }} />
            疲劳待休
          </span>
        </div>
        <span style={{ color: 'var(--text-muted)' }}>点击部位查看</span>
      </div>

      {/* 正面 + 背面交互式解剖轮廓图 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          background: 'var(--bg-subtle)',
          borderRadius: 16,
          padding: compact ? '10px 8px' : '14px 10px',
        }}
      >
        {/* 正面视图 */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>正面肌群</span>
          <svg
            viewBox="0 0 140 230"
            width={compact ? 116 : 132}
            height={compact ? 190 : 214}
            role="img"
            aria-label="正面肌群恢复热力图"
          >
            {/* 头部与颈部轮廓 */}
            <circle cx="70" cy="22" r="14" fill="var(--border-strong)" opacity="0.55" />
            <rect x="63" y="35" width="14" height="10" rx="4" fill="var(--border-strong)" opacity="0.55" />
            {/* 躯干基底 */}
            <path d="M44 46 L96 46 L90 120 L50 120 Z" fill="var(--border-subtle)" />
            {/* 肩前/中束 */}
            <g onClick={() => setSelected('front_delts')} style={{ cursor: 'pointer' }}>
              <ellipse cx="38" cy="56" rx="11" ry="13" fill={fillOf('front_delts')} stroke={strokeOf('front_delts')} strokeWidth={strokeWidthOf('front_delts')} />
              <ellipse cx="102" cy="56" rx="11" ry="13" fill={fillOf('front_delts')} stroke={strokeOf('front_delts')} strokeWidth={strokeWidthOf('front_delts')} />
            </g>
            {/* 胸肌 */}
            <g onClick={() => setSelected('chest')} style={{ cursor: 'pointer' }}>
              <path d="M48 48 Q70 52 69 72 Q53 76 47 64 Z" fill={fillOf('chest')} stroke={strokeOf('chest')} strokeWidth={strokeWidthOf('chest')} />
              <path d="M92 48 Q70 52 71 72 Q87 76 93 64 Z" fill={fillOf('chest')} stroke={strokeOf('chest')} strokeWidth={strokeWidthOf('chest')} />
            </g>
            {/* 肱二头肌 */}
            <g onClick={() => setSelected('biceps')} style={{ cursor: 'pointer' }}>
              <rect x="27" y="70" width="13" height="32" rx="6" fill={fillOf('biceps')} stroke={strokeOf('biceps')} strokeWidth={strokeWidthOf('biceps')} />
              <rect x="100" y="70" width="13" height="32" rx="6" fill={fillOf('biceps')} stroke={strokeOf('biceps')} strokeWidth={strokeWidthOf('biceps')} />
            </g>
            {/* 前臂装饰 */}
            <rect x="24" y="104" width="11" height="28" rx="5" fill="var(--border-strong)" opacity="0.4" />
            <rect x="105" y="104" width="11" height="28" rx="5" fill="var(--border-strong)" opacity="0.4" />
            {/* 核心腹肌 */}
            <g onClick={() => setSelected('core')} style={{ cursor: 'pointer' }}>
              <rect x="53" y="77" width="34" height="41" rx="9" fill={fillOf('core')} stroke={strokeOf('core')} strokeWidth={strokeWidthOf('core')} />
              <line x1="70" y1="80" x2="70" y2="115" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
              <line x1="56" y1="91" x2="84" y2="91" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
              <line x1="56" y1="104" x2="84" y2="104" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
            </g>
            {/* 股四头肌 */}
            <g onClick={() => setSelected('quads')} style={{ cursor: 'pointer' }}>
              <path d="M50 123 L68 123 L65 178 L47 175 Z" rx="8" fill={fillOf('quads')} stroke={strokeOf('quads')} strokeWidth={strokeWidthOf('quads')} />
              <path d="M72 123 L90 123 L93 175 L75 178 Z" rx="8" fill={fillOf('quads')} stroke={strokeOf('quads')} strokeWidth={strokeWidthOf('quads')} />
            </g>
            {/* 小腿轮廓 */}
            <rect x="49" y="182" width="14" height="36" rx="7" fill="var(--border-strong)" opacity="0.45" />
            <rect x="77" y="182" width="14" height="36" rx="7" fill="var(--border-strong)" opacity="0.45" />
          </svg>
        </div>

        {/* 背面视图 */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>背面肌群</span>
          <svg
            viewBox="0 0 140 230"
            width={compact ? 116 : 132}
            height={compact ? 190 : 214}
            role="img"
            aria-label="背面肌群恢复热力图"
          >
            <circle cx="70" cy="22" r="14" fill="var(--border-strong)" opacity="0.55" />
            <rect x="63" y="35" width="14" height="10" rx="4" fill="var(--border-strong)" opacity="0.55" />
            {/* 上背/菱形肌 */}
            <g onClick={() => setSelected('upper_back')} style={{ cursor: 'pointer' }}>
              <path d="M50 44 L90 44 L84 74 L56 74 Z" fill={fillOf('upper_back')} stroke={strokeOf('upper_back')} strokeWidth={strokeWidthOf('upper_back')} />
            </g>
            {/* 肩后束/肩袖 */}
            <g onClick={() => setSelected('rear_delts')} style={{ cursor: 'pointer' }}>
              <ellipse cx="38" cy="56" rx="11" ry="12" fill={fillOf('rear_delts')} stroke={strokeOf('rear_delts')} strokeWidth={strokeWidthOf('rear_delts')} />
              <ellipse cx="102" cy="56" rx="11" ry="12" fill={fillOf('rear_delts')} stroke={strokeOf('rear_delts')} strokeWidth={strokeWidthOf('rear_delts')} />
            </g>
            {/* 背阔肌 */}
            <g onClick={() => setSelected('lats')} style={{ cursor: 'pointer' }}>
              <path d="M44 68 L57 74 L56 102 L47 94 Z" fill={fillOf('lats')} stroke={strokeOf('lats')} strokeWidth={strokeWidthOf('lats')} />
              <path d="M96 68 L83 74 L84 102 L93 94 Z" fill={fillOf('lats')} stroke={strokeOf('lats')} strokeWidth={strokeWidthOf('lats')} />
            </g>
            {/* 下背竖脊肌 */}
            <g onClick={() => setSelected('lower_back')} style={{ cursor: 'pointer' }}>
              <rect x="57" y="76" width="26" height="34" rx="7" fill={fillOf('lower_back')} stroke={strokeOf('lower_back')} strokeWidth={strokeWidthOf('lower_back')} />
            </g>
            {/* 肱三头肌 */}
            <g onClick={() => setSelected('triceps')} style={{ cursor: 'pointer' }}>
              <rect x="27" y="70" width="13" height="32" rx="6" fill={fillOf('triceps')} stroke={strokeOf('triceps')} strokeWidth={strokeWidthOf('triceps')} />
              <rect x="100" y="70" width="13" height="32" rx="6" fill={fillOf('triceps')} stroke={strokeOf('triceps')} strokeWidth={strokeWidthOf('triceps')} />
            </g>
            <rect x="24" y="104" width="11" height="28" rx="5" fill="var(--border-strong)" opacity="0.4" />
            <rect x="105" y="104" width="11" height="28" rx="5" fill="var(--border-strong)" opacity="0.4" />
            {/* 臀部肌群 */}
            <g onClick={() => setSelected('glutes')} style={{ cursor: 'pointer' }}>
              <ellipse cx="59" cy="126" rx="13" ry="15" fill={fillOf('glutes')} stroke={strokeOf('glutes')} strokeWidth={strokeWidthOf('glutes')} />
              <ellipse cx="81" cy="126" rx="13" ry="15" fill={fillOf('glutes')} stroke={strokeOf('glutes')} strokeWidth={strokeWidthOf('glutes')} />
            </g>
            {/* 腘绳肌/小腿 */}
            <g onClick={() => setSelected('hamstrings')} style={{ cursor: 'pointer' }}>
              <rect x="47" y="143" width="18" height="38" rx="8" fill={fillOf('hamstrings')} stroke={strokeOf('hamstrings')} strokeWidth={strokeWidthOf('hamstrings')} />
              <rect x="75" y="143" width="18" height="38" rx="8" fill={fillOf('hamstrings')} stroke={strokeOf('hamstrings')} strokeWidth={strokeWidthOf('hamstrings')} />
              <rect x="49" y="185" width="14" height="33" rx="7" fill={fillOf('hamstrings')} opacity="0.78" />
              <rect x="77" y="185" width="14" height="33" rx="7" fill={fillOf('hamstrings')} opacity="0.78" />
            </g>
          </svg>
        </div>
      </div>

      {/* 选中部位实时详情条 */}
      <div
        style={{
          background: 'var(--bg-subtle)',
          borderRadius: 13,
          padding: '10px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <strong style={{ fontSize: 13.5 }}>{MUSCLE_LABELS[selected]}</strong>
            <span
              className={`badge ${
                active.status === 'fresh'
                  ? 'badge-brand'
                  : active.status === 'recovering'
                    ? 'badge-amber'
                    : 'badge-danger'
              }`}
            >
              {getStatusText(active.status)}
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
            {active.hoursSinceLastTrained !== null
              ? `距上次刺激约 ${active.hoursSinceLastTrained} 小时 · 近 7 天 ${active.recentEffectiveSets} 有效组`
              : '近 5 天未承受高强度负荷，可放心安排主训'}
          </div>
        </div>
        <div
          className="tabular"
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: getRecoveryColor(active.recoveryPct),
            flexShrink: 0,
          }}
        >
          {active.recoveryPct}%
        </div>
      </div>

      {onGenerateFreshWorkout && (
        <button
          type="button"
          className="btn-secondary"
          style={{ width: '100%' }}
          onClick={onGenerateFreshWorkout}
        >
          <Sparkles size={15} />
          按当前满血肌群一键生成加练课表
        </button>
      )}
    </div>
  );
};
