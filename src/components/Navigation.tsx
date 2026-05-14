import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Gavel, 
  LayoutDashboard, 
  Briefcase, 
  Calendar, 
  Bell, 
  LogOut, 
  PlusCircle,
  User as UserIcon
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from './FirebaseProvider';

export default function Navigation() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      where('read', '==', false)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size);
    });
    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  return (
    <nav className="fixed left-0 top-0 h-full w-72 glass-nav text-slate-400 p-8 flex flex-col z-50">
      <div className="flex items-center gap-4 mb-14">
        <div className="gold-gradient p-3 rounded-2xl text-slate-900 shadow-xl shadow-amber-500/20 ring-4 ring-amber-500/10">
          <Gavel size={28} strokeWidth={2.5} />
        </div>
        <div>
          <h1 className="text-white text-xl font-bold tracking-tight leading-none mb-1">eCourt Notify</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-amber-500 font-bold italic">Legacy Platform</p>
        </div>
      </div>

      <div className="space-y-2 flex-1 scrollbar-hide overflow-y-auto">
        <p className="text-[10px] uppercase font-black text-slate-600 mb-6 px-4 tracking-[0.15em]">Legal Suite</p>
        
        <NavItem to="/" icon={<LayoutDashboard size={20} />} label="Dashboard" />
        <NavItem to="/cases" icon={<Briefcase size={20} />} label="Court Records" />
        <NavItem to="/hearings" icon={<Calendar size={20} />} label="Schedule Registry" />
        
        {profile?.role === 'lawyer' && (
          <NavItem to="/add-case" icon={<PlusCircle size={20} />} label="Register Case" />
        )}

        <div className="pt-10">
          <p className="text-[10px] uppercase font-black text-slate-600 mb-6 px-4 tracking-[0.15em]">Admin & Alerts</p>
          <NavItem to="/notifications" icon={<Bell size={20} />} label="Smart Alerts" badge={unreadCount > 0 ? unreadCount : undefined} />
          <NavItem to="/profile" icon={<UserIcon size={20} />} label="Account Profile" />
        </div>
      </div>

      <div className="pt-8 mt-4 border-t border-white/5">
        <div className="mb-6 px-4 py-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-white font-bold text-sm">
            {profile?.displayName?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white truncate">{profile?.displayName}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{profile?.role}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-5 py-4 w-full rounded-2xl hover:bg-red-500/10 hover:text-red-400 transition-all text-sm font-semibold group"
        >
          <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
          Terminate Session
        </button>
      </div>
    </nav>
  );
}

function NavItem({ to, icon, label, badge }: { to: string, icon: React.ReactNode, label: string, badge?: number }) {
  return (
    <NavLink 
      to={to}
      className={({ isActive }) => `
        flex items-center justify-between px-4 py-4 rounded-2xl transition-all duration-300 group
        ${isActive 
          ? 'bg-white/5 text-white shadow-[0_4px_12px_rgba(0,0,0,0.1)]' 
          : 'hover:bg-white/5 hover:text-white'}
      `}
    >
      <div className="flex items-center gap-4">
        <span className="transition-transform group-hover:scale-110 duration-300">{icon}</span>
        <span className="text-sm font-semibold tracking-wide">{label}</span>
      </div>
      {badge && (
        <span className="bg-amber-500 text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-amber-500/20">
          {badge}
        </span>
      )}
    </NavLink>
  );
}
