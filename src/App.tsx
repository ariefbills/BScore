import React from 'react';
import { Shell } from './components/Shell';
import { AppProvider } from './store/AppContext';
import { useHashRoute } from './utils/router';
import { AdminCmsView } from './views/AdminCmsView';
import { BigScreenView } from './views/BigScreenView';
import { BroadcastView, OverlayStandaloneView } from './views/BroadcastView';
import { ChatView } from './views/ChatView';
import { CoachView } from './views/CoachView';
import { CommunitiesView } from './views/CommunitiesView';
import { CommunityDetailView } from './views/CommunityDetailView';
import { CreateMabarView } from './views/CreateMabarView';
import { DuesCenterView } from './views/DuesCenterView';
import { FeedView } from './views/FeedView';
import { HelpCenterView } from './views/HelpCenterView';
import { MabarDetailView } from './views/MabarDetailView';
import { MabarHomeView } from './views/MabarHomeView';
import { PadelView } from './views/PadelView';
import { PlayerDetailView, PlayersDirectoryView } from './views/PlayersView';
import { AuthView, NotificationsView, ProfileView } from './views/ProfileView';
import { RallyAnalysisView } from './views/RallyAnalysisView';
import { RotationBoardView } from './views/RotationBoardView';
import { ScoreboardView } from './views/ScoreboardView';
import { StandingsView } from './views/StandingsView';

const AppRouter: React.FC = () => {
  const route = useHashRoute();
  const [first = '', second = ''] = route.segments;

  // Fullscreen edge-to-edge display routes
  if (first === 'tayang') {
    return <BigScreenView fixtureId={second || undefined} />;
  }
  if (first === 'overlay') {
    return <OverlayStandaloneView fixtureId={second || undefined} />;
  }

  let content: React.ReactNode;
  if (first === 'buat-mabar') content = <CreateMabarView />;
  else if (first === 'mabar' && second) content = <MabarDetailView mabarId={second} />;
  else if (first === 'skor-instan') content = <ScoreboardView />;
  else if (first === 'live' && second) content = <ScoreboardView fixtureId={second} />;
  else if (first === 'padel') content = <PadelView />;
  else if (first === 'rotasi') content = <RotationBoardView />;
  else if (first === 'klasemen') content = <StandingsView />;
  else if (first === 'komunitas' && second) content = <CommunityDetailView communityId={second} />;
  else if (first === 'komunitas') content = <CommunitiesView />;
  else if (first === 'iuran') content = <DuesCenterView />;
  else if (first === 'pemain' && second) content = <PlayerDetailView playerId={second} />;
  else if (first === 'pemain') content = <PlayersDirectoryView />;
  else if (first === 'coach') content = <CoachView />;
  else if (first === 'analisis') content = <RallyAnalysisView />;
  else if (first === 'beranda') content = <FeedView />;
  else if (first === 'chat') content = <ChatView initialThreadId={route.query.get('id') || undefined} />;
  else if (first === 'siaran') content = <BroadcastView />;
  else if (first === 'bantuan') content = <HelpCenterView slug={second || route.query.get('t') || undefined} />;
  else if (first === 'notifikasi') content = <NotificationsView />;
  else if (first === 'masuk' || first === 'daftar') content = <AuthView />;
  else if (first === 'admin' || (first === 'saya' && second === 'admin')) {
    content = <AdminCmsView initialCommunityId={route.query.get('komunitas') || undefined} />;
  } else if (first === 'saya') content = <ProfileView />;
  else content = <MabarHomeView />;

  return <Shell activePath={route.path}>{content}</Shell>;
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
