import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, setDoc, orderBy, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, serverTimestamp } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { Case, Hearing } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { 
  ChevronLeft, 
  Plus, 
  MapPin, 
  Clock, 
  Calendar, 
  Gavel, 
  FileText, 
  CheckCircle2, 
  X,
  AlertCircle,
  Briefcase,
  Scale,
  Bell,
  PlusCircle,
  User
} from 'lucide-react';

export default function CaseDetails() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddHearing, setShowAddHearing] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!caseId || !user) return;
      setLoading(true);
      try {
        const docRef = doc(db, 'cases', caseId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data() as Case;
          if (data.lawyerId !== user.uid && data.clientId !== user.uid) {
            navigate('/cases');
            return;
          }
          setCaseData(data);

          const hearingsRef = collection(db, 'cases', caseId, 'hearings');
          const hQuery = query(hearingsRef, orderBy('date', 'desc'));
          const hSnap = await getDocs(hQuery);
          setHearings(hSnap.docs.map(d => ({ ...d.data(), hearingId: d.id } as Hearing)));
        } else {
          navigate('/cases');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `cases/${caseId}`);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [caseId, user, navigate]);

  if (loading) return <div className="flex-1 flex items-center justify-center bg-slate-50 min-h-screen text-slate-400 font-bold uppercase tracking-widest">Accessing Registry Archive...</div>;
  if (!caseData) return null;

  return (
    <div className="p-8 lg:p-14 max-w-7xl mx-auto w-full">
      <button 
        onClick={() => navigate('/cases')}
        className="flex items-center gap-3 text-slate-400 hover:text-slate-900 transition-all mb-12 font-black text-[10px] uppercase tracking-[0.2em] group"
      >
        <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Registry Archive
      </button>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-12">
        <div className="xl:col-span-8 space-y-12">
          <header>
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <span className="bg-slate-950 text-white px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-950/20">
                REF: {caseData.caseNumber}
              </span>
              <StatusBadge status={caseData.status} />
            </div>
            <h2 className="text-6xl legal-header mb-10 leading-tight italic">{caseData.title}</h2>
            
            <div className="premium-card p-10 lg:p-14">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em] mb-6 flex items-center gap-3">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <FileText size={14} strokeWidth={3} />
                </div>
                Case Summary & Strategic Notes
              </h3>
              <p className="text-slate-600 leading-[1.8] font-medium text-lg italic font-serif">
                {caseData.notes || caseData.description || 'Confidential strategic summary pending induction into the record.'}
              </p>
            </div>
          </header>

          <section>
            <div className="flex justify-between items-end mb-10">
              <div>
                <h3 className="text-3xl font-bold italic font-serif text-slate-900 tracking-tight">Timeline of Proceedings</h3>
                <p className="text-sm text-slate-400 font-medium tracking-wide">Automatic reminder sequences active for all scheduled sessions.</p>
              </div>
              {profile?.role === 'lawyer' && (
                <button 
                  onClick={() => setShowAddHearing(true)}
                  className="flex items-center gap-3 bg-blue-600 text-white rounded-[1.2rem] px-8 py-4 text-sm font-bold shadow-2xl shadow-blue-600/20 hover:bg-blue-700 transition-all active:scale-95 duration-200"
                >
                  <PlusCircle size={20} strokeWidth={2.5} />
                  Schedule Registry
                </button>
              )}
            </div>

            <div className="space-y-10 relative before:absolute before:left-[43px] before:top-4 before:bottom-4 before:w-[2px] before:bg-slate-100">
              {hearings.length > 0 ? hearings.map((h, idx) => (
                <motion.div 
                  key={h.hearingId}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="relative pl-24 group"
                >
                  <div className={`absolute left-[34px] top-6 h-5 w-5 rounded-full border-4 border-white shadow-xl z-10 transition-all group-hover:scale-125
                    ${h.status === 'completed' ? 'bg-emerald-500' : h.status === 'scheduled' ? 'bg-blue-600' : 'bg-amber-500'}`} />
                  
                  <div className="premium-card p-8 lg:p-10 group-hover:border-blue-100 border-transparent transition-all">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">
                          {h.date instanceof Timestamp ? format(h.date.toDate(), 'EEEE, MMMM do yyyy') : 'Date Pending'}
                        </p>
                        <h4 className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors tracking-tight">
                          {h.description || 'Procedural Hearing'}
                        </h4>
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full ring-4 ${
                        h.status === 'completed' ? 'bg-emerald-50 text-emerald-600 ring-emerald-500/10' : 'bg-blue-50 text-blue-600 ring-blue-500/10'
                      }`}>
                        {h.status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-slate-50">
                      <div className="flex items-center gap-4 text-slate-400">
                        <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100/50">
                          <Clock size={16} />
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 mb-0.5">Session Time</p>
                          <span className="text-xs font-bold text-slate-700">{h.date instanceof Timestamp ? format(h.date.toDate(), 'HH:mm') : '--:--'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-slate-400">
                        <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100/50">
                          <MapPin size={16} />
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 mb-0.5">Assigned Venue</p>
                          <span className="text-xs font-bold text-slate-700 truncate block max-w-[120px]">{h.courtRoom || 'Main Chambers'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-slate-400">
                        <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100/50">
                          <Gavel size={16} />
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 mb-0.5">Presiding</p>
                          <span className="text-xs font-bold text-slate-700 truncate block max-w-[120px]">{h.judgeName || caseData.judgeName || 'Hon. Magistrate'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )) : (
                <div className="pl-24 py-10">
                  <div className="premium-card p-16 text-center border-dashed border-2 border-slate-200 bg-transparent flex flex-col items-center">
                    <AlertCircle className="text-slate-200 mb-6" size={48} />
                    <h4 className="text-xl font-bold text-slate-900 mb-2">No Proceeding Log</h4>
                    <p className="text-slate-400 text-sm font-medium max-w-xs leading-relaxed">There are no documented hearings or sessions for this matter currently on record.</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 space-y-10">
          <section className="premium-card p-10 bg-slate-950 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-10 italic font-serif text-amber-500">Legal Representation</h3>
              <div className="space-y-10">
                <DetailRow label="Presiding Judge" value={caseData.judgeName} icon={<Scale size={18} />} />
                <DetailRow label="Lead Advocate" value={caseData.advocateName} icon={<Briefcase size={18} />} />
                <DetailRow label="Primary Client" value={caseData.clientName} icon={<User size={18} />} />
                <DetailRow label="Registry Venue" value={caseData.courtName} icon={<MapPin size={18} />} />
              </div>
            </div>
            <div className="absolute right-0 bottom-0 opacity-5 scale-150 rotate-12 -z-0">
              <Gavel size={250} />
            </div>
          </section>

          <section className="premium-card p-10 border-amber-100 bg-amber-50/20">
            <h3 className="text-[10px] font-black text-amber-600 uppercase tracking-[0.25em] mb-6 flex items-center gap-3">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                <Bell size={14} strokeWidth={3} />
              </div>
              System Notification Registry
            </h3>
            <div className="space-y-6">
              <p className="text-xs font-medium text-slate-500 leading-relaxed italic">
                All stakeholders have been notified of the digital registry induction. Automated alert sequences at 5d, 3d, 1d intervals are successfully initialized for this case.
              </p>
              <div className="flex items-center gap-3 text-[10px] font-black text-amber-600 uppercase tracking-widest pt-4 border-t border-amber-200/30">
                <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-glow" />
                Active Monitoring active
              </div>
            </div>
          </section>
        </aside>
      </div>

      <AnimatePresence>
        {showAddHearing && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[3rem] w-full max-w-xl p-14 relative overflow-hidden"
            >
              <button 
                onClick={() => setShowAddHearing(false)}
                className="absolute right-10 top-10 text-slate-300 hover:text-slate-900 transition-colors p-2"
              >
                <X size={28} />
              </button>
              
              <div className="mb-12">
                <h3 className="text-4xl legal-header mb-1 text-slate-900 italic">Schedule Registry</h3>
                <p className="text-slate-400 text-sm font-medium">Coordinate a new procedural hearing for this legal matter.</p>
              </div>

              <AddHearingForm 
                caseId={caseId!} 
                caseData={caseData}
                onSuccess={(newHearing) => {
                  setHearings([newHearing, ...hearings]);
                  setShowAddHearing(false);
                }}
              />
              
              <div className="absolute -left-10 -bottom-10 opacity-5 -z-0">
                <Calendar size={250} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DetailRow({ label, value, icon }: any) {
  return (
    <div className="flex gap-6 group">
      <div className="mt-1 p-3 bg-white/5 rounded-2xl text-slate-500 group-hover:text-amber-500 transition-all duration-300 border border-white/5">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1.5">{label}</p>
        <p className="text-lg font-bold text-white group-hover:text-amber-500 transition-colors tracking-tight">{value || 'Pending Registry'}</p>
      </div>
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
    <span className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.25em] ${styles[status]}`}>
      {status}
    </span>
  );
}

