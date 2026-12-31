import React, { useState } from 'react';
import { MobileShell } from './components/MobileShell';
import { OnboardingModal } from './components/OnboardingModal';
import { PluginCenterDrawer } from './components/PluginCenterDrawer';
import { QuickRehabPlayer } from './components/QuickRehabPlayer';
import { FitnessProvider } from './store/FitnessContext';
import { BodyIssueId, TabKey } from './types/fitness';
import { PlanView } from './views/PlanView';
import { ProgressView } from './views/ProgressView';
import { RehabView } from './views/RehabView';
import { TodayView } from './views/TodayView';

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [pluginOpen, setPluginOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [rehabModal, setRehabModal] = useState<{
    open: boolean;
    phase: 'all' | 'activate' | 'daily_flow' | 'recover';
    issueId?: BodyIssueId;
  }>({ open: false, phase: 'all' });

  const openRehabPlayer = (
    phase: 'all' | 'activate' | 'daily_flow' | 'recover' = 'all',
    issueId?: BodyIssueId
  ) => {
    setRehabModal({ open: true, phase, issueId });
  };

  return (
    <MobileShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenPlugins={() => setPluginOpen(true)}
    >
      {activeTab === 'today' && (
        <TodayView
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onOpenRehabPlayer={(phase) => openRehabPlayer(phase)}
          onJumpToTab={(tab) => setActiveTab(tab)}
        />
      )}

      {activeTab === 'plan' && (
        <PlanView
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onStartDayAndGoToday={() => setActiveTab('today')}
        />
      )}

      {activeTab === 'rehab' && (
        <RehabView onOpenRehabPlayer={openRehabPlayer} />
      )}

      {activeTab === 'progress' && <ProgressView />}

      <PluginCenterDrawer
        open={pluginOpen}
        onClose={() => setPluginOpen(false)}
        onOpenOnboarding={() => setOnboardingOpen(true)}
      />

      <OnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
      />

      <QuickRehabPlayer
        open={rehabModal.open}
        initialPhase={rehabModal.phase}
        initialIssueId={rehabModal.issueId}
        onClose={() => setRehabModal((p) => ({ ...p, open: false }))}
      />
    </MobileShell>
  );
};

export function App() {
  return (
    <FitnessProvider>
      <AppContent />
    </FitnessProvider>
  );
}

export default App;
