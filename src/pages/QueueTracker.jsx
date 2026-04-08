import React, { useEffect, useState } from 'react';
import { client, APPWRITE_CONFIG } from '../appwrite';
import { resilientDb } from '../dbService';
import { Query } from 'appwrite';
import { Clock, UserCheck, Bell, Activity } from 'lucide-react';

export default function QueueTracker() {
  const [appointments, setAppointments] = useState([]);
  const [myApptId, setMyApptId] = useState(localStorage.getItem('currentAppointmentId'));
  const [loading, setLoading] = useState(true);
  const [alertMessage, setAlertMessage] = useState(null);

  useEffect(() => {
    fetchQueue();

    // Subscribe to realtime changes
    const unsubscribe = client.subscribe(
      `databases.${APPWRITE_CONFIG.databaseId}.collections.${APPWRITE_CONFIG.appointmentsCollectionId}.documents`,
      (response) => {
        fetchQueue();
      }
    );

    const handleMockUpdate = () => fetchQueue();
    window.addEventListener('mock_db_update', handleMockUpdate);
    // Also support cross-tab local storage events
    window.addEventListener('storage', handleMockUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('mock_db_update', handleMockUpdate);
      window.removeEventListener('storage', handleMockUpdate);
    };
  }, []);

  const fetchQueue = async () => {
    try {
      const response = await resilientDb.listDocuments(
        APPWRITE_CONFIG.appointmentsCollectionId,
        [
          Query.equal('status', ['waiting', 'in-consultation']),
          Query.orderAsc('tokenNumber'),
          Query.limit(50)
        ]
      );
      setAppointments(response.documents);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  // Evaluate alerts after render / when appointments update
  useEffect(() => {
    if (!appointments.length || !myApptId) return;

    const currentlyServingIndex = appointments.findIndex(a => a.status === 'in-consultation');
    const myIndex = appointments.findIndex(a => a.$id === myApptId);
    if (myIndex === -1) return; // Might be completed or cancelled

    const myAppt = appointments[myIndex];

    // Check "Doctor is Ready"
    if (myAppt.status === 'in-consultation') {
      triggerAlert("The Doctor is ready for you. Please enter the cabin.", 'urgent');
      return;
    }

    // Check "3rd-in-Line" and "15 minutes" alert
    const activeHeadIndex = currentlyServingIndex !== -1 ? currentlyServingIndex : 0;
    const positionDiff = myIndex - activeHeadIndex;
    
    // Fetch average check time to calculate mins
    const statsData = JSON.parse(localStorage.getItem('hospital_stats_avg') || '{"totalMins": 0, "count": 0}');
    const avgCheckTime = statsData.count > 0 ? Math.ceil(statsData.totalMins / statsData.count) : 10;
    const estimatedMinutes = positionDiff > 0 ? positionDiff * avgCheckTime : 0;

    if (estimatedMinutes <= 15 && estimatedMinutes > 0 && positionDiff <= 3) {
      triggerAlert(`Please head to the clinic. Your estimated wait is approx ${estimatedMinutes} minutes!`, 'warning');
    } else if (positionDiff === 2) { 
      triggerAlert("Please head to the clinic. You are 3rd in line!", 'warning');
    }

  }, [appointments, myApptId]);

  const triggerAlert = (msg, type) => {
    setAlertMessage(prev => {
      if (prev?.msg === msg) return prev; // Prevent duplicate

      // Browser notification
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(msg);
      } else if ("Notification" in window && Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
          if (permission === "granted") new Notification(msg);
        });
      }

      // Auto clear warning after 10 seconds, but keep urgent until dismissed
      if (type === 'warning') {
        setTimeout(() => {
          setAlertMessage(curr => curr?.msg === msg ? null : curr);
        }, 12000);
      }

      return { msg, type };
    });
  };

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
    </div>
  );

  const currentlyServing = appointments.find(a => a.status === 'in-consultation');
  const myAppt = appointments.find(a => a.$id === myApptId);

  return (
    <div className="max-w-4xl mx-auto w-full space-y-8">
      
      {/* Alert Banner */}
      {alertMessage && (
        <div className={`p-4 rounded-xl shadow-lg border flex items-center gap-4 animate-in slide-in-from-top-4 fade-in duration-300 ${
          alertMessage.type === 'urgent' 
            ? 'bg-rose-50 border-rose-200 text-rose-800 shadow-rose-500/20'
            : 'bg-amber-50 border-amber-200 text-amber-800 shadow-amber-500/20'
        }`}>
          <Bell className={alertMessage.type === 'urgent' ? 'text-rose-500 animate-bounce' : 'text-amber-500'} />
          <div className="flex-grow">
            <h3 className="font-bold">{alertMessage.type === 'urgent' ? 'Doctor Ready' : 'Almost there!'}</h3>
            <p className="text-sm opacity-90">{alertMessage.msg}</p>
          </div>
          <button onClick={() => setAlertMessage(null)} className="opacity-50 hover:opacity-100 text-lg">&times;</button>
        </div>
      )}

      {/* Main Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Currently Serving Card */}
        <div className="glass-card bg-gradient-to-br from-primary-500 to-primary-700 text-white border-none shadow-[0_8px_30px_rgb(20,184,166,0.3)]">
          <div className="flex justify-between items-start mb-4">
            <span className="font-medium text-white/80">Currently Serving</span>
            <Activity className="animate-pulse text-white/80" />
          </div>
          {currentlyServing ? (
            <div>
              <div className="text-5xl font-black mb-2 flex items-baseline gap-2">
                <span className="text-white/60 text-2xl font-normal">#</span>
                {currentlyServing.tokenNumber}
              </div>
              <p className="text-white/80">Dr. {currentlyServing.specialist}</p>
            </div>
          ) : (
            <div className="py-4">
              <span className="text-xl">Waiting for doctor...</span>
            </div>
          )}
        </div>

        {/* My Status Card */}
        {myAppt ? (
          <div className="glass-card relative overflow-hidden text-slate-800">
            <div className="flex justify-between items-start mb-4">
              <span className="font-medium text-slate-500">Your Token</span>
              <UserCheck className="text-primary-500" />
            </div>
            <div className="text-5xl font-black mb-2 flex items-baseline gap-2">
               <span className="text-slate-300 text-2xl font-normal">#</span>
               {myAppt.tokenNumber}
            </div>
            {(() => {
              const myIdx = appointments.findIndex(a => a.$id === myApptId);
              const headIdx = appointments.findIndex(a => a.status === 'in-consultation');
              const activeHeadIdx = headIdx !== -1 ? headIdx : 0;
              
              const totalAhead = myIdx - activeHeadIdx;
              const peopleWaitingAhead = Math.max(0, totalAhead - 1);
              
              const statsData = JSON.parse(localStorage.getItem('hospital_stats_avg') || '{"totalMins": 0, "count": 0}');
              const avgCheckTime = statsData.count > 0 ? Math.ceil(statsData.totalMins / statsData.count) : 10;
              const estMins = totalAhead > 0 ? totalAhead * avgCheckTime : 0; 

              if (myAppt.status === 'in-consultation') {
                return <p className="text-primary-600 font-bold flex items-center gap-2 mt-4"><Clock size={16}/> It's your turn!</p>;
              }
              return (
                <div className="mt-4 space-y-2">
                  <div className="bg-slate-50 rounded-lg p-3 flex items-center justify-between text-sm border border-slate-100">
                    <span className="text-slate-500 font-medium">{peopleWaitingAhead > 0 ? `${peopleWaitingAhead} waiting ahead` : "You're next!"}</span>
                    <span className="text-primary-600 font-semibold px-2 py-1 bg-primary-50 rounded-md">~{estMins} mins </span>
                  </div>
                  <div className="text-center text-xs text-slate-400">
                    Average consultation time: <span className="font-semibold text-slate-500">{avgCheckTime} mins</span> per patient
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="glass-card flex flex-col justify-center items-center text-slate-400">
             <p className="mb-2">No active appointment found.</p>
             <button onClick={() => window.location.href='/'} className="mt-2 text-sm text-primary-600 hover:underline">Book an Appointment</button>
          </div>
        )}
      </div>

      {/* Live Queue List (Limited) */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-white/50">
          <h2 className="font-bold text-slate-800">Live Waiting Queue</h2>
        </div>
        <div className="divide-y divide-slate-50">
          {appointments.slice(0, 10).map((appt) => {
            const isMe = appt.$id === myApptId;
            return (
              <div key={appt.$id} className={`px-6 py-4 flex items-center justify-between ${isMe ? 'bg-primary-50/50' : 'bg-transparent'}`}>
                <div className="flex items-center gap-4">
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg shadow-sm ${
                    appt.status === 'in-consultation' ? 'bg-primary-500 text-white' : 'bg-white text-slate-700 border border-slate-100'
                  }`}>
                    {appt.tokenNumber}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">
                      {isMe ? 'You' : `Patient #${appt.tokenNumber}`}
                    </h4>
                    <span className="text-xs text-slate-400">{appt.specialist}</span>
                  </div>
                </div>
                <div>
                  {appt.status === 'in-consultation' ? (
                     <span className="px-3 py-1 text-xs font-semibold rounded-full bg-primary-100 text-primary-700 animate-pulse">Consulting</span>
                  ) : (
                     <span className="px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-500 border border-slate-200 shadow-sm shadow-slate-200/50">Waiting</span>
                  )}
                </div>
              </div>
            );
          })}
          {appointments.length === 0 && (
            <div className="p-8 text-center text-slate-400">The queue is currently empty.</div>
          )}
        </div>
      </div>
    </div>
  );
}
