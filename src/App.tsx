/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './lib/firebase';
import { Hearing } from './types';
import { AuthProvider, useAuth } from './components/FirebaseProvider';
import Auth from './components/Auth';
import Navigation from './components/Navigation';
import Dashboard from './components/Dashboard';
import CaseList from './components/CaseList';
import AddCase from './components/AddCase';
import CaseDetails from './components/CaseDetails';
import CalendarView from './components/CalendarView';
import Notifications from './components/Notifications';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  
  if (loading) return null;
  if (!user || !profile) return <Navigate to="/login" />;
  
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Navigation />
      <main className="flex-1 ml-72 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

function SchedulesPage() {
  const { user, profile } = useAuth();
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAllHearings() {
      if (!user || !profile) return;
      try {
        const casesQuery = query(
          collection(db, 'cases'),
          where(profile.role === 'lawyer' ? 'lawyerId' : 'clientId', '==', user.uid)
        );
        const casesSnap = await getDocs(casesQuery);
        const caseIds = casesSnap.docs.map(d => d.id);
        
        let allHearings: Hearing[] = [];
        for (const cid of caseIds.slice(0, 50)) {
          const hSnap = await getDocs(collection(db, 'cases', cid, 'hearings'));
          hSnap.forEach(h => allHearings.push({ ...h.data(), hearingId: h.id } as Hearing));
        }
        setHearings(allHearings);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchAllHearings();
  }, [user, profile]);

  if (loading) return <div className="p-20 text-center text-slate-400">Syncing Master Registry...</div>;

  return (
    <div className="p-8 lg:p-14 max-w-7xl mx-auto w-full">
      <CalendarView hearings={hearings} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/cases" element={
            <ProtectedRoute>
              <CaseList />
            </ProtectedRoute>
          } />
          <Route path="/cases/:caseId" element={
            <ProtectedRoute>
              <CaseDetails />
            </ProtectedRoute>
          } />
          <Route path="/add-case" element={
            <ProtectedRoute>
              <AddCase />
            </ProtectedRoute>
          } />
          <Route path="/hearings" element={
            <ProtectedRoute>
              <SchedulesPage />
            </ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfileView />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

function ProfileView() {
  const { profile, user } = useAuth();
  return (
    <div className="p-10 max-w-3xl mx-auto">
      <h2 className="text-4xl legal-header mb-12">User Profile</h2>
      <div className="bg-white rounded-3xl p-10 shadow-sm border border-slate-100">
        <div className="space-y-8">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Display Name</p>
            <p className="text-xl font-bold text-slate-900">{profile?.displayName}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Email Address</p>
            <p className="text-xl font-bold text-slate-900">{user?.email}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">System Role</p>
            <span className="bg-blue-600 text-white px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider">{profile?.role}</span>
          </div>
          <div className="pt-8 border-t border-slate-50">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">User UID</p>
            <p className="font-mono text-xs text-slate-400 break-all">{user?.uid}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
