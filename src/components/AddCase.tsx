import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { motion } from 'motion/react';
import { Briefcase, FileText, Scale, User, CheckCircle2, Hash, Plus } from 'lucide-react';

export default function AddCase() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    caseNumber: '',
    description: '',
    courtName: '',
    clientId: '',
    judgeName: '',
    advocateName: '',
    clientName: '',
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || profile?.role !== 'lawyer') return;

    setLoading(true);
    const caseId = `case_${Date.now()}`;
    const newCase = {
      caseId,
      ...formData,
      lawyerId: user.uid,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'cases', caseId), newCase);
      navigate(`/cases`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `cases/${caseId}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-10 max-w-4xl mx-auto w-full">
      <header className="mb-12">
        <h2 className="text-4xl legal-header mb-2 text-slate-900">Register New Case</h2>
        <p className="text-slate-500 font-medium">Add Case details and manage hearing schedules professionally.</p>
      </header>

      <motion.form 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="premium-card p-10 lg:p-16 space-y-12"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <InputGroup 
            label="Matter Title" 
            icon={<FileText size={18} />}
            value={formData.title}
            onChange={(v) => setFormData({...formData, title: v})}
            placeholder="e.g. State vs. John Doe"
            required
          />
          <InputGroup 
            label="Case Reference Number" 
            icon={<Hash size={18} />}
            value={formData.caseNumber}
            onChange={(v) => setFormData({...formData, caseNumber: v})}
            placeholder="e.g. CC/123/2024"
            required
          />
          <InputGroup 
            label="Court Domain" 
            icon={<Scale size={18} />}
            value={formData.courtName}
            onChange={(v) => setFormData({...formData, courtName: v})}
            placeholder="e.g. District Court, New York"
          />
          <InputGroup 
            label="Presiding Judge" 
            icon={<Scale size={18} />}
            value={formData.judgeName}
            onChange={(v) => setFormData({...formData, judgeName: v})}
            placeholder="e.g. Hon. Justice Smith"
          />
          <InputGroup 
            label="Lead Advocate" 
            icon={<Briefcase size={18} />}
            value={formData.advocateName}
            onChange={(v) => setFormData({...formData, advocateName: v})}
            placeholder="e.g. Sarah Jennings"
          />
          <InputGroup 
            label="Primary Client" 
            icon={<User size={18} />}
            value={formData.clientName}
            onChange={(v) => setFormData({...formData, clientName: v})}
            placeholder="Full Name of the Client"
          />
          <InputGroup 
            label="Digital Client Linkage" 
            icon={<User size={18} />}
            value={formData.clientId}
            onChange={(v) => setFormData({...formData, clientId: v})}
            placeholder="System UID (Optional)"
          />
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Internal Strategy & Notes</label>
          <textarea 
            rows={5}
            className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-8 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all shadow-inner font-medium text-slate-700 placeholder:text-slate-300"
            value={formData.notes}
            onChange={(e) => setFormData({...formData, notes: e.target.value})}
            placeholder="Internal case notes, legal strategy, or upcoming priorities..."
          />
        </div>

        <div className="flex justify-end gap-6 pt-10 border-t border-slate-50">
          <button 
            type="button"
            onClick={() => navigate(-1)}
            className="px-10 py-5 rounded-[1.5rem] font-bold text-slate-400 hover:bg-slate-50 transition-all"
          >
            Abort Registry
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="px-12 py-5 bg-slate-950 text-white rounded-[1.5rem] font-bold shadow-2xl shadow-slate-900/20 hover:bg-blue-600 transition-all flex items-center gap-3 disabled:opacity-50 active:scale-95 duration-200"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
              <>
                <CheckCircle2 size={24} strokeWidth={2.5} />
                Induct Case File
              </>
            )}
          </button>
        </div>
      </motion.form>
    </div>
  );
}

function InputGroup({ label, icon, value, onChange, placeholder, required }: any) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">{label} {required && '*'}</label>
      <div className="relative group">
        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors">
          {icon}
        </div>
        <input 
          type="text"
          className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-14 pr-6 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all placeholder:text-slate-300 font-medium"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
        />
      </div>
    </div>
  );
}
