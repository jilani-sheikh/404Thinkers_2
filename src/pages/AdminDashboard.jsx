import React, { useEffect, useState } from 'react';
import { resilientDb } from '../dbService';
import { APPWRITE_CONFIG } from '../appwrite';
import { Query } from 'appwrite';
import { ShieldCheck, RefreshCcw } from 'lucide-react';

export default function AdminDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const handleMockUpdate = () => fetchData();
    window.addEventListener('mock_db_update', handleMockUpdate);
    window.addEventListener('storage', handleMockUpdate);
    return () => {
      window.removeEventListener('mock_db_update', handleMockUpdate);
      window.removeEventListener('storage', handleMockUpdate);
    };
  }, []);

  const fetchData = async () => {
    try {
      const res = await resilientDb.listDocuments(APPWRITE_CONFIG.appointmentsCollectionId, [
        Query.orderDesc('tokenNumber'),
        Query.limit(100)
      ]);
      setAppointments(res.documents);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleRefund = async (id) => {
    try {
      await resilientDb.updateDocument(APPWRITE_CONFIG.appointmentsCollectionId, id, {
        paymentStatus: 'refunded'
      });
      fetchData();
    } catch (err) {
      console.error('Error refunding', err);
    }
  };

  if (loading && !appointments.length) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
           <ShieldCheck className="text-primary-600" size={32} /> Admin Dashboard
        </h1>
        <p className="text-slate-500 mt-2">Manage all system appointments and process refunds.</p>
      </div>

      <div className="glass-card p-0 overflow-hidden shadow-lg border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 border-b border-slate-200 text-sm text-slate-500 uppercase tracking-wide">
                <th className="px-6 py-4 font-semibold">Token</th>
                <th className="px-6 py-4 font-semibold">Patient Name</th>
                <th className="px-6 py-4 font-semibold">Phone</th>
                <th className="px-6 py-4 font-semibold">Type & Fee</th>
                <th className="px-6 py-4 font-semibold">Appt Status</th>
                <th className="px-6 py-4 font-semibold">Payment Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white/40">
              {appointments.map((appt) => (
                <tr key={appt.$id} className="hover:bg-white/60 transition">
                  <td className="px-6 py-4 font-bold text-slate-800">#{appt.tokenNumber}</td>
                  <td className="px-6 py-4 text-slate-700 capitalize">{appt.patientName}</td>
                  <td className="px-6 py-4 text-slate-500 text-sm">{appt.phoneNumber}</td>
                  <td className="px-6 py-4">
                    <span className="block font-medium text-slate-700">₹{appt.feeAmount}</span>
                    <span className="text-xs text-slate-400 capitalize">{appt.visitType.replace('_', ' ')}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      appt.status === 'completed' ? 'bg-green-100 text-green-700' :
                      appt.status === 'in-consultation' ? 'bg-primary-100 text-primary-700' :
                      'bg-slate-200 text-slate-600'
                    }`}>
                      {appt.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      appt.paymentStatus === 'refunded' ? 'bg-rose-100 text-rose-700' :
                      'bg-indigo-100 text-indigo-700'
                    }`}>
                      {appt.paymentStatus || 'pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {appt.paymentStatus !== 'refunded' && (
                      <button 
                        onClick={() => handleRefund(appt.$id)}
                        className="text-xs font-bold text-rose-600 border border-rose-200 bg-rose-50 hover:bg-rose-100 rounded-lg px-4 py-2 transition shadow-sm flex items-center gap-2 ml-auto"
                      >
                        <RefreshCcw size={14} /> Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {appointments.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">No appointments found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
