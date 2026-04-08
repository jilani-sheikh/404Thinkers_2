import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppwriteRoute from './components/UnifiedLayout'; // Dummy import just to keep lines matched if needed, wait, I'll just rewrite imports
import UnifiedLayout from './components/UnifiedLayout';
import BookingForm from './pages/BookingForm';
import QueueTracker from './pages/QueueTracker';
import DoctorDashboard from './pages/DoctorDashboard';
import AuthPage from './pages/AuthPage';
import AdminDashboard from './pages/AdminDashboard';
import { account, teams } from './appwrite';

function App() {
  const [user, setUser] = useState(null);
  const [team, setTeam] = useState(null); // 'Patients', 'Doctors', 'Hospital_Admins'
  const [loading, setLoading] = useState(true);

  // For demonstration, we use a simple generic team selector if true auth is not set up
  const [demoRole, setDemoRole] = useState(localStorage.getItem('demoRole') || null);

  useEffect(() => {
    // Attempt to fetch Appwrite user details
    const initAuth = async () => {
      try {
        const currentUser = await account.get();
        setUser(currentUser);
        // Fetch teams
        const userTeams = await teams.list();
        const teamNames = userTeams.teams.map(t => t.name);
        if (teamNames.includes('Doctors')) setTeam('Doctors');
        else if (teamNames.includes('Hospital_Admins')) setTeam('Hospital_Admins');
        else setTeam('Patients');
      } catch (err) {
        // User not logged in
        console.log("Not logged in to Appwrite, using demo roles.");
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  const handleRoleSelect = (role) => {
    localStorage.setItem('demoRole', role);
    setDemoRole(role);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  }

  const activeRole = team || demoRole;

  if (!activeRole) {
    return <AuthPage onLoginComplete={handleRoleSelect} />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<UnifiedLayout userTeam={activeRole} />}>
          {activeRole === 'Doctors' ? (
            <>
              <Route index element={<Navigate to="/doctor" replace />} />
              <Route path="doctor" element={<DoctorDashboard />} />
              <Route path="*" element={<Navigate to="/doctor" replace />} />
            </>
          ) : activeRole === 'Hospital_Admins' ? (
            <>
              <Route index element={<Navigate to="/admin" replace />} />
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </>
          ) : (
            <>
              <Route index element={<BookingForm />} />
              <Route path="queue" element={<QueueTracker />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          )}
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
