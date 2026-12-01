import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen as CapSplash } from '@capacitor/splash-screen';
import { useApp } from './context/AppContext';
import { NavigationShell } from './components/layout/NavigationShell';
import { SplashScreen } from './components/views/SplashScreen';
import { HomeView } from './components/views/HomeView';
import { AllToolsView } from './components/views/AllToolsView';
import { MyDocumentsView } from './components/views/MyDocumentsView';
import { DocumentView } from './components/views/DocumentView';
import { ConverterView } from './components/views/ConverterView';
import { NotesView } from './components/views/NotesView';
import { SettingsView } from './components/views/SettingsView';
import { ProjectsView } from './components/views/ProjectsView';
import { DrawingCanvasView } from './components/views/DrawingCanvasView';
import { WorkspacesView } from './components/views/WorkspacesView';
import { TasksView } from './components/views/TasksView';
import { TeamView } from './components/views/TeamView';
import { NotificationsView } from './components/views/NotificationsView';

export const AppContent: React.FC = () => {
  const { currentView, isReady } = useApp();

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#FAF6F0' }).catch(() => {});
      if (isReady) {
        CapSplash.hide().catch(() => {});
      }
    }
  }, [isReady]);

  if (!isReady) {
    return <SplashScreen />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'splash':
        return <SplashScreen />;
      case 'home':
        return <HomeView />;
      case 'all_tools':
      case 'tools':
        return <AllToolsView />;
      case 'documents':
        return <MyDocumentsView />;
      case 'pdf_studio':
        return <DocumentView editModeInitial={false} />;
      case 'edit_mode':
        return <DocumentView editModeInitial={true} />;
      case 'converter':
        return <ConverterView />;
      case 'projects':
        return <ProjectsView />;
      case 'workspaces':
        return <WorkspacesView />;
      case 'tasks':
        return <TasksView />;
      case 'notes':
        return <NotesView />;
      case 'team':
        return <TeamView />;
      case 'notifications':
        return <NotificationsView />;
      case 'settings':
        return <SettingsView />;
      case 'drawing_canvas':
        return <DrawingCanvasView />;
      default:
        return <HomeView />;
    }
  };

  return <NavigationShell>{renderView()}</NavigationShell>;
};
