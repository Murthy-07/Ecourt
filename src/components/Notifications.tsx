import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './FirebaseProvider';
import { Notification } from '../types';
import { motion } from 'motion/react';
import { Bell, Check, Trash2, Calendar, FileText, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchNotifications() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'desc')
        );
        const snapshot = await getDocs(q);
        setNotifications(snapshot.docs.map(doc => ({ ...doc.data() } as Notification)));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } finally {
        setLoading(false);
      }
    }
    fetchNotifications();
  }, [user]);

  const markAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
      setNotifications(notifications.map(n => n.notificationId === notificationId ? { ...n, read: true } : n));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  };

  if (loading) return <div className="flex-1 flex items-center justify-center bg-slate-50 min-h-screen text-slate-400 font-bold uppercase tracking-widest italic">Authenticating Secure Feed...</div>;

  return (
    <div className="p-8 lg:p-14 max-w-5xl mx-auto w-full">
      <header className="mb-14">
        <h2 className="text-5xl legal-header mb-2 italic">Smart Alerts</h2>
        <p className="text-slate-400 font-medium tracking-wide">Secure notification feed for all registry updates and schedule changes.</p>
      </header>

      {notifications.length > 0 ? (
        <div className="space-y-6">
          {notifications.map((n, idx) => (
            <motion.div 
              key={n.notificationId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`premium-card p-8 lg:p-10 flex flex-col md:flex-row gap-8 items-start md:items-center relative overflow-hidden group
                ${n.read ? 'opacity-80 grayscale-[0.5]' : 'border-l-4 border-l-blue-600'}
              `}
            >
              <div className={`p-4 rounded-2xl shrink-0 ${
                n.type === 'hearing_reminder' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
              }`}>
                {n.type === 'hearing_reminder' ? <Calendar size={28} /> : <FileText size={28} />}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight">
                    {n.title}
                  </h3>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shadow-glow" />
                  )}
                </div>
                <p className="text-slate-600 font-medium leading-relaxed italic pr-10">
                  {n.message}
                </p>
                <div className="flex items-center gap-4 mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <div className="flex items-center gap-2">
                    <Clock size={12} />
                    {n.timestamp?.toDate ? format(n.timestamp.toDate(), 'PPP p') : 'Just now'}
                  </div>
                  {n.caseId && (
                    <span className="text-blue-600">REF: {n.caseId}</span>
                  )}
                </div>
              </div>

              {!n.read && (
                <button 
                  onClick={() => markAsRead(n.notificationId)}
                  className="px-6 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 transition-all flex items-center gap-2 shadow-xl shadow-slate-900/10 active:scale-95"
                >
                  <Check size={14} strokeWidth={3} />
                  Archive Notice
                </button>
              )}

              {/* Decorative element */}
              <div className="absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-slate-50/50 to-transparent pointer-events-none" />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="premium-card p-24 text-center border-dashed border-2 border-slate-200 bg-transparent flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-8 border-4 border-white shadow-xl">
            <Bell size={40} />
          </div>
          <h4 className="text-2xl font-bold text-slate-900 mb-3 italic font-serif">Inbox Vacant</h4>
          <p className="text-slate-400 text-sm max-w-sm font-medium leading-relaxed">System notifications will manifest here as cases are inducted and hearings are scheduled into the registry.</p>
        </div>
      )}
    </div>
  );
}
