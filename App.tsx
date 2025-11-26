import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import JournalEntry from './components/JournalEntry';
import StudentList from './components/StudentList';
import { AppState } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppState['view']>('dashboard');

  return (
    <Layout currentView={currentView} onChangeView={setCurrentView}>
      {currentView === 'dashboard' && <Dashboard />}
      {currentView === 'journal' && <JournalEntry />}
      {currentView === 'students' && <StudentList />}
    </Layout>
  );
};

export default App;