import React, { useEffect, useState } from 'react';
import { client, APPWRITE_CONFIG } from '../appwrite';
import { resilientDb } from '../dbService';
import { Query } from 'appwrite';
import { CheckCircle, PlayCircle, Users } from 'lucide-react';

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // For demo: assume doctor is purely handling 'General Physician' or all if needed.
  const myDepartment = "General Physician";

  useEffect(() => {
    fetchQueue();

    const unsubscribe = client.subscribe(
      `databases.${APPWRITE_CONFIG.databaseId}.collections.${APPWRITE_CONFIG.appointmentsCollectionId}.documents`,
      () => {
        fetchQueue();
      }
    );

    const handleMockUpdate = () => fetchQueue();
    window.addEventListener('mock_db_update', handleMockUpdate);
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
         // Query.equal('specialist', myDepartment),  <-- You can uncomment this to filter by doc's specialty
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

  const handleStatusChange = async (id, newStatus) => {
    setLoading(true);
    try {
      if (newStatus === 'completed') {
        const currentData = currentPatient; 
        if (currentData) {
          const checkInStr = currentData.checkInTime;
          if (checkInStr) {
             const start = new Date(checkInStr);
             const now = new Date();
             const diffMins = Math.round((now - start) / 60000);
             if (diffMins >= 1) { // Only track if it's realistic
                let stats = JSON.parse(localStorage.getItem('hospital_stats_avg') || '{"totalMins": 0, "count": 0}');
                stats.totalMins += diffMins;
                stats.count += 1;
                localStorage.setItem('hospital_stats_avg', JSON.stringify(stats));
             }
          }
        }
      }

      await resilientDb.updateDocument(
        APPWRITE_CONFIG.appointmentsCollectionId,
        id,
        { 
          status: newStatus,
          ...(newStatus === 'in-consultation' ? { checkInTime: new Date().toISOString() } : {})
        }
      );
      
      fetchQueue();
    } catch (err) {
      console.error("Error updating status: ", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !appointments.length) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  const currentPatient = appointments.find(a => a.status === 'in-consultation');
  const waitingPatients = appointments.filter(a => a.status === 'waiting');

  return (
    <div className="max-w-5xl mx-auto w-full">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
             <Users className="text-primary-600" size={32} /> Doctor Console
          </h1>
          <p className="text-slate-500 mt-2">Manage your current queue and consultations.</p>
        </div>
        <div className="text-right">
           <div className="text-sm text-slate-500 font-semibold mb-1">Queue Size</div>
           <div className="text-2xl font-bold text-primary-600">{waitingPatients.length + (currentPatient ? 1 : 0)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Consultation Panel */}
        <div className="lg:col-span-1">
          <div className="glass-card shadow-2xl border border-primary-100 bg-white h-full relative overflow-hidden">
            <div className="px-6 py-4 border-b border-primary-100 bg-primary-50/50 flex items-center justify-between">
              <h2 className="font-bold text-primary-900">Current Patient</h2>
              {currentPatient && <span className="animate-pulse flex h-3 w-3 rounded-full bg-rose-500"></span>}
            </div>
            
            <div className="p-6 flex flex-col items-center justify-center min-h-[300px]">
              {currentPatient ? (
                <div className="text-center w-full">
                  <div className="mx-auto w-24 h-24 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-4xl font-black mb-4">
                    {currentPatient.tokenNumber}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 capitalize">{currentPatient.patientName}</h3>
                  <div className="text-sm font-semibold text-slate-500 mb-6">{currentPatient.phoneNumber}</div>
                  
                  <div className="bg-slate-50 rounded-lg p-4 text-left border border-slate-100 text-sm text-slate-700 mb-8 max-h-32 overflow-y-auto w-full">
                    <span className="font-bold block mb-1">Symptoms:</span>
                    {currentPatient.symptoms}
                  </div>
                  
                  <button 
                    onClick={() => handleStatusChange(currentPatient.$id, 'completed')}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-slate-800 text-white rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition hover:shadow-lg disabled:opacity-50"
                  >
                    <CheckCircle size={20} /> Complete Consultation
                  </button>
                </div>
              ) : (
                <div className="text-center text-slate-400 p-6">
                  <Activity size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No active consultation.</p>
                  {waitingPatients.length > 0 && (
                    <p className="text-sm mt-2">Start the next patient from the queue.</p>
                  )}
                </div>
              )}
            </div>
            {/* Top accent line */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-400 to-primary-600" />
          </div>
        </div>

        {/* Waiting List Panel */}
        <div className="lg:col-span-2">
          <div className="glass-card p-0 shadow-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 bg-white">
              <h2 className="font-bold text-slate-800">Waiting Room</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto bg-slate-50/30">
              {waitingPatients.map((appt, idx) => (
                <div key={appt.$id} className="p-6 flex items-center justify-between hover:bg-white transition-colors">
                  <div className="flex items-center gap-6">
                     <div className="h-14 w-14 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-2xl font-black text-slate-700">
                       {appt.tokenNumber}
                     </div>
                     <div>
                       <h4 className="font-semibold text-slate-800 text-lg capitalize">{appt.patientName}</h4>
                       <p className="text-sm text-slate-500 font-medium">{appt.visitType === 'follow_up' ? 'Follow Up (₹300)' : 'New Visit (₹500)'}</p>
                     </div>
                  </div>
                  
                  <button 
                    onClick={() => handleStatusChange(appt.$id, 'in-consultation')}
                    disabled={currentPatient || loading}
                    className={`py-2.5 px-5 rounded-lg font-bold flex items-center gap-2 transition-all ${
                      currentPatient 
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                        : 'bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-600 hover:text-white shadow-sm'
                    }`}
                  >
                    <PlayCircle size={18} /> Start
                  </button>
                </div>
              ))}
              
              {waitingPatients.length === 0 && (
                <div className="p-12 text-center text-slate-400">
                   The waiting room is empty.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
