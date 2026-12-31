import React from 'react';
import { MOBILITY_JOINTS } from '../data/bodyIssues';
import { MobilityJointId } from '../types/fitness';

interface TrendPoint {
  label: string;
  value: number;
}

export const TrendLineChart: React.FC<{
  points: TrendPoint[];
  unit?: string;
  color?: string;
  height?: number;
  invertGood?: boolean;
}> = ({ points, unit = '', color = 'var(--brand)', height = 112 }) => {
  if (points.length === 0) {
    return (
      <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '16px 0', textAlign: 'center' }}>
        暂无趋势记录，打卡后自动生成曲线
      </div>
    );
  }

  const width = 320;
  const padX = 24;
  const padTop = 18;
  const padBottom = 24;
  const vals = points.map((p) => p.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = Math.max(1, maxVal - minVal);
  const yMin = Math.max(0, minVal - span * 0.18);
  const yMax = maxVal + span * 0.18;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const ratio = (p.value - yMin) / Math.max(0.01, yMax - yMin);
    const y = height - padBottom - ratio * (height - padTop - padBottom);
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ overflow: 'visible' }}>
      <line
        x1={padX}
        y1={height - padBottom}
        x2={width - padX}
        y2={height - padBottom}
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />
      {areaPath && <path d={areaPath} fill={color} opacity="0.12" />}
      {coords.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {coords.map((c, idx) => (
        <g key={`${c.label}-${idx}`}>
          <circle cx={c.x} cy={c.y} r="4.2" fill="var(--bg-surface)" stroke={color} strokeWidth="2.4" />
          <text
            x={c.x}
            y={c.y - 8}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="var(--text-primary)"
          >
            {c.value}
            {unit}
          </text>
          <text
            x={c.x}
            y={height - 6}
            textAnchor="middle"
            fontSize="9.5"
            fill="var(--text-muted)"
          >
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

export const WeeklyVolumeBarChart: React.FC<{
  bars: { label: string; volumeKg: number }[];
}> = ({ bars }) => {
  if (bars.length === 0) {
    return (
      <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '14px 0', textAlign: 'center' }}>
        完成训练后将在此展示每次有效容量对比
      </div>
    );
  }
  const maxVol = Math.max(1000, ...bars.map((b) => b.volumeKg));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${bars.length}, 1fr)`,
        alignItems: 'end',
        gap: 8,
        height: 118,
        paddingTop: 18,
      }}
    >
      {bars.map((b, i) => {
        const pct = Math.max(10, Math.round((b.volumeKg / maxVol) * 100));
        const isLatest = i === bars.length - 1;
        return (
          <div
            key={`${b.label}-${i}`}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}
          >
            <span className="tabular" style={{ fontSize: 10, fontWeight: 700, color: isLatest ? 'var(--brand)' : 'var(--text-secondary)' }}>
              {(b.volumeKg / 1000).toFixed(1)}t
            </span>
            <div
              style={{
                width: '100%',
                maxWidth: 34,
                height: `${pct * 0.72}%`,
                minHeight: 10,
                borderRadius: '8px 8px 4px 4px',
                background: isLatest ? 'var(--brand)' : 'color-mix(in srgb, var(--brand) 38%, var(--bg-subtle))',
              }}
            />
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{b.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export const ActivityHeatmap28: React.FC<{
  workoutDates: Set<string>;
  rehabDates: Set<string>;
}> = ({ workoutDates, rehabDates }) => {
  const days = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const iso = d.toISOString().slice(0, 10);
    const hasW = workoutDates.has(iso);
    const hasR = rehabDates.has(iso);
    return {
      iso,
      dayNum: d.getDate(),
      level: hasW && hasR ? 3 : hasW ? 2 : hasR ? 1 : 0,
    };
  });

  const bgMap = [
    'var(--bg-subtle)',
    'color-mix(in srgb, var(--amber) 45%, var(--bg-subtle))',
    'color-mix(in srgb, var(--brand) 65%, var(--bg-subtle))',
    'var(--brand)',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
        {days.map((d) => (
          <div
            key={d.iso}
            title={`${d.iso}${d.level === 3 ? '（训练+矫正）' : d.level === 2 ? '（力量训练）' : d.level === 1 ? '（微矫正）' : '（休息）'}`}
            style={{
              aspectRatio: '1',
              borderRadius: 7,
              background: bgMap[d.level],
              color: d.level >= 2 ? 'var(--brand-contrast)' : 'var(--text-muted)',
              fontSize: 10,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            className="tabular"
          >
            {d.dayNum}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
        <span>近 28 天打卡日历</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <span>● 绿=力量</span>
          <span>● 橙=微矫正</span>
        </div>
      </div>
    </div>
  );
};

export const MobilityRadarChart: React.FC<{
  current: Record<MobilityJointId, number>;
  baseline?: Record<MobilityJointId, number>;
}> = ({ current, baseline }) => {
  const cx = 120;
  const cy = 104;
  const maxR = 72;
  const joints = MOBILITY_JOINTS;

  const pointAt = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / joints.length - Math.PI / 2;
    const r = (pct / 100) * maxR;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPolygon = (scores: Record<MobilityJointId, number>) =>
    joints
      .map((j, i) => {
        const pt = pointAt(i, scores[j.id] ?? 50);
        return `${pt.x},${pt.y}`;
      })
      .join(' ');

  return (
    <svg viewBox="0 0 240 208" width="100%" height="202" role="img" aria-label="6关节活动度雷达图">
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={joints
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
      ))}
      {joints.map((j, i) => {
        const outer = pointAt(i, 100);
        const lbl = pointAt(i, 124);
        return (
          <g key={j.id}>
            <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="var(--border-subtle)" strokeWidth="1" />
            <text
              x={lbl.x}
              y={lbl.y + 3}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="var(--text-secondary)"
            >
              {j.name}
            </text>
          </g>
        );
      })}
      {baseline && (
        <polygon
          points={toPolygon(baseline)}
          fill="var(--amber)"
          fillOpacity="0.14"
          stroke="var(--amber)"
          strokeWidth="1.6"
          strokeDasharray="3 3"
        />
      )}
      <polygon
        points={toPolygon(current)}
        fill="var(--brand)"
        fillOpacity="0.22"
        stroke="var(--brand)"
        strokeWidth="2.4"
      />
    </svg>
  );
};
