import React, { useRef } from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  Moon,
  Plug,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  UserPlus,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { exportAppStateJson, parseImportedState } from '../engine/storage';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import { PLUGIN_DEFINITIONS } from '../plugins/registry';
import { useFitness } from '../store/FitnessContext';
import { ColorSchemeMode } from '../types/fitness';
import { NativeDialog } from './NativeDialog';

interface PluginCenterDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenOnboarding: () => void;
}

export const PluginCenterDrawer: React.FC<PluginCenterDrawerProps> = ({
  open,
  onClose,
  onOpenOnboarding,
}) => {
  const {
    state,
    colorScheme,
    setColorScheme,
    togglePlugin,
    applyPluginPreset,
    importFullState,
    resetToDemoData,
    resetToFreshBeginner,
    showToast,
  } = useFitness();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const offline = useOfflineStatus();

  const enabledCount = Object.values(state.plugins).filter((p) => p.enabled).length;

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedState(String(reader.result ?? ''));
      if (parsed.ok) {
        importFullState(parsed.state);
        onClose();
      } else {
        showToast(parsed.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const schemeOptions: { id: ColorSchemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: '清透浅色', icon: <Sun size={14} /> },
    { id: 'dark', label: '硬核深色', icon: <Moon size={14} /> },
    { id: 'light dark', label: '跟随系统', icon: <Monitor size={14} /> },
  ];

  return (
    <NativeDialog open={open} onClose={onClose} title="插件中心与系统设置" variant="sheet">
      {/* 快捷一键模式切换 */}
      <div className="card" style={{ background: 'var(--bg-subtle)', boxShadow: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 800 }}>
            <Plug size={15} style={{ color: 'var(--brand)' }} />
            已启用 {enabledCount} / {PLUGIN_DEFINITIONS.length} 项专业插件
          </div>
          <span className="badge badge-brand">模块化扩展</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
          借鉴 Fitbod / Strong / 训记 / RP / GOWOD 的特色能力已封装为独立插件，可按新手或老手需求自由开关。
        </div>
        <div className="stat-grid-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => applyPluginPreset('beginner')}
          >
            <UserPlus size={14} />
            新手极简模式
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => applyPluginPreset('pro')}
          >
            <Sparkles size={14} />
            硬核全开模式
          </button>
        </div>
      </div>

      {/* 8 大核心插件开关 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {PLUGIN_DEFINITIONS.map((plugin) => {
          const checked = state.plugins[plugin.id]?.enabled ?? true;
          return (
            <div
              key={plugin.id}
              style={{
                padding: '11px 12px',
                borderRadius: 14,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 13.5 }}>{plugin.name}</strong>
                  <span className="badge badge-neutral" style={{ fontSize: 10 }}>
                    {plugin.inspiredBy}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                  {plugin.detailDesc}
                </div>
              </div>
              <label className="fp-switch-label" aria-label={`切换插件：${plugin.name}`}>
                <input
                  type="checkbox"
                  className="fp-switch"
                  checked={checked}
                  onChange={() => togglePlugin(plugin.id)}
                  {...({ switch: '' } as Record<string, string>)}
                />
              </label>
            </div>
          );
        })}
      </div>

      {/* 外观模式（三态切换，遵循 dark-mode-toggle 指南） */}
      <div className="card" style={{ boxShadow: 'none' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>外观主题（支持浅色 / 深色 / 跟随系统）</div>
        <div className="segment-control">
          {schemeOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`segment-btn ${colorScheme === opt.id ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
              onClick={() => setColorScheme(opt.id)}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 离线引擎状态 + 数据导入导出 & 演示沙盒 */}
      <div className="card" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            {offline.isOnline ? (
              <Wifi size={14} style={{ color: 'var(--brand)' }} />
            ) : (
              <WifiOff size={14} style={{ color: 'var(--amber)' }} />
            )}
            离线引擎与本地数据
          </div>
          <span className={`badge ${offline.swReady ? 'badge-brand' : 'badge-neutral'}`}>
            {offline.isStandaloneFile
              ? '单文件离线版'
              : offline.swReady
                ? `已缓存 ${offline.cachedAssetCount || '全量'} 项`
                : '在线运行'}
          </span>
        </div>

        <div
          style={{
            fontSize: 12,
            color: 'var(--text-secondary)',
            background: 'var(--bg-subtle)',
            padding: '8px 10px',
            borderRadius: 10,
            lineHeight: 1.5,
          }}
        >
          {offline.isStandaloneFile ? (
            <>当前正在运行零服务器独立单文件版，完全不依赖网络，所有训练与体态数据保存在本机存储中。</>
          ) : offline.swReady ? (
            <>
              <CheckCircle2 size={13} style={{ color: 'var(--brand)', verticalAlign: '-2px', marginRight: 4 }} />
              Service Worker 全量离线包已激活。即使断开网络或关闭服务，刷新页面仍可正常打开并记录训练。
            </>
          ) : (
            <>当前为开发热重载模式；在生产预览（pnpm preview）或添加到主屏后将自动激活全量离线预缓存。</>
          )}
        </div>

        <div className="stat-grid-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              const cnt = await offline.refreshOfflineCache();
              showToast(
                offline.isStandaloneFile
                  ? '单文件版已内联全部资源，随时可完全离线运行'
                  : cnt > 0
                    ? `离线缓存校验通过，已缓存 ${cnt} 项核心文件`
                    : '已触发离线缓存检查'
              );
            }}
          >
            <RefreshCw size={14} />
            校验离线缓存
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              const res = await offline.triggerInstallPwa();
              if (res === 'accepted') {
                showToast('已开始安装「体衡 FitPulse」到主屏幕');
              } else if (res === 'unavailable') {
                showToast('可在浏览器地址栏或分享菜单点击「添加到主屏幕」离线使用');
              }
            }}
          >
            <Smartphone size={14} />
            {offline.canInstallPwa ? '一键安装 App' : '添加到主屏指引'}
          </button>
        </div>

        {state.plugins.data_backup.enabled && (
          <>
            <div className="divider" />
            <div className="stat-grid-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  exportAppStateJson(state);
                  showToast('已导出全量 JSON 备份文件');
                }}
              >
                <Download size={14} />
                导出 JSON 备份
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                导入恢复数据
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>

            <div className="stat-grid-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  resetToFreshBeginner();
                  onClose();
                  onOpenOnboarding();
                }}
              >
                <UserPlus size={14} />
                体验零基础新手
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  resetToDemoData();
                  onClose();
                }}
              >
                <RotateCcw size={14} />
                恢复老手演示数据
              </button>
            </div>
          </>
        )}
      </div>
    </NativeDialog>
  );
};
