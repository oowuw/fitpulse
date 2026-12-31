import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getExerciseById } from '../data/exercises';
import { createSeedState } from '../data/seedData';
import { calculateMuscleRecovery, MuscleRecoveryStatus } from '../engine/muscleRecovery';
import { generateFreshMuscleWorkout, generatePersonalizedPlan } from '../engine/planGenerator';
import { generateWarmupSets } from '../engine/plateWarmup';
import { estimate1RM, getHistoricalBest1RM } from '../engine/progression';
import { loadAppState, saveAppState } from '../engine/storage';
import { getPresetPlugins } from '../plugins/registry';
import {
  AppState,
  BioFeedback,
  BodyIssueId,
  BodyMetricEntry,
  ColorSchemeMode,
  IssueCheckIn,
  MobilityAssessment,
  MuscleGroup,
  PlannedExercise,
  PlannedSet,
  PluginId,
  SetTag,
  UserProfile,
  WorkoutDayPlan,
  WorkoutSessionLog,
} from '../types/fitness';

export interface ActiveRestTimer {
  totalSec: number;
  remainingSec: number;
  label: string;
}

interface FitnessContextValue {
  state: AppState;
  recoveryMap: Record<MuscleGroup, MuscleRecoveryStatus>;
  colorScheme: ColorSchemeMode;
  setColorScheme: (mode: ColorSchemeMode) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // 当前正在进行的训练会话（未完练前实时编辑）
  activeSessionDay: WorkoutDayPlan | null;
  sessionStartedAt: number | null;
  startWorkoutSession: (day: WorkoutDayPlan) => void;
  startFreshMuscleSession: () => void;
  cancelWorkoutSession: () => void;
  updateSessionSet: (
    plannedExId: string,
    setId: string,
    patch: Partial<PlannedSet>
  ) => void;
  cycleSetTag: (plannedExId: string, setId: string) => void;
  addSetToExercise: (plannedExId: string) => void;
  removeSetFromExercise: (plannedExId: string, setId: string) => void;
  injectWarmupSets: (plannedExId: string) => void;
  swapSessionExercise: (plannedExId: string, newExerciseId: string, reason?: string) => void;
  toggleSupersetWithNext: (plannedExId: string) => void;
  addExerciseToSession: (exerciseId: string) => void;
  finishWorkoutSession: (feedback: BioFeedback) => WorkoutSessionLog | null;

  // 组间休息倒计时
  restTimer: ActiveRestTimer | null;
  triggerRestTimer: (seconds: number, label: string) => void;
  adjustRestTimer: (deltaSec: number) => void;
  dismissRestTimer: () => void;

  // 计划与新手向导
  applyOnboardingProfile: (profile: UserProfile) => void;
  swapPlanExercise: (dayId: string, plannedExId: string, newExerciseId: string) => void;
  addExerciseToPlanDay: (dayId: string, exerciseId: string) => void;
  removeExerciseFromPlanDay: (dayId: string, plannedExId: string) => void;
  toggleDeloadWeek: () => void;

  // 身体问题与活动度改善
  toggleTrackedIssue: (issueId: BodyIssueId) => void;
  addIssueCheckIn: (issueId: BodyIssueId, checkIn: IssueCheckIn) => void;
  recordRehabCompletedToday: () => void;
  addMobilityAssessment: (assessment: Omit<MobilityAssessment, 'id'>) => void;

  // 体测指标
  addBodyMetric: (entry: BodyMetricEntry) => void;