function AddHearingForm({ caseId, caseData, onSuccess }: { caseId: string, caseData: Case, onSuccess: (h: Hearing) => void }) {
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    description: '',
    courtRoom: '',
    judgeName: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const hearingDate = new Date(`${formData.date}T${formData.time}`);
    const hearingId = `hearing_${Date.now()}`;
    
    const newHearing: Hearing = {
      hearingId,
      caseId,
      date: Timestamp.fromDate(hearingDate),
      description: formData.description,
      courtRoom: formData.courtRoom,
      judgeName: formData.judgeName,
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(db, 'cases', caseId, 'hearings', hearingId), newHearing);
      
      // Create Notification for the client if applicable
      if (caseData.clientId) {
        const notificationId = `notif_${Date.now()}`;
        await setDoc(doc(db, 'notifications', notificationId), {
          notificationId,
          userId: caseData.clientId,
          caseId: caseId,
          title: 'New Hearing Scheduled',
          message: `A new hearing has been scheduled for "${caseData.title}" on ${format(hearingDate, 'PPP')} at ${format(hearingDate, 'p')}. Venue: ${formData.courtRoom || 'Main Court'}.`,
          read: false,
          type: 'hearing_reminder',
          timestamp: serverTimestamp()
        });
      }

      // Also notify the lawyer themselves for their alert list
      const lawyerNotifId = `notif_lawyer_${Date.now()}`;
      await setDoc(doc(db, 'notifications', lawyerNotifId), {
        notificationId: lawyerNotifId,
        userId: caseData.lawyerId,
        caseId: caseId,
        title: 'Registry Schedule Updated',
        message: `Matter "${caseData.title}" scheduled for ${format(hearingDate, 'PPP')} at ${format(hearingDate, 'p')}. Venue: ${formData.courtRoom || 'Main Chambers'}. Presiding: ${formData.judgeName || 'Hon. Magistrate'}.`,
        read: false,
        type: 'hearing_reminder',
        timestamp: serverTimestamp()
      });

      onSuccess(newHearing);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `cases/${caseId}/hearings/${hearingId}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <div className="grid grid-cols-2 gap-8">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Hearing Date</label>
          <input 
            type="date" required
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-600 font-bold text-slate-700 shadow-inner"
            value={formData.date}
            onChange={(e) => setFormData({...formData, date: e.target.value})}
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Session Time</label>
          <input 
            type="time" required
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-600 font-bold text-slate-700 shadow-inner"
            value={formData.time}
            onChange={(e) => setFormData({...formData, time: e.target.value})}
          />
        </div>
      </div>
      
      <div>
        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Matter Description</label>
        <input 
          type="text" placeholder="e.g. Cross Examination of Plaintiff"
          className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-600 font-bold text-slate-700 shadow-inner"
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
        />
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Court Venue</label>
          <input 
            type="text" placeholder="e.g. Hall 4B"
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-600 font-bold text-slate-700 shadow-inner"
            value={formData.courtRoom}
            onChange={(e) => setFormData({...formData, courtRoom: e.target.value})}
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Presiding Official</label>
          <input 
            type="text" placeholder="Judge Name"
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-600 font-bold text-slate-700 shadow-inner"
            value={formData.judgeName}
            onChange={(e) => setFormData({...formData, judgeName: e.target.value})}
          />
        </div>
      </div>

      <button 
        type="submit"
        disabled={loading}
        className="w-full bg-slate-900 text-white rounded-[1.5rem] py-5 font-bold shadow-2xl shadow-slate-900/20 hover:bg-blue-600 transition-all disabled:opacity-50 active:scale-[0.98] duration-200 flex items-center justify-center gap-3"
      >
        {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
          <>
            <CheckCircle2 size={24} strokeWidth={2.5} />
            Induct Schedule
          </>
        )}
      </button>
    </form>
  );
}
