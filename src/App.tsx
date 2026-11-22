import React from 'react';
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

export const AppContent: React.FC = () => {
  const { currentView } = useApp();

  const renderView = () => {
    switch (currentView) {
      case 'splash':
        return <SplashScreen />;
      case 'home':
        return <HomeView />;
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
      case 'notes':
        return <NotesView />;
      case 'settings':
        return <SettingsView />;
      case 'projects':
        return <ProjectsView />;
      case 'drawing_canvas':
        return <DrawingCanvasView />;
      default:
        return <HomeView />;
    }
  };

  return <NavigationShell>{renderView()}</NavigationShell>;
};

