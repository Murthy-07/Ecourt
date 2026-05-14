import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit, Timestamp, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { Hearing, Case } from '../types';
import { motion } from 'motion/react';
import { Calendar, Clock, MapPin, ChevronRight, AlertCircle, Gavel, Briefcase, CheckCircle2, PlusCircle, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

export default function Dashboard() {
  const { profile, user } = useAuth();
  const [upcomingHearings, setUpcomingHearings] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [stats, setStats] = useState({ active: 0, closed: 0, pending: 0, hearingsThisWeek: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeNotifications: () => void;

    async function fetchDashboardData() {
      if (!user || !profile) return;
      setLoading(true);
      try {
        // 1. Fetch Cases & Stats
        const casesQuery = query(
          collection(db, 'cases'),
          where(profile.role === 'lawyer' ? 'lawyerId' : 'clientId', '==', user.uid)
        );
        
        const casesSnapshot = await getDocs(casesQuery);
        const casesData = casesSnapshot.docs.reduce((acc: any, doc) => {
          acc[doc.id] = { id: doc.id, ...doc.data() };
          return acc;
        }, {});

        const casesArr = Object.values(casesData) as Case[];
        const baseStats = {
          active: casesArr.filter(c => c.status === 'active').length,
          closed: casesArr.filter(c => c.status === 'closed').length,
          pending: casesArr.filter(c => c.status === 'pending').length,
          hearingsThisWeek: 0
        };

        // 2. Fetch Notifications (Real-time)
        const notificationsQuery = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'desc'),
          limit(5)
        );
        unsubscribeNotifications = onSnapshot(notificationsQuery, (snapshot) => {
          setNotifications(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
        });

        // 3. Fetch Upcoming Hearings
        const caseIds = Object.keys(casesData);
        let allHearings: any[] = [];

        if (caseIds.length > 0) {
          const now = new Date();
          const nextWeek = new Date();
          nextWeek.setDate(now.getDate() + 7);

          // Note: In a real app, I'd query a top-level hearings collection if schema allowed
          for (const caseId of caseIds.slice(0, 10)) {
            const hearingsQuery = query(
              collection(db, 'cases', caseId, 'hearings'),
              where('date', '>=', Timestamp.now()),
              orderBy('date', 'asc'),
              limit(5)
            );
            const hearingsSnapshot = await getDocs(hearingsQuery);
            hearingsSnapshot.forEach(doc => {
              const hData = doc.data();
              const hDate = hData.date.toDate();
              allHearings.push({
                ...hData,
                hearingId: doc.id,
                case: casesData[caseId]
              });
              if (hDate <= nextWeek) {
                baseStats.hearingsThisWeek++;
              }
            });
          }
        }

        allHearings.sort((a, b) => a.date.toMillis() - b.date.toMillis());
        setUpcomingHearings(allHearings.slice(0, 10));
        setStats(baseStats);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'dashboard');
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
    return () => {
      if (unsubscribeNotifications) unsubscribeNotifications();
    };
  }, [user, profile]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
          <Gavel className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-400" size={24} />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 lg:p-14 max-w-7xl mx-auto w-full min-h-screen">
      <header className="mb-14 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <div className="space-y-1">
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]"
          >
            Institutional Platform Access
          </motion.p>
          <motion.h2 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl legal-header"
          >
            Welcome, {profile?.displayName?.split(' ')[0] || 'Advocate'}
          </motion.h2>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white px-8 py-5 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6"
        >
          <div className="gold-gradient p-3 rounded-2xl text-slate-900 shadow-lg shadow-amber-500/20">
            <Calendar size={24} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Chronos Registry</p>
            <p className="font-bold text-slate-900 tracking-tight">{format(new Date(), 'EEEE, do MMMM')}</p>
          </div>
        </motion.div>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
        <StatCard label="Total Active Cases" value={stats.active} icon={<Briefcase className="text-blue-500" />} color="blue" delay={0.1} />
        <StatCard label="7-Day Hearings" value={stats.hearingsThisWeek} icon={<Clock className="text-amber-500" />} color="amber" delay={0.2} />
        <StatCard label="Resolved Matters" value={stats.closed} icon={<CheckCircle2 className="text-emerald-500" />} color="emerald" delay={0.3} />
        <StatCard label="Pending Adjournment" value={stats.pending} icon={<AlertCircle className="text-rose-500" />} color="rose" delay={0.4} />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        <div className="xl:col-span-8 space-y-10">
          <section>
            <div className="flex justify-between items-end mb-8">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 italic font-serif">Priority Hearings</h3>
                <p className="text-sm text-slate-400 font-medium">Automatic alerts active for all following matters</p>
              </div>
              <Link to="/hearings" className="group flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors">
                Registry Archive <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            
            {upcomingHearings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {upcomingHearings.map((hearing, idx) => (
                  <motion.div 
                    key={hearing.hearingId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="premium-card p-8 group border-transparent hover:border-blue-100"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.15em]">{hearing.case?.caseNumber}</p>
                        <h4 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors tracking-tight line-clamp-1">{hearing.case?.title}</h4>
                      </div>
                      <div className="bg-slate-50 text-slate-400 p-2 rounded-xl group-hover:bg-blue-50 group-hover:text-blue-600 transition-all">
                        <Gavel size={20} />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Date</p>
                        <p className="text-xs font-bold text-slate-800">{format(hearing.date.toDate(), 'MMM dd, yyyy')}</p>
                      </div>
                      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Time</p>
                        <p className="text-xs font-bold text-slate-800">{format(hearing.date.toDate(), 'HH:mm')}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-slate-400">
                        <MapPin size={14} className="text-slate-300" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{hearing.courtRoom || 'Main Court'}</span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-slate-900/10">
                        {hearing.status}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="premium-card p-16 text-center border-dashed border-2 border-slate-200 bg-transparent flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-6">
                  <Calendar size={32} />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-2">No Scheduled Appearances</h4>
                <p className="text-slate-400 text-sm max-w-xs font-medium">Your calendar is currently clear. Any new case registrations or hearing schedules will appear here.</p>
              </div>
            )}
          </section>
        </div>

        <aside className="xl:col-span-4 space-y-10">
          <section className="dark-gradient rounded-[2rem] p-10 text-white relative overflow-hidden shadow-2xl shadow-slate-900/40">
            <div className="relative z-10">
              <p className="text-amber-500 font-black uppercase tracking-[0.2em] text-[10px] mb-6">Advocate Portal</p>
              <h3 className="text-3xl font-bold mb-8 leading-tight tracking-tight">Expand Your <br/><span className="text-amber-500 italic font-serif">Legal Practice</span></h3>
              
              <Link to="/add-case" className="flex items-center justify-center gap-3 w-full bg-white text-slate-900 rounded-[1.5rem] py-5 font-bold hover:bg-slate-100 transition-all shadow-xl shadow-black/20 group">
                <PlusCircle size={24} className="text-blue-600 transition-transform group-hover:rotate-90 duration-500" />
                Register New Matter
              </Link>

              <div className="mt-8 pt-8 border-t border-white/10 flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">System Load</p>
                  <p className="text-sm font-bold">Optimized (0.4ms)</p>
                </div>
                <div className="flex -space-x-3">
                  {[1,2,3].map(i => (
                    <div key={i} className="w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center text-[10px] font-bold">
                      {i}
                    </div>
                  ))}
                  <div className="w-8 h-8 rounded-full border-2 border-slate-900 bg-amber-500 text-slate-900 flex items-center justify-center text-[10px] font-bold">
                    +
                  </div>
                </div>
              </div>
            </div>
            
            <div className="absolute -right-12 -bottom-12 text-white/5 blur-sm rotate-12 -z-0">
              <Gavel size={300} />
            </div>
          </section>

          <section className="premium-card p-10">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-xl text-amber-600">
                  <Bell size={18} fill="currentColor" />
                </div>
                Recent Alerts
              </h3>
              <div className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
            </div>
            
            <div className="space-y-8">
              {notifications.length > 0 ? notifications.map((n) => {
                const ts = n.timestamp?.toDate ? n.timestamp.toDate() : new Date();
                return (
                  <AlertItem 
                    key={n.id}
                    title={n.title} 
                    time={format(ts, 'HH:mm')} 
                    msg={n.message} 
                    type={n.type === 'hearing_reminder' ? 'alert' : 'system'} 
                  />
                );
              }) : (
                <div className="text-center py-6">
                  <p className="text-xs font-bold text-slate-300 uppercase tracking-widest italic">No pending alerts</p>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color, delay }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="premium-card p-8 flex items-center gap-6 group"
    >
      <div className={`p-4 rounded-2xl bg-${color}-50 group-hover:scale-110 transition-transform duration-500`}>
        {React.cloneElement(icon, { size: 28, strokeWidth: 2.5 })}
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">{label}</p>
        <p className="text-3xl font-bold text-slate-900 tracking-tight">{value}</p>
      </div>
    </motion.div>
  );
}

function AlertItem({ title, time, msg, type }: any) {
  return (
    <div className="flex gap-4 group cursor-pointer">
      <div className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${type === 'alert' ? 'bg-amber-500' : type === 'system' ? 'bg-blue-600' : 'bg-emerald-500'}`} />
      <div>
        <div className="flex justify-between items-center mb-1 gap-4">
          <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{title}</h4>
          <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap">{time}</span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed font-semibold group-hover:text-slate-900 transition-colors">{msg}</p>
      </div>
    </div>
  );
}
