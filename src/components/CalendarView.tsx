import React, { useState } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval 
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Gavel } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Hearing } from '../types';

interface CalendarViewProps {
  hearings: Hearing[];
}

export default function CalendarView({ hearings }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const getHearingsForDay = (day: Date) => {
    return hearings.filter(h => {
      const hDate = h.date?.toDate ? h.date.toDate() : new Date(h.date);
      return isSameDay(hDate, day);
    });
  };

  return (
    <div className="premium-card p-8 lg:p-12 overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
        <div>
          <h2 className="text-3xl legal-header mb-1 tracking-tight">Hearing Schedule</h2>
          <p className="text-slate-400 font-medium text-sm flex items-center gap-2">
            <CalendarIcon size={14} />
            Monthly overview of all court appearances
          </p>
        </div>
        
        <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
          <button 
            onClick={prevMonth}
            className="p-3 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl transition-all shadow-sm shadow-transparent hover:shadow-slate-200"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-lg font-bold text-slate-800 px-4 min-w-[160px] text-center">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button 
            onClick={nextMonth}
            className="p-3 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl transition-all shadow-sm shadow-transparent hover:shadow-slate-200"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-100 rounded-3xl overflow-hidden border border-slate-100">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-slate-50 py-4 text-center text-[10px] uppercase font-bold text-slate-400 tracking-widest leading-none">
            {day}
          </div>
        ))}
        
        {calendarDays.map((day, idx) => {
          const dayHearings = getHearingsForDay(day);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, new Date());

          return (
            <div 
              key={day.toString()}
              className={`
                min-h-[140px] bg-white p-4 transition-all relative group
                ${!isCurrentMonth ? 'bg-slate-50/50' : ''}
              `}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`
                  text-sm font-bold w-8 h-8 flex items-center justify-center rounded-full transition-colors
                  ${isToday ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : isCurrentMonth ? 'text-slate-900' : 'text-slate-300'}
                `}>
                  {format(day, 'd')}
                </span>
                {dayHearings.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </div>

              <div className="space-y-1.5">
                {dayHearings.slice(0, 2).map((h, hIdx) => (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={h.hearingId}
                    className="p-1.5 rounded-lg bg-blue-50 text-[10px] font-bold text-blue-700 truncate border border-blue-100 cursor-help"
                    title={h.description || 'Hearing'}
                  >
                    <Gavel size={10} className="inline mr-1" />
                    {h.status === 'scheduled' ? format(h.date?.toDate ? h.date.toDate() : new Date(h.date), 'HH:mm') : h.status}
                  </motion.div>
                ))}
                {dayHearings.length > 2 && (
                  <p className="text-[9px] font-bold text-slate-400 pl-1">
                    + {dayHearings.length - 2} more
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
