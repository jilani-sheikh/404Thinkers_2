import React from 'react';
import { Activity } from 'lucide-react';
import { Outlet, Link } from 'react-router-dom';

export default function UnifiedLayout({ userTeam }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <div className="bg-primary-500 p-2 rounded-lg text-white">
                <Activity className="h-6 w-6" />
              </div>
              <span className="text-xl font-bold text-slate-800 tracking-tight">
                NexusHealth <span className="font-light text-slate-500">Queue Optimizer</span>
              </span>
            </div>
            
            <nav className="flex items-center space-x-6 text-sm font-medium text-slate-600">
               {userTeam === 'Doctors' ? (
                <>
                  <Link to="/doctor" className="hover:text-primary-600 transition-colors">Queue Console</Link>
                  <a href="/" onClick={() => localStorage.removeItem('demoRole')} className="text-slate-400 hover:text-slate-600">Logout</a>
                </>
               ) : userTeam === 'Hospital_Admins' ? (
                <>
                  <Link to="/admin" className="hover:text-primary-600 transition-colors">Admin Dashboard</Link>
                  <a href="/" onClick={() => localStorage.removeItem('demoRole')} className="text-slate-400 hover:text-slate-600">Logout</a>
                </>
               ) : (
                <>
                  <Link to="/" className="hover:text-primary-600 transition-colors">New Booking</Link>
                  <Link to="/queue" className="hover:text-primary-600 transition-colors">Live Status</Link>
                  <a href="/" onClick={() => localStorage.removeItem('demoRole')} className="text-slate-400 hover:text-slate-600 ml-4 border-l pl-4">Logout</a>
                </>
               )}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col p-4 sm:p-8 max-w-7xl mx-auto w-full">
        <div className="flex-grow w-full h-full">
            <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 py-6 text-center text-slate-400 text-sm mt-auto border-t border-slate-800">
        <p>&copy; {new Date().getFullYear()} NexusHealth Systems. All rights reserved.</p>
      </footer>
    </div>
  );
}
