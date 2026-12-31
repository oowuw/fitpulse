import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { MOBILITY_JOINTS } from '../data/bodyIssues';
import { useFitness } from '../store/FitnessContext';
import { MobilityJointId } from '../types/fitness';
import { NativeDialog } from './NativeDialog';

interface MobilityTestModalProps {
  open: boolean;
  onClose: () => void;
}

export const MobilityTestModal: React.FC<MobilityTestModalProps> = ({ open, onClose }) => {
  const { addMobilityAssessment } = useFitness();
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<Record<MobilityJointId, number>>({
    thoracic: 60,
    shoulder: 62,
    hip_flexor: 62,
    ankle: 60,
    core_control: 64,
    cervical: 62,
  });

  React.useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  const currentJoint = MOBILITY_JOINTS[index];
  const isLast = index === MOBILITY_JOINTS.length - 1;

  const handleComplete = () => {
    const values = Object.values(scores);
    const overallScore = Math.round(values.reduce((s, v) => s + v, 0) / values.length);
    addMobilityAssessment({
      date: new Date().toISOString().slice(0, 10),
      overallScore,
      jointScores: { ...scores },
    });
    onClose();
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={`GOWOD 风格关节活动度自测 (${index + 1}/${MOBILITY_JOINTS.length})`}
      variant="sheet"
    >
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${((index + 1) / MOBILITY_JOINTS.length) * 100}%` }}
        />
      </div>

      <div className="card" style={{ background: 'var(--bg-subtle)', boxShadow: 'none' }}>
        <div className="badge badge-brand" style={{ marginBottom: 6 }}>
          测试部位：{currentJoint.name}
        </div>
        <div style={{ fontSize: 13.5, lineHeight: 1.6, fontWeight: 600 }}>
          {currentJoint.testInstruction}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {currentJoint.levels.map((lvl) => {
          const selected = scores[currentJoint.id] === lvl.score;
          return (
            <button
              key={lvl.label}
              type="button"
              onClick={() =>
                setScores((prev) => ({ ...prev, [currentJoint.id]: lvl.score }))
              }
              style={{
                textAlign: 'left',
                padding: '11px 13px',
                borderRadius: 13,
                border: selected ? '1.5px solid var(--brand)' : '1px solid var(--border-subtle)',
                background: selected ? 'var(--brand-soft)' : 'var(--bg-surface)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{lvl.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {lvl.desc}
                </div>
              </div>
              <span className="badge badge-neutral tabular">{lvl.score}分</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {index > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIndex((i) => i - 1)}
          >
            <ArrowLeft size={15} />
            上一项
          </button>
        )}
        {!isLast ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIndex((i) => i + 1)}
          >
            下一关节
            <ArrowRight size={15} />
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={handleComplete}>
            <CheckCircle2 size={16} />
            生成我的活动度评分报告
          </button>
        )}
      </div>
    </NativeDialog>
  );
};