  // 插件与数据管理
  togglePlugin: (pluginId: PluginId) => void;
  applyPluginPreset: (mode: 'beginner' | 'pro') => void;
  updatePluginConfig: (pluginId: PluginId, patch: Record<string, number | boolean | string>) => void;
  importFullState: (nextState: AppState) => void;
  resetToDemoData: () => void;
  resetToFreshBeginner: () => void;
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

const TAG_ORDER: SetTag[] = ['N', 'W', 'D', 'F'];

function getInitialColorScheme(): ColorSchemeMode {
  try {
    const saved = localStorage.getItem('fitpulse-color-scheme');
    if (saved === 'dark' || saved === 'light' || saved === 'light dark') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export const FitnessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [colorScheme, setColorSchemeState] = useState<ColorSchemeMode>(() => getInitialColorScheme());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeSessionDay, setActiveSessionDay] = useState<WorkoutDayPlan | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [restTimer, setRestTimer] = useState<ActiveRestTimer | null>(null);

  // 持久化状态
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // 同步 <meta name="color-scheme"> 与多标签页 storage 事件
  const setColorScheme = useCallback((mode: ColorSchemeMode) => {
    setColorSchemeState(mode);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', mode);
    try {
      localStorage.setItem('fitpulse-color-scheme', mode);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'fitpulse-color-scheme' && e.newValue) {
        const val = e.newValue as ColorSchemeMode;
        if (val === 'light' || val === 'dark' || val === 'light dark') {
          setColorSchemeState(val);
          const meta = document.querySelector('meta[name="color-scheme"]');
          if (meta) meta.setAttribute('content', val);
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const recoveryMap = useMemo(() => calculateMuscleRecovery(state.logs), [state.logs]);

  const triggerRestTimer = useCallback((seconds: number, label: string) => {
    setRestTimer({
      totalSec: seconds,
      remainingSec: seconds,
      label,
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSec: number) => {
    setRestTimer((prev) => {
      if (!prev) return null;
      const next = Math.max(5, prev.remainingSec + deltaSec);
      return {
        ...prev,
        remainingSec: next,
        totalSec: Math.max(prev.totalSec, next),
      };
    });
  }, []);

  const dismissRestTimer = useCallback(() => setRestTimer(null), []);

  const startWorkoutSession = useCallback((day: WorkoutDayPlan) => {
    // 深拷贝一份供实时打卡，保留原计划干净
    const cloned: WorkoutDayPlan = JSON.parse(JSON.stringify(day));
    cloned.exercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        s.completed = false;
      });
    });
    setActiveSessionDay(cloned);
    setSessionStartedAt(Date.now());
  }, []);

  const startFreshMuscleSession = useCallback(() => {
    const freshOrder = Object.values(recoveryMap)
      .sort((a, b) => b.recoveryPct - a.recoveryPct)
      .map((m) => m.muscle);
    const day = generateFreshMuscleWorkout(
      freshOrder,
      state.profile,
      state.plugins.joint_shield.enabled
    );
    startWorkoutSession(day);
    showToast('已基于满血肌群生成今日智能替代课表');
  }, [recoveryMap, state.profile, state.plugins.joint_shield.enabled, startWorkoutSession, showToast]);

  const cancelWorkoutSession = useCallback(() => {
    setActiveSessionDay(null);
    setSessionStartedAt(null);
    setRestTimer(null);
  }, []);

  const updateSessionSet = useCallback(
    (plannedExId: string, setId: string, patch: Partial<PlannedSet>) => {
      setActiveSessionDay((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: prev.exercises.map((ex) =>
            ex.id !== plannedExId
              ? ex
              : {
                  ...ex,
                  sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
                }
          ),
        };
      });
    },
    []
  );

  const cycleSetTag = useCallback((plannedExId: string, setId: string) => {
    setActiveSessionDay((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id !== plannedExId
            ? ex
            : {
                ...ex,
                sets: ex.sets.map((s) => {
                  if (s.id !== setId) return s;
                  const nextTag = TAG_ORDER[(TAG_ORDER.indexOf(s.tag) + 1) % TAG_ORDER.length];
                  return { ...s, tag: nextTag };
                }),
              }
        ),
      };
    });
  }, []);

