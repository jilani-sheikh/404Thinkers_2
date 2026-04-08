import { databases, APPWRITE_CONFIG } from './appwrite';
import { ID } from 'appwrite';

// A resilient Data Service wrapper that falls back to LocalStorage if Appwrite fails.
// This allows the prototype and sample data to work even if the backend schema has missing fields.

const LOCAL_KEY_PREFIX = 'nexushealth_mock_';

const getMockData = (collectionId) => {
  let data = localStorage.getItem(LOCAL_KEY_PREFIX + collectionId);
  if (!data && collectionId === APPWRITE_CONFIG.appointmentsCollectionId) {
    // Seed sample data for appointments
    const sampleData = [
      { $id: 'mock_1', patientName: 'John Doe', phoneNumber: '1111111111', symptoms: 'Mild Fever', tokenNumber: 1, status: 'completed', feeAmount: 500, visitType: 'new', paymentStatus: 'paid' },
      { $id: 'mock_2', patientName: 'Jane Smith', phoneNumber: '2222222222', symptoms: 'Stomach Ache', tokenNumber: 2, status: 'in-consultation', checkInTime: new Date(Date.now() - 5*60000).toISOString(), feeAmount: 500, visitType: 'new', paymentStatus: 'pending' },
      { $id: 'mock_3', patientName: 'Mike Johnson', phoneNumber: '3333333333', symptoms: 'Headache', tokenNumber: 3, status: 'waiting', feeAmount: 500, visitType: 'new', paymentStatus: 'pending' },
      { $id: 'mock_4', patientName: 'Sarah Connor', phoneNumber: '4444444444', symptoms: 'Follow up', tokenNumber: 4, status: 'waiting', feeAmount: 300, visitType: 'follow_up', paymentStatus: 'pending' }
    ];
    localStorage.setItem(LOCAL_KEY_PREFIX + collectionId, JSON.stringify(sampleData));
    
    // Seed initial average stats for realistic 15 min alert
    localStorage.setItem('hospital_stats_avg', JSON.stringify({ totalMins: 45, count: 5 }));
    data = JSON.stringify(sampleData);
  } else if (!data) {
    data = "[]";
  }
  return JSON.parse(data);
};

const saveMockData = (collectionId, data) => {
  localStorage.setItem(LOCAL_KEY_PREFIX + collectionId, JSON.stringify(data));
};

export const resilientDb = {
  listDocuments: async (collectionId, queries = []) => {
    try {
      // Try actual Appwrite first
      const res = await databases.listDocuments(APPWRITE_CONFIG.databaseId, collectionId, queries);
      return res;
    } catch (error) {
      console.warn(`Appwrite listDocuments failed for ${collectionId}. Falling back to mock data.`, error);
      let docs = getMockData(collectionId);
      
      // We implement limited mock querying logic to support demo
      // Very basic filtering to make the QueueTracker and BookingForm work
      let filtered = docs;
      for (const queryStr of queries) {
        // Appwrite Query.equal('key', 'val') => generates string formatted query
        // E.g., 'equal("status", ["waiting","in-consultation"])'
        if (queryStr.startsWith('equal("status"')) {
           const matches = queryStr.match(/equal\("status", \[(.*?)\]\)/);
           if (matches) {
             const allowedStatuses = matches[1].replace(/"/g, '').split(',');
             filtered = filtered.filter(d => allowedStatuses.includes(d.status));
           } else {
             const singleMatch = queryStr.match(/equal\("status", \["(.*?)"\]\)/);
             if (singleMatch) filtered = filtered.filter(d => d.status === singleMatch[1]);
           }
        }
        else if (queryStr.startsWith('equal("phoneNumber"')) {
           const match = queryStr.match(/equal\("phoneNumber", \["(.*?)"\]\)/);
           if (match) filtered = filtered.filter(d => d.phoneNumber === match[1]);
        }
      }

      // Sort by tokenNumber asc if any query contains orderAsc
      if (queries.some(q => q.includes('orderAsc("tokenNumber"'))) {
         filtered.sort((a,b) => a.tokenNumber - b.tokenNumber);
      }
      if (queries.some(q => q.includes('orderDesc("tokenNumber"'))) {
         filtered.sort((a,b) => b.tokenNumber - a.tokenNumber);
      }

      return { total: filtered.length, documents: filtered };
    }
  },

  createDocument: async (collectionId, data) => {
    try {
      return await databases.createDocument(APPWRITE_CONFIG.databaseId, collectionId, ID.unique(), data);
    } catch (error) {
      console.warn(`Appwrite createDocument failed. Saving to mock data.`, error);
      const docs = getMockData(collectionId);
      const newDoc = { ...data, $id: 'mock_'+Date.now(), $createdAt: new Date().toISOString() };
      docs.push(newDoc);
      saveMockData(collectionId, docs);
      
      // Dispatch custom event to mimic Realtime for identical tabs
      window.dispatchEvent(new Event('mock_db_update'));
      return newDoc;
    }
  },

  updateDocument: async (collectionId, documentId, data) => {
    try {
      return await databases.updateDocument(APPWRITE_CONFIG.databaseId, collectionId, documentId, data);
    } catch (error) {
      console.warn(`Appwrite updateDocument failed. Updating mock data.`, error);
      const docs = getMockData(collectionId);
      const idx = docs.findIndex(d => d.$id === documentId);
      if (idx !== -1) {
         docs[idx] = { ...docs[idx], ...data };
         saveMockData(collectionId, docs);
         window.dispatchEvent(new Event('mock_db_update'));
         return docs[idx];
      }
      throw new Error("Document not found in mock");
    }
  }
};
