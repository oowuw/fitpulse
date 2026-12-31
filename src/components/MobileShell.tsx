import React from 'react';
import {
  Activity,
  BarChart3,
  CalendarRange,
  Dumbbell,
  Moon,
  Plug,
  Sun,
  WifiOff,
} from 'lucide-react';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import { useFitness } from '../store/FitnessContext';
import { TabKey } from '../types/fitness';
import { RestTimerOverlay } from './RestTimerOverlay';

interface MobileShellProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenPlugins: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { key: TabKey; label: string; desc: string; icon: React.ReactNode }[] = [
  { key: 'today', label: '今日训练', desc: '实时打卡、肌群热力图与自调节', icon: <Dumbbell size={20} /> },
  { key: 'plan', label: '科学计划', desc: '30 秒定制周课表与关节护盾动作库', icon: <CalendarRange size={20} /> },
  { key: 'rehab', label: '身体改善', desc: '活动度雷达图、VAS 曲线与 5 分钟跟练', icon: <Activity size={20} /> },
  { key: 'progress', label: '长期进度', desc: '28 天热力图、1RM 段位与历史日志', icon: <BarChart3 size={20} /> },
];

export const MobileShell: React.FC<MobileShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenPlugins,
  children,
}) => {
  const { state, colorScheme, setColorScheme, toastMessage, activeSessionDay, restTimer } = useFitness();
  const offline = useOfflineStatus();
  const enabledPlugins = Object.values(state.plugins).filter((p) => p.enabled).length;
  const isDarkRendered =
    colorScheme === 'dark' ||
    (colorScheme === 'light dark' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleQuickTheme = () => {
    setColorScheme(isDarkRendered ? 'light' : 'dark');
  };

  const activeNavMeta = NAV_ITEMS.find((item) => item.key === activeTab) ?? NAV_ITEMS[0];
  const statusSubtitle = activeSessionDay
    ? '● 实时训练记录中'
    : `${state.profile.name} · 第 ${state.plan.weekNumber} 周${
        offline.swReady ? ' · 离线就绪' : ''
      }`;

  return (
    <div className="app-viewport-bg">
      {/* 桌面端（>= 1024px）左侧固定导航栏 */}
      <aside className="desktop-sidebar" aria-label="桌面端主导航">
        <div>
          <div className="brand-mark">
            <img
              src={`${import.meta.env.BASE_URL}icons/app-icon.png`}
              alt="体衡 FitPulse 图标"
              className="brand-icon"
              width={36}
              height={36}
            />
            <div style={{ minWidth: 0 }}>
              <div className="brand-title" style={{ fontSize: 17 }}>体衡 FitPulse</div>
              <div className="brand-sub">{statusSubtitle}</div>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="桌面端页面切换">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`sidebar-nav-btn ${activeTab === item.key ? 'active' : ''}`}
                aria-current={activeTab === item.key ? 'page' : undefined}
                onClick={() => onSelectTab(item.key)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div
            style={{
              fontSize: 12,
              color: 'var(--text-secondary)',
              background: 'var(--bg-subtle)',
              padding: '9px 10px',
              borderRadius: 11,
              lineHeight: 1.45,
            }}
          >
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 2 }}>
              三端自适应工作台
            </strong>
            手机 / 平板 / 电脑自动适配，本地数据离线可用。
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1, fontSize: 12.5 }}
              onClick={onOpenPlugins}
            >
              <Plug size={14} />
              插件 {enabledPlugins}
            </button>
            <button
              type="button"
              className="icon-square-btn"
              style={{ width: 38, height: 38, borderRadius: 11 }}
              aria-label={isDarkRendered ? '切换为清透浅色模式' : '切换为硬核深色模式'}
              onClick={toggleQuickTheme}
            >
              {isDarkRendered ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </aside>

      <div className="mobile-shell">
        {/* 手机与平板端吸顶头部 */}
        <header className="app-header">
          <div className="brand-mark">
            <img
              src={`${import.meta.env.BASE_URL}icons/app-icon.png`}
              alt="体衡 FitPulse 图标"
              className="brand-icon"
              width={34}
              height={34}
            />
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">体衡 FitPulse</div>
              <div className="brand-sub">{statusSubtitle}</div>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="icon-square-btn"
              aria-label={isDarkRendered ? '切换为清透浅色模式' : '切换为硬核深色模式'}
              onClick={toggleQuickTheme}
            >
              {isDarkRendered ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              className="icon-pill-btn active"
              onClick={onOpenPlugins}
              aria-label="打开插件中心与设置"
            >
              <Plug size={14} />
              <span className="tabular">插件 {enabledPlugins}</span>
            </button>
          </div>
        </header>

        {/* 桌面端顶部轻量标题条 */}
        <div className="desktop-page-bar">
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {activeNavMeta.label}
            </h1>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {activeNavMeta.desc}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {offline.swReady && (
              <span className="badge badge-brand">离线包已就绪</span>
            )}
            <button
              type="button"
              className="icon-pill-btn active"
              onClick={onOpenPlugins}
            >
              <Plug size={14} />
              <span className="tabular">插件中心 ({enabledPlugins})</span>
            </button>
          </div>
        </div>

        {!offline.isOnline && (
          <div className="offline-banner" role="status" aria-live="polite">
            <WifiOff size={14} style={{ flexShrink: 0 }} />
            <span>当前处于离线模式 · 全部功能正常可用，记录已自动保存本地</span>
          </div>
        )}

        <main className={`main-scroll ${restTimer ? 'has-rest-timer' : ''}`}>{children}</main>

        <RestTimerOverlay />

        <nav className="bottom-nav" aria-label="主功能导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={() => onSelectTab(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {toastMessage && (
          <div className="toast-banner" role="status" aria-live="polite">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
