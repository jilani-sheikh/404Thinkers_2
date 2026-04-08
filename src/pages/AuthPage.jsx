import React, { useState } from 'react';

export default function AuthPage({ onLoginComplete }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // For this prototype demo, we use a simple set of mock buttons to bypass real Appwrite Auth
  
  const handleMockLogin = (role) => {
    localStorage.setItem('demoRole', role);
    onLoginComplete(role);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="glass-card max-w-md w-full text-center">
        <h1 className="text-3xl font-extrabold text-slate-800 mb-2">NexusHealth</h1>
        <p className="text-slate-500 mb-8 font-medium">System Access Portal</p>
        
        {/* Real Auth form can go here - simplified for this demo context */}
        <form className="space-y-4 mb-8 hidden">
          <input type="email" placeholder="Email" className="w-full px-4 py-3 rounded-lg border border-slate-200" />
          <input type="password" placeholder="Password" className="w-full px-4 py-3 rounded-lg border border-slate-200" />
          <button className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg">Sign In</button>
        </form>
        
        <div className="relative flex items-center py-5">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink-0 mx-4 text-slate-400 text-sm">Demo Access</span>
            <div className="flex-grow border-t border-slate-200"></div>
        </div>

        <div className="space-y-4">
          <button onClick={() => handleMockLogin('Patients')} className="w-full py-3 px-4 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition shadow">
            Login as Patient
          </button>
          <button onClick={() => handleMockLogin('Doctors')} className="w-full py-3 px-4 bg-slate-800 text-white rounded-lg font-medium hover:bg-slate-900 transition">
            Login as Doctor
          </button>
          <button onClick={() => handleMockLogin('Hospital_Admins')} className="w-full py-3 px-4 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300 transition">
            Login as Hospital Admin
          </button>
        </div>
      </div>
    </div>
  );
}
