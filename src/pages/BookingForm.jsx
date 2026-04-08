import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, Activity, CreditCard, Sparkles, AlertCircle } from 'lucide-react';
import { APPWRITE_CONFIG } from '../appwrite';
import { Query, ID } from 'appwrite';
import { resilientDb } from '../dbService';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini (In production, keep this server-side or use a restricted key)
const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "stub-key");

export default function BookingForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    patientName: '',
    phoneNumber: '',
    symptoms: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [bookingMeta, setBookingMeta] = useState({
    feeAmount: 500, // Default consultation fee
    visitType: 'new',
    specialist: '',
    loyaltyApplied: false
  });
  const [analyzingSymptoms, setAnalyzingSymptoms] = useState(false);

  const handlePhoneBlur = async () => {
    if (!formData.phoneNumber || formData.phoneNumber.length < 10) return;
    
    try {
      // Check Appwrite for past completed visits
      const response = await resilientDb.listDocuments(
        APPWRITE_CONFIG.appointmentsCollectionId,
        [
          Query.equal('phoneNumber', formData.phoneNumber),
          Query.equal('status', 'completed')
        ]
      );

      if (response.documents.length > 0) {
        // Apply loyalty fee
        setBookingMeta(prev => ({
          ...prev,
          feeAmount: 300,
          visitType: 'follow_up',
          loyaltyApplied: true
        }));
      } else {
        setBookingMeta(prev => ({
          ...prev,
          feeAmount: 500,
          visitType: 'new',
          loyaltyApplied: false
        }));
      }
    } catch (error) {
      console.error("Error fetching past visits:", error);
    }
  };

  const handleSymptomsBlur = async () => {
    if (!formData.symptoms || formData.symptoms.length < 5) return;
    
    setAnalyzingSymptoms(true);
    try {
      // Optional: Add real Gemini call based on env var availability
      if (import.meta.env.VITE_GEMINI_API_KEY) {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `Based on the following patient symptoms, suggest the most appropriate medical specialist (e.g., General Physician, Cardiologist, Dermatologist, Orthopedist, etc.). Respond ONLY with the name of the specialist. Symptoms: ${formData.symptoms}`;
        const result = await model.generateContent(prompt);
        const specialist = result.response.text().trim();
        setBookingMeta(prev => ({ ...prev, specialist }));
      } else {
        // Stub response if no API key
        setTimeout(() => {
          setBookingMeta(prev => ({ ...prev, specialist: 'General Physician' }));
          setAnalyzingSymptoms(false);
        }, 800);
        return;
      }
    } catch (error) {
      console.error("Error analyzing symptoms:", error);
      setBookingMeta(prev => ({ ...prev, specialist: 'General Physician' }));
    }
    setAnalyzingSymptoms(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // 1. Determine Token Number (fetch last token for the day)
      const today = new Date().toISOString().split('T')[0];
      const allAppts = await resilientDb.listDocuments(
        APPWRITE_CONFIG.appointmentsCollectionId,
        [
          Query.orderDesc('tokenNumber'),
          Query.limit(1) // Rough way to get the latest token, ideally filter by date too
        ]
      );
      
      const nextToken = (allAppts.documents.length > 0 ? allAppts.documents[0].tokenNumber : 0) + 1;

      // 2. Insert into Appwrite or mock db
      const doc = await resilientDb.createDocument(
        APPWRITE_CONFIG.appointmentsCollectionId,
        {
          patientName: formData.patientName,
          phoneNumber: formData.phoneNumber,
          symptoms: formData.symptoms,
          urgencyScore: 1, // Standard urgency by default
          tokenNumber: nextToken,
          status: 'waiting',
          paymentStatus: 'pending',
          feeAmount: bookingMeta.feeAmount,
          specialist: bookingMeta.specialist || 'General Physician',
          visitType: bookingMeta.visitType,
          userId: 'anonymous' // Or fetch real user ID
        }
      );

      // Save ID to local storage so QueueTracker knows who the current user is
      localStorage.setItem('currentAppointmentId', doc.$id);
      navigate('/queue');
    } catch (error) {
      console.error("Error booking appointment:", error);
      alert("Failed to create appointment. Make sure your Appwrite collections and indexes exist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800">Book Appointment</h1>
        <p className="text-slate-500 mt-2">Fill in your details to join the live queue.</p>
      </div>

      <div className="glass shadow-xl rounded-2xl overflow-hidden border border-slate-200">
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <User size={16} /> Full Name
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none"
                placeholder="John Doe"
                value={formData.patientName}
                onChange={e => setFormData({...formData, patientName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Phone size={16} /> Phone Number
              </label>
              <input
                required
                type="tel"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none"
                placeholder="10-digit number"
                value={formData.phoneNumber}
                onChange={e => setFormData({...formData, phoneNumber: e.target.value})}
                onBlur={handlePhoneBlur}
              />
            </div>
          </div>

          {bookingMeta.loyaltyApplied && (
            <div className="flex items-start gap-3 p-4 bg-teal-50 border border-teal-100 rounded-lg text-teal-800">
              <Sparkles className="text-teal-500 shrink-0 mt-0.5" size={20} />
              <div>
                <h4 className="font-semibold text-sm">Loyalty Discount Applied!</h4>
                <p className="text-sm opacity-90 mt-1">We found your past completed visits. Your consultation fee has been reduced to ₹300 (Follow-up).</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Activity size={16} /> Presenting Symptoms
            </label>
            <textarea
              required
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none resize-none"
              placeholder="Describe what you're experiencing..."
              value={formData.symptoms}
              onChange={e => setFormData({...formData, symptoms: e.target.value})}
              onBlur={handleSymptomsBlur}
            />
          </div>

          {(analyzingSymptoms || bookingMeta.specialist) && (
            <div className="flex items-center gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-800 transition-all">
              {analyzingSymptoms ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
                  <span className="text-sm font-medium">AI analyzing symptoms for specialist suggestion...</span>
                </>
              ) : (
                <>
                  <Activity className="text-indigo-500 shrink-0" size={20} />
                  <div>
                    <h4 className="font-semibold text-sm">Suggested Specialist</h4>
                    <p className="text-sm opacity-90">{bookingMeta.specialist}</p>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <span className="text-slate-500 flex items-center gap-2">
                <CreditCard size={18} /> Consultation Fee
              </span>
              <span className="text-2xl font-bold text-slate-800">₹{bookingMeta.feeAmount}</span>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full relative py-4 px-6 bg-primary-600 text-white rounded-xl font-bold text-lg shadow-[0_8px_30px_rgb(20,184,166,0.3)] hover:bg-primary-700 hover:shadow-[0_8px_30px_rgb(20,184,166,0.5)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed group overflow-hidden"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Processing...
                </span>
              ) : (
                "Confirm & Generate Token"
              )}
              {/* Shine effect */}
              <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-20 group-hover:animate-shine" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
