import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { Case } from '../types';
import { motion } from 'motion/react';
import { Search, Briefcase, ChevronRight, Scale, Gavel, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CaseList() {
  const { user, profile } = useAuth();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'closed' | 'pending' | 'adjourned' | 'scheduled'>('all');

  useEffect(() => {
    async function fetchCases() {
      if (!user || !profile) return;
      try {
        const q = query(
          collection(db, 'cases'),
          where(profile.role === 'lawyer' ? 'lawyerId' : 'clientId', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        setCases(snapshot.docs.map(doc => ({ ...doc.data(), caseId: doc.id }) as Case));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'cases');
      } finally {
        setLoading(false);
      }
    }
    fetchCases();
  }, [user, profile]);

  const filteredCases = cases.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.advocateName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.courtName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="flex-1 flex items-center justify-center bg-slate-50 min-h-screen"><div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div></div>;

  return (
    <div className="p-8 lg:p-14 max-w-7xl mx-auto w-full">
      <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
        <div>
          <h2 className="text-5xl legal-header mb-2 italic">Court Records</h2>
          <p className="text-slate-400 font-medium tracking-wide">Registry of all active and historical legal matters.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative group">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search Title, ID, or Judge..."
              className="pl-14 pr-8 py-4 bg-white border border-slate-100 rounded-3xl outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all shadow-sm w-full sm:w-80 font-bold text-slate-700"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select 
            className="px-8 py-4 bg-white border border-slate-100 rounded-3xl outline-none focus:ring-2 focus:ring-blue-600 transition-all shadow-sm font-bold text-sm text-slate-700 cursor-pointer min-w-[180px]"
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
          >
            <option value="all">All Matters</option>
            <option value="active">Active Track</option>
            <option value="scheduled">Scheduled</option>
            <option value="adjourned">Adjourned</option>
            <option value="closed">Closed Cases</option>
          </select>
        </div>
      </header>

      {filteredCases.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredCases.map((c, idx) => (
            <motion.div 
              key={c.caseId}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="premium-card p-10 group relative border-transparent hover:border-blue-100"
            >
              <div className="flex justify-between items-start mb-8">
                <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 shadow-sm border border-slate-100/50">
                  <Briefcase size={28} strokeWidth={2.5} />
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="mb-10 min-h-[5rem]">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.25em] mb-2">{c.caseNumber || 'UNREF'}</p>
                <h3 className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors tracking-tight leading-tight line-clamp-2">{c.title}</h3>
              </div>

              <div className="space-y-5 mb-10 pt-8 border-t border-slate-50">
                <div className="flex items-center gap-4 text-slate-500">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                    <Scale size={16} />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 leading-none mb-1">Jurisdiction</p>
                    <p className="text-xs font-bold text-slate-700 truncate font-serif italic">{c.courtName || 'Local Registry'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-slate-500">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                    <Gavel size={16} />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 leading-none mb-1">Presiding</p>
                    <p className="text-xs font-bold text-slate-700 truncate font-serif italic">{c.judgeName || 'Hon. Magistrate'}</p>
                  </div>
                </div>
              </div>

              <Link 
                to={`/cases/${c.caseId}`}
                className="flex items-center justify-center gap-3 w-full py-5 bg-slate-950 text-white rounded-[1.5rem] font-bold text-sm hover:bg-blue-600 transition-all shadow-xl shadow-slate-950/20 group-hover:-translate-y-1 active:scale-95 duration-300"
              >
                Access Proceedings
                <ChevronRight size={18} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="premium-card p-24 text-center border-dashed border-2 border-slate-200 bg-transparent flex flex-col items-center">
          <div className="w-28 h-28 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-8 border-8 border-white shadow-2xl">
            <Search size={44} />
          </div>
          <h4 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">No Matching Records</h4>
          <p className="text-slate-400 font-medium max-w-sm leading-relaxed mb-10">We couldn't locate any legal matters matching your current filters or search criteria in the registry.</p>
          <div className="flex gap-4">
            <button 
              onClick={() => { setSearchTerm(''); setFilter('all'); }}
              className="px-10 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95"
            >
              Reset Filters
            </button>
            {profile?.role === 'lawyer' && (
              <Link to="/add-case" className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-600/20">
                Register New Matter
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: Case['status'] }) {
  const styles = {
    active: 'bg-blue-50 text-blue-600 ring-4 ring-blue-500/10',
    scheduled: 'bg-amber-50 text-amber-600 ring-4 ring-amber-500/10',
    adjourned: 'bg-rose-50 text-rose-600 ring-4 ring-rose-500/10',
    closed: 'bg-emerald-50 text-emerald-600 ring-4 ring-emerald-500/10',
    pending: 'bg-slate-50 text-slate-400 ring-4 ring-slate-500/10'
  };

  return (
    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.15em] ${styles[status]}`}>
      {status}
    </span>
  );
}
