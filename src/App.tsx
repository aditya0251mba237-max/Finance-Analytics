import React from 'react';
import { NavTabs } from './components/NavTabs';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { CandidateDetailPage } from './pages/CandidateDetailPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { HomePage } from './pages/HomePage';
import { InterviewsPage } from './pages/InterviewsPage';
import { OfferDetailPage } from './pages/OfferDetailPage';
import { OffersPage } from './pages/OffersPage';
import { ReportsPage } from './pages/ReportsPage';
import { RequisitionDetailPage } from './pages/RequisitionDetailPage';
import { RequisitionsPage } from './pages/RequisitionsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TalentTrackProvider, useTalentTrack } from './store/TalentTrackContext';

const MainShell: React.FC = () => {
  const { route } = useTalentTrack();

  const renderPage = () => {
    switch (route.tab) {
      case 'Home':
        return <HomePage />;
      case 'Requisitions':
        return route.reqId ? (
          <RequisitionDetailPage reqId={route.reqId} />
        ) : (
          <RequisitionsPage />
        );
      case 'Candidates':
        return route.candId ? (
          <CandidateDetailPage candId={route.candId} />
        ) : (
          <CandidatesPage />
        );
      case 'Interviews':
        return <InterviewsPage />;
      case 'Offers':
        return route.offerId ? (
          <OfferDetailPage offerId={route.offerId} />
        ) : (
          <OffersPage />
        );
      case 'Approvals':
        return <ApprovalsPage />;
      case 'Reports':
        return <ReportsPage />;
      case 'Settings':
        return <SettingsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      <TopBar />
      <NavTabs />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-6">
        {renderPage()}
      </main>

      <footer className="bg-white border-t border-[#D8DDE6] py-3 px-4 lg:px-6 text-center text-xs text-[#5B6575] no-print">
        Simulated prototype. Synthetic data only. Not SAP or Salesforce software.
      </footer>

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <TalentTrackProvider>
      <MainShell />
    </TalentTrackProvider>
  );
}
