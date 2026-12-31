import React, { useMemo, useState } from 'react';
import { calculateBarbellPlates } from '../engine/plateWarmup';
import { NativeDialog } from './NativeDialog';

interface PlateCalculatorModalProps {
  open: boolean;
  initialWeightKg: number;
  defaultBarWeightKg?: number;
  onClose: () => void;
  onApplyWeight?: (weightKg: number) => void;
}

const QUICK_WEIGHTS = [40, 50, 60, 65, 70, 80, 90, 100];

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  open,
  initialWeightKg,
  defaultBarWeightKg = 20,
  onClose,
  onApplyWeight,
}) => {
  const [targetWeight, setTargetWeight] = useState<number>(Math.max(20, initialWeightKg || 60));
  const [barWeight, setBarWeight] = useState<number>(defaultBarWeightKg);

  React.useEffect(() => {
    if (open) {
      setTargetWeight(Math.max(barWeight, initialWeightKg || 60));
    }
  }, [open, initialWeightKg, barWeight]);

  const result = useMemo(
    () => calculateBarbellPlates(targetWeight, barWeight),
    [targetWeight, barWeight]
  );

  const flatSidePlates = useMemo(() => {
    const arr: { weightKg: number; color: string; heightPct: number }[] = [];
    result.platesPerSide.forEach((p) => {
      for (let i = 0; i < p.countPerSide; i++) {
        arr.push({ weightKg: p.weightKg, color: p.color, heightPct: p.heightPct });
      }
    });
    return arr;
  }, [result.platesPerSide]);

  return (
    <NativeDialog open={open} onClose={onClose} title="杠铃配重片可视化计算器" variant="sheet">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* 目标重量输入 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>目标总重量（含杠铃杆）</div>
            <div className="tabular" style={{ fontSize: 28, fontWeight: 900, color: 'var(--brand)' }}>
              {targetWeight} <span style={{ fontSize: 14 }}>kg</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setTargetWeight((w) => Math.max(barWeight, w - 2.5))}
            >
              -2.5
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setTargetWeight((w) => Math.min(260, w + 2.5))}
            >
              +2.5
            </button>
          </div>
        </div>

        <input
          type="range"
          className="range-slider"
          min={barWeight}
          max={180}
          step={2.5}
          value={Math.min(180, targetWeight)}
          onChange={(e) => setTargetWeight(Number(e.target.value))}
          aria-label="拖动调整目标杠铃重量"
        />

        {/* 快捷重量与杠铃杆选择 */}
        <div className="chip-row">
          {QUICK_WEIGHTS.map((w) => (
            <button
              key={w}
              type="button"
              className={`chip-btn tabular ${targetWeight === w ? 'selected' : ''}`}
              onClick={() => setTargetWeight(w)}
            >
              {w}kg
            </button>
          ))}
        </div>

        <div className="segment-control">
          {[
            { label: '标准奥杆 20kg', val: 20 },
            { label: '女子/轻杆 15kg', val: 15 },
            { label: '史密斯/空杆 10kg', val: 10 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={`segment-btn ${barWeight === opt.val ? 'active' : ''}`}
              onClick={() => {
                setBarWeight(opt.val);
                if (targetWeight < opt.val) setTargetWeight(opt.val);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 彩色竞技杠铃片横截面图 */}
        <div
          style={{
            background: 'var(--bg-subtle)',
            borderRadius: 16,
            padding: '20px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
            单侧需装配 <span className="tabular" style={{ color: 'var(--text-primary)' }}>{result.perSideKg} kg</span>
          </div>

          <div
            style={{
              width: '100%',
              height: 86,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            {/* 中心杠铃杆 */}
            <div
              style={{
                position: 'absolute',
                left: 8,
                right: 8,
                height: 10,
                borderRadius: 99,
                background: 'linear-gradient(180deg, #94a3b8, #475569)',
              }}
            />
            {/* 左侧配片（镜像） */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3, zIndex: 1, marginRight: 52 }}>
              {[...flatSidePlates].reverse().map((p, idx) => (
                <div
                  key={`l-${idx}`}
                  style={{
                    width: p.weightKg >= 15 ? 16 : 12,
                    height: `${Math.round(p.heightPct * 0.78)}px`,
                    borderRadius: 4,
                    background: p.color,
                    border: '1px solid rgba(255,255,255,0.3)',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                  }}
                />
              ))}
              <div style={{ width: 7, height: 22, borderRadius: 2, background: '#64748b' }} />
            </div>

            {/* 右侧配片 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3, zIndex: 1 }}>
              <div style={{ width: 7, height: 22, borderRadius: 2, background: '#64748b' }} />
              {flatSidePlates.map((p, idx) => (
                <div
                  key={`r-${idx}`}
                  style={{
                    width: p.weightKg >= 15 ? 16 : 12,
                    height: `${Math.round(p.heightPct * 0.78)}px`,
                    borderRadius: 4,
                    background: p.color,
                    border: '1px solid rgba(255,255,255,0.3)',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </div>
          </div>

          {result.platesPerSide.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>空杆即可，无需额外挂片</div>
          ) : (
            <div className="chip-row" style={{ justifyContent: 'center' }}>
              {result.platesPerSide.map((p) => (
                <span
                  key={p.weightKg}
                  className="badge tabular"
                  style={{ background: p.color, color: '#ffffff', padding: '5px 10px' }}
                >
                  {p.weightKg}kg × {p.countPerSide} 片/侧
                </span>
              ))}
            </div>
          )}

          {result.remainderKg > 0 && (
            <div style={{ fontSize: 11.5, color: 'var(--amber)' }}>
              当前最小标准片为 1.25kg，实际最接近总重为 {result.achievableWeightKg}kg
            </div>
          )}
        </div>

        {onApplyWeight && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onApplyWeight(result.achievableWeightKg);
              onClose();
            }}
          >
            应用 {result.achievableWeightKg} kg 到当前动作
          </button>
        )}
      </div>
    </NativeDialog>
  );
};