  const addSetToExercise = useCallback((plannedExId: string) => {
    setActiveSessionDay((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== plannedExId) return ex;
          const last = ex.sets[ex.sets.length - 1];
          const newSet: PlannedSet = {
            id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            tag: 'N',
            targetWeight: last?.weight ?? 10,
            targetReps: last?.reps ?? 10,
            weight: last?.weight ?? 10,
            reps: last?.reps ?? 10,
            rir: 2,
            completed: false,
          };
          return { ...ex, sets: [...ex.sets, newSet] };
        }),
      };
    });
  }, []);

  const removeSetFromExercise = useCallback((plannedExId: string, setId: string) => {
    setActiveSessionDay((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id !== plannedExId || ex.sets.length <= 1
            ? ex
            : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
        ),
      };
    });
  }, []);

  const injectWarmupSets = useCallback(
    (plannedExId: string) => {
      setActiveSessionDay((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: prev.exercises.map((ex) => {
            if (ex.id !== plannedExId) return ex;
            const firstWorking = ex.sets.find((s) => s.tag !== 'W') ?? ex.sets[0];
            const def = getExerciseById(ex.exerciseId);
            const warmups = generateWarmupSets(firstWorking?.weight ?? 20, !!def.isBarbell);
            const existingNonWarmup = ex.sets.filter((s) => s.tag !== 'W');
            return { ...ex, sets: [...warmups, ...existingNonWarmup] };
          }),
        };
      });
      showToast('已生成阶梯热身组（W），不计入正式训练容量');
    },
    [showToast]
  );

  const swapSessionExercise = useCallback(
    (plannedExId: string, newExerciseId: string, reason?: string) => {
      const nextDef = getExerciseById(newExerciseId);
      setActiveSessionDay((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: prev.exercises.map((ex) => {
            if (ex.id !== plannedExId) return ex;
            return {
              ...ex,
              exerciseId: newExerciseId,
              restSec: nextDef.defaultRestSec,
              swappedReason: reason ?? '训练中已智能替换为安全/可用动作',
              sets: ex.sets.map((s) => ({
                ...s,
                weight: nextDef.isBodyweight ? 0 : s.weight > 0 ? s.weight : 12,
                completed: false,
              })),
            };
          }),
        };
      });
      showToast(`已切换为「${nextDef.name}」`);
    },
    [showToast]
  );

  const toggleSupersetWithNext = useCallback(
    (plannedExId: string) => {
      setActiveSessionDay((prev) => {
        if (!prev) return prev;
        const idx = prev.exercises.findIndex((e) => e.id === plannedExId);
        if (idx < 0 || idx >= prev.exercises.length - 1) return prev;
        const nextList = [...prev.exercises];
        const curr = nextList[idx];
        const next = nextList[idx + 1];

        if (curr.supersetGroup && curr.supersetGroup === next.supersetGroup) {
          nextList[idx] = { ...curr, supersetGroup: undefined };
          nextList[idx + 1] = { ...next, supersetGroup: undefined };
          showToast('已取消超级组关联');
        } else {
          const groupLabel = curr.supersetGroup || String.fromCharCode(65 + (idx % 6));
          nextList[idx] = { ...curr, supersetGroup: groupLabel };
          nextList[idx + 1] = { ...next, supersetGroup: groupLabel };
          showToast(`已绑定超级组 ${groupLabel}（背靠背连做）`);
        }
        return { ...prev, exercises: nextList };
      });
    },
    [showToast]
  );

  const addExerciseToSession = useCallback(
    (exerciseId: string) => {
      const def = getExerciseById(exerciseId);
      const newEx: PlannedExercise = {
        id: `pe-live-${Date.now()}`,
        exerciseId: def.id,
        restSec: def.defaultRestSec,
        sets: [1, 2, 3].map((n) => ({
          id: `s-live-${Date.now()}-${n}`,
          tag: 'N',
          targetWeight: def.isBodyweight ? 0 : 15,
          targetReps: 10,
          weight: def.isBodyweight ? 0 : 15,
          reps: 10,
          rir: 2,
          completed: false,
        })),
      };
      setActiveSessionDay((prev) =>
        prev ? { ...prev, exercises: [...prev.exercises, newEx] } : prev
      );
      showToast(`已加入「${def.name}」`);
    },
    [showToast]
  );

  const finishWorkoutSession = useCallback(
    (feedback: BioFeedback): WorkoutSessionLog | null => {
      if (!activeSessionDay) return null;
      const durationMin = Math.max(
        5,
        Math.round(((Date.now() - (sessionStartedAt ?? Date.now())) / 60000) || activeSessionDay.estimatedMin)
      );

      let totalVolumeKg = 0;
      let totalEffectiveSets = 0;
      const prHits: WorkoutSessionLog['prHits'] = [];

      const loggedExercises = activeSessionDay.exercises
        .map((ex) => {
          const completedSets = ex.sets.filter((s) => s.completed);
          const workingSets = completedSets.filter((s) => s.tag !== 'W');
          const def = getExerciseById(ex.exerciseId);

          let sessionBest1RM = 0;
          workingSets.forEach((s) => {
            totalEffectiveSets += 1;
            const effectiveLoad = def.isBodyweight ? state.profile.bodyWeightKg * 0.45 : s.weight;
            totalVolumeKg += Math.round(effectiveLoad * s.reps);
            const est = estimate1RM(s.weight, s.reps);
            if (est > sessionBest1RM) sessionBest1RM = est;
          });

          if (sessionBest1RM > 0) {
            const prevBest = getHistoricalBest1RM(ex.exerciseId, state.logs);
            if (sessionBest1RM > prevBest) {
              prHits.push({
                exerciseId: ex.exerciseId,
                exerciseName: def.name,
                newEst1RM: sessionBest1RM,
                previousEst1RM: prevBest,
              });
            }
          }

          return {
            exerciseId: ex.exerciseId,
            supersetGroup: ex.supersetGroup,
            sets: completedSets.map((s) => ({
              tag: s.tag,
              weight: s.weight,
              reps: s.reps,
              rir: s.rir,
              completed: true,
            })),
          };
        })
        .filter((e) => e.sets.length > 0);

      const log: WorkoutSessionLog = {
        id: `log-${Date.now()}`,
        date: new Date().toISOString(),
        dayPlanId: activeSessionDay.id,
        title: activeSessionDay.title,
        durationMin,
        totalVolumeKg,
        totalEffectiveSets,
        prHits,
        exercises: loggedExercises,
        bioFeedback: feedback,
      };

      setState((prev) => ({
        ...prev,
        logs: [...prev.logs, log],
      }));
      setActiveSessionDay(null);
      setSessionStartedAt(null);
      setRestTimer(null);
      return log;
    },
    [activeSessionDay, sessionStartedAt, state.logs, state.profile.bodyWeightKg]
  );

  const applyOnboardingProfile = useCallback(
    (profile: UserProfile) => {
      setState((prev) => {
        const nextPlan = generatePersonalizedPlan(profile, prev.plugins.joint_shield.enabled);
        const today = new Date().toISOString().slice(0, 10);
        const existingMap = new Map(prev.trackedIssues.map((i) => [i.issueId, i]));
        const nextTracked = profile.activeIssues.map(
          (id) =>
            existingMap.get(id) ?? {
              issueId: id,
              startedAt: today,
              targetScore: 1,
              checkIns: [
                {
                  date: today,
                  painScore: 5,
                  stiffnessScore: 5,
                  completedMicroRoutine: false,
                  note: '初始建档基准记录',
                },
              ],
            }
        );

        return {
          ...prev,
          profile: { ...profile, onboardingCompleted: true },
          plan: nextPlan,
          trackedIssues: nextTracked,
        };
      });
      setActiveSessionDay(null);
      showToast('已生成专属科学训练计划与体态护盾配置！');
    },
    [showToast]
  );

  const swapPlanExercise = useCallback(
    (dayId: string, plannedExId: string, newExerciseId: string) => {
      const def = getExerciseById(newExerciseId);
      setState((prev) => ({
        ...prev,
        plan: {
          ...prev.plan,
          days: prev.plan.days.map((d) =>
            d.id !== dayId
              ? d
              : {
                  ...d,
                  exercises: d.exercises.map((ex) =>
                    ex.id !== plannedExId
                      ? ex
                      : {
                          ...ex,
                          exerciseId: newExerciseId,
                          restSec: def.defaultRestSec,
                          swappedReason: '已在计划中手动替换为更安全/合适动作',
                        }
                  ),
                }
          ),
        },
      }));
      showToast(`计划已更新为「${def.name}」`);
    },
    [showToast]
  );

  const addExerciseToPlanDay = useCallback(
    (dayId: string, exerciseId: string) => {
      const def = getExerciseById(exerciseId);
      setState((prev) => ({
        ...prev,
        plan: {
          ...prev.plan,
          days: prev.plan.days.map((d) =>
            d.id !== dayId
              ? d
              : {
                  ...d,
                  isRestDay: false,
                  exercises: [
                    ...d.exercises,
                    {
                      id: `pe-${Date.now()}`,
                      exerciseId: def.id,
                      restSec: def.defaultRestSec,
                      sets: [1, 2, 3].map((n) => ({
                        id: `s-${Date.now()}-${n}`,
                        tag: 'N',
                        targetWeight: def.isBodyweight ? 0 : 16,
                        targetReps: 10,
                        weight: def.isBodyweight ? 0 : 16,
                        reps: 10,
                        rir: 2,
                        completed: false,
                      })),
                    },
                  ],
                }
          ),
        },
      }));
      showToast(`已添加「${def.name}」到训练日`);
    },
    [showToast]
  );

  const removeExerciseFromPlanDay = useCallback(
    (dayId: string, plannedExId: string) => {
      setState((prev) => ({
        ...prev,
        plan: {
          ...prev.plan,
          days: prev.plan.days.map((d) =>
            d.id !== dayId
              ? d
              : { ...d, exercises: d.exercises.filter((e) => e.id !== plannedExId) }
          ),
        },
      }));
      showToast('已从该训练日移除动作');
    },
    [showToast]
  );

  const toggleDeloadWeek = useCallback(() => {
    setState((prev) => {
      const nextDeload = !prev.plan.isDeloadWeek;
      showToast(nextDeload ? '已切换为减载恢复周（建议降低 15% 负荷与 1 组）' : '已恢复常规渐进负荷周');
      return {
        ...prev,
        plan: { ...prev.plan, isDeloadWeek: nextDeload },
      };
    });
  }, [showToast]);

  const toggleTrackedIssue = useCallback(
    (issueId: BodyIssueId) => {
      setState((prev) => {
        const exists = prev.trackedIssues.some((i) => i.issueId === issueId);
        const today = new Date().toISOString().slice(0, 10);
        if (exists) {
          return {
            ...prev,
            profile: {
              ...prev.profile,
              activeIssues: prev.profile.activeIssues.filter((id) => id !== issueId),
            },
            trackedIssues: prev.trackedIssues.filter((i) => i.issueId !== issueId),
          };
        }
        return {
          ...prev,
          profile: {
            ...prev.profile,
            activeIssues: [...prev.profile.activeIssues, issueId],
          },
          trackedIssues: [
            ...prev.trackedIssues,
            {
              issueId,
              startedAt: today,
              targetScore: 1,
              checkIns: [
                {
                  date: today,
                  painScore: 5,
                  stiffnessScore: 5,
                  completedMicroRoutine: false,
                  note: '新增身体问题追踪档案',
                },
              ],
            },
          ],
        };
      });
      showToast('已更新身体问题追踪与关节护盾规则');
    },
    [showToast]
  );

  const addIssueCheckIn = useCallback(
    (issueId: BodyIssueId, checkIn: IssueCheckIn) => {
      setState((prev) => ({
        ...prev,
        trackedIssues: prev.trackedIssues.map((item) => {
          if (item.issueId !== issueId) return item;
          const filtered = item.checkIns.filter((c) => c.date !== checkIn.date);
          return {
            ...item,
            checkIns: [...filtered, checkIn].sort((a, b) => a.date.localeCompare(b.date)),
          };
        }),
      }));
      showToast('已记录今日不适度与僵硬评分');
    },
    [showToast]
  );

  const recordRehabCompletedToday = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      completedRehabDates: prev.completedRehabDates.includes(today)
        ? prev.completedRehabDates
        : [...prev.completedRehabDates, today],
    }));
    showToast('太棒了！今日 5 分钟体态微矫正已完成打卡');
  }, [showToast]);

  const addMobilityAssessment = useCallback(
    (assessment: Omit<MobilityAssessment, 'id'>) => {
      setState((prev) => ({
        ...prev,
        mobilityAssessments: [
          ...prev.mobilityAssessments,
          { ...assessment, id: `mob-${Date.now()}` },
        ],
      }));
      showToast(`活动度自测已保存：综合评分 ${assessment.overallScore}%`);
    },
    [showToast]
  );

  const addBodyMetric = useCallback(
    (entry: BodyMetricEntry) => {
      setState((prev) => {
        const filtered = prev.bodyMetrics.filter((m) => m.date !== entry.date);
        return {
          ...prev,
          profile: { ...prev.profile, bodyWeightKg: entry.weightKg },
          bodyMetrics: [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date)),
        };
      });
      showToast('身体指标已更新');
    },
    [showToast]
  );

  const togglePlugin = useCallback(
    (pluginId: PluginId) => {
      setState((prev) => {
        const nextEnabled = !prev.plugins[pluginId].enabled;
        return {
          ...prev,
          plugins: {
            ...prev.plugins,
            [pluginId]: { ...prev.plugins[pluginId], enabled: nextEnabled },
          },
        };
      });
    },
    []
  );

  const applyPluginPreset = useCallback(
    (mode: 'beginner' | 'pro') => {
      setState((prev) => ({
        ...prev,
        plugins: getPresetPlugins(mode),
      }));
      showToast(mode === 'beginner' ? '已切换为「新手极简插件组合」' : '已开启「硬核进阶全插件模式」');
    },
    [showToast]
  );

  const updatePluginConfig = useCallback(
    (pluginId: PluginId, patch: Record<string, number | boolean | string>) => {
      setState((prev) => ({
        ...prev,
        plugins: {
          ...prev.plugins,
          [pluginId]: {
            ...prev.plugins[pluginId],
            config: { ...(prev.plugins[pluginId].config ?? {}), ...patch },
          },
        },
      }));
    },
    []
  );

  const importFullState = useCallback(
    (nextState: AppState) => {
      setState(nextState);
      setActiveSessionDay(null);
      showToast('备份数据已成功恢复！');
    },
    [showToast]
  );

  const resetToDemoData = useCallback(() => {
    setState(createSeedState());
    setActiveSessionDay(null);
    showToast('已恢复长期锻炼者多周演示数据');
  }, [showToast]);

  const resetToFreshBeginner = useCallback(() => {
    const freshProfile: UserProfile = {
      name: '新伙伴',
      bodyWeightKg: 65,
      goal: 'posture_rehab',
      experience: 'beginner',
      scene: 'home_dumbbell',
      daysPerWeek: 3,
      sessionMinutes: 35,
      activeIssues: ['rounded_shoulders'],
      onboardingCompleted: false,
    };
    const today = new Date().toISOString().slice(0, 10);
    setState({
      version: 1,
      profile: freshProfile,
      plan: generatePersonalizedPlan(freshProfile, true),
      logs: [],
      trackedIssues: [
        {
          issueId: 'rounded_shoulders',
          startedAt: today,
          targetScore: 1,
          checkIns: [
            {
              date: today,
              painScore: 5,
              stiffnessScore: 6,
              completedMicroRoutine: false,
              note: '初次自评',
            },
          ],
        },
      ],
      mobilityAssessments: [],
      bodyMetrics: [{ date: today, weightKg: 65 }],
      plugins: getPresetPlugins('beginner'),
      completedRehabDates: [],
    });
    setActiveSessionDay(null);
    showToast('已切换为「零记录新手模式」');
  }, [showToast]);

  return (
    <FitnessContext.Provider
      value={{
        state,
        recoveryMap,
        colorScheme,
        setColorScheme,
        toastMessage,
        showToast,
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
        restTimer,
        triggerRestTimer,
        adjustRestTimer,
        dismissRestTimer,
        applyOnboardingProfile,
        swapPlanExercise,
        addExerciseToPlanDay,
        removeExerciseFromPlanDay,
        toggleDeloadWeek,
        toggleTrackedIssue,
        addIssueCheckIn,
        recordRehabCompletedToday,
        addMobilityAssessment,
        addBodyMetric,
        togglePlugin,
        applyPluginPreset,
        updatePluginConfig,
        importFullState,
        resetToDemoData,
        resetToFreshBeginner,
      }}
    >
      {children}
    </FitnessContext.Provider>
  );
};

export function useFitness(): FitnessContextValue {
  const ctx = useContext(FitnessContext);
  if (!ctx) throw new Error('useFitness must be used within FitnessProvider');
  return ctx;
}
