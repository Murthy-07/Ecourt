import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { motion } from 'motion/react';
import { Gavel, CheckCircle2, User, Briefcase } from 'lucide-react';

export default function Auth() {
  const { user, profile, setRole } = useAuth();
  const [roleSelection, setRoleSelection] = useState<'lawyer' | 'client' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Sign in failed", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError("Sign-in popup was closed before completion. Please try again.");
      } else if (err.code === 'auth/network-request-failed') {
        setError("Network error. Please check your connection.");
      } else {
        setError(err.message || "An unexpected error occurred during sign-in.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRoleFinalize = async () => {
    if (roleSelection) {
      setLoading(true);
      await setRole(roleSelection);
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl p-10 shadow-2xl text-center"
        >
          <div className="inline-flex p-4 rounded-2xl bg-blue-50 text-blue-600 mb-6">
            <Gavel size={40} />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">eCourt Notify</h2>
          <p className="text-slate-500 mb-10 leading-relaxed italic">Smart Court Hearing Alert System for Legal Professionals & Clients</p>
          
          <button 
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white rounded-2xl py-4 font-semibold hover:bg-slate-800 transition-all disabled:opacity-50 shadow-xl shadow-slate-200"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            {loading ? 'Connecting...' : 'Sign in with Google'}
          </button>

          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-medium"
            >
              {error}
            </motion.div>
          )}
          
          <p className="mt-8 text-xs text-slate-400">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </motion.div>
      </div>
    );
  }

  if (user && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full"
        >
          <div className="text-center mb-12">
            <h2 className="text-4xl font-serif italic text-slate-900 mb-4">Welcome to the Bar</h2>
            <p className="text-slate-500 font-medium tracking-wide">Please select your primary role in the system</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <RoleCard 
              selected={roleSelection === 'lawyer'}
              onClick={() => setRoleSelection('lawyer')}
              icon={<Briefcase size={32} />}
              title="Advocate / Lawyer"
              description="Manage multiple cases, add hearings, and stay alerted about your court appearances."
            />
            <RoleCard 
              selected={roleSelection === 'client'}
              onClick={() => setRoleSelection('client')}
              icon={<User size={32} />}
              title="Client / Petitioner"
              description="Track your own case status and receive timely notifications about upcoming hearings."
            />
          </div>

          <div className="flex justify-center">
            <button 
              onClick={handleRoleFinalize}
              disabled={!roleSelection || loading}
              className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all disabled:opacity-50 disabled:grayscale"
            >
              Start using eCourt Notify
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return null;
}

function RoleCard({ selected, onClick, icon, title, description }: any) {
  return (
    <button 
      onClick={onClick}
      className={`
        text-left p-8 rounded-3xl border-2 transition-all relative overflow-hidden
        ${selected 
          ? 'bg-blue-600 border-blue-600 text-white shadow-2xl shadow-blue-200 -translate-y-1' 
          : 'bg-white border-slate-100 text-slate-900 hover:border-slate-200 shadow-sm'}
      `}
    >
      <div className={`mb-6 flex justify-between items-start`}>
        <div className={`${selected ? 'text-blue-100' : 'text-blue-600'}`}>{icon}</div>
        {selected && <CheckCircle2 size={24} className="text-blue-100" />}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className={`text-sm leading-relaxed ${selected ? 'text-blue-100' : 'text-slate-500'}`}>{description}</p>
      
      {selected && (
        <motion.div 
          layoutId="role-shine"
          className="absolute inset-0 bg-white/10 pointer-events-none"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        />
      )}
    </button>
  );
}
