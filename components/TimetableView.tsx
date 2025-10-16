import React, { useState, useEffect } from 'react';
import type { Class } from '../types';
import { DayOfWeek, Priority } from '../types';
import { DAYS_OF_WEEK } from '../constants';
import { Edit, Trash2, Clock, MapPin, User, Info, Plus, BarChart, UserCheck, UserX } from 'lucide-react';

interface TimetableViewProps {
  classes: Class[];
  onEdit: (classId: string) => void;
  onDelete: (classId: string) => void;
  onSlotClick: (day: DayOfWeek, time: string) => void;
  onClassClick: (classId: string) => void;
  onUpdateAttendance: (classId: string, status: 'present' | 'absent') => void;
}

const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const ClassCard: React.FC<{ classItem: Class; onEdit: () => void; onDelete: () => void; onUpdateAttendance: (classId: string, status: 'present' | 'absent') => void; }> = ({ classItem, onEdit, onDelete, onUpdateAttendance }) => {
    const priorityStyles: Record<Priority, string> = {
        [Priority.High]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        [Priority.Medium]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
        [Priority.Low]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    };

    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = classItem.attendance?.find(a => a.date === today);
    const presentCount = classItem.attendance?.filter(a => a.status === 'present').length || 0;
    const totalTracked = classItem.attendance?.length || 0;
    const attendancePercentage = totalTracked > 0 ? Math.round((presentCount / totalTracked) * 100) : 100;

    return (
    <div className={`p-4 rounded-lg shadow-md border-l-4 ${classItem.color} bg-white dark:bg-gray-800 mb-4`}>
      <div className="flex justify-between items-start">
        <div className="flex-grow">
          <h3 className="font-bold text-lg">{classItem.subjectName}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center"><User size={14} className="mr-2" />{classItem.facultyName}</p>
        </div>
        <div className="flex items-center space-x-2 flex-shrink-0">
          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${priorityStyles[classItem.priority || Priority.Medium]}`}>{classItem.priority || Priority.Medium}</span>
          <button onClick={onEdit} className="text-blue-500 hover:text-blue-700 dark:hover:text-blue-300"><Edit size={18} /></button>
          <button onClick={onDelete} className="text-red-500 hover:text-red-700 dark:hover:text-red-300"><Trash2 size={18} /></button>
        </div>
      </div>
      <div className="mt-2 space-y-1 text-sm text-gray-700 dark:text-gray-300">
          <p className="flex items-center"><Clock size={14} className="mr-2" />{classItem.startTime} - {classItem.endTime}</p>
          <p className="flex items-center"><MapPin size={14} className="mr-2" />Room: {classItem.roomNumber}</p>
          {classItem.remarks && <p className="flex items-center"><Info size={14} className="mr-2" />{classItem.remarks}</p>}
      </div>
      <div className="mt-4 border-t pt-3 dark:border-gray-700">
        <h4 className="text-sm font-semibold mb-2 flex items-center"><BarChart size={16} className="mr-2" />Attendance</h4>
        <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
            <div>
                 <p className="font-medium">Today's Status:</p>
                 {todayAttendance ? (
                    <div className="flex items-center space-x-2">
                      <span className={`capitalize font-semibold ${todayAttendance.status === 'present' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{todayAttendance.status}</span>
                      <button onClick={() => onUpdateAttendance(classItem.id, todayAttendance.status === 'present' ? 'absent' : 'present')} className="text-xs text-blue-500 hover:underline">(Change)</button>
                    </div>
                ) : (
                    <div className="flex space-x-2 mt-1">
                        <button onClick={() => onUpdateAttendance(classItem.id, 'present')} className="flex items-center text-xs px-2 py-1 rounded-md bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"><UserCheck size={14} className="mr-1"/>Present</button>
                        <button onClick={() => onUpdateAttendance(classItem.id, 'absent')} className="flex items-center text-xs px-2 py-1 rounded-md bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800"><UserX size={14} className="mr-1"/>Absent</button>
                    </div>
                )}
            </div>
            <div>
                <p className="font-medium">Overall:</p>
                <span>{presentCount} of {totalTracked} classes attended ({attendancePercentage}%)</span>
                <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700 mt-1">
                    <div className="bg-blue-500 h-1.5 rounded-full" style={{width: `${attendancePercentage}%`}}></div>
                </div>
            </div>
        </div>
      </div>
    </div>
    );
};


const TimetableView: React.FC<TimetableViewProps> = ({ classes, onEdit, onDelete, onSlotClick, onClassClick, onUpdateAttendance }) => {
  const [view, setView] = useState<'weekly' | 'daily'>('weekly');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => {
      clearInterval(timer);
    };
  }, []);


  const renderWeeklyView = () => {
    const timeSlots = Array.from({ length: 14 }, (_, i) => `${(i + 7).toString().padStart(2, '0')}:00`);
    const currentDay = currentTime.toLocaleString('en-US', { weekday: 'long' }) as DayOfWeek;
    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    
    const priorityIndicator: Record<Priority, string> = {
        [Priority.High]: 'bg-red-500',
        [Priority.Medium]: 'bg-yellow-500',
        [Priority.Low]: 'bg-green-500',
    };

    return (
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg overflow-x-auto">
        <div className="grid grid-cols-[auto_repeat(7,minmax(120px,1fr))]">
          {/* Time column */}
          <div className="font-bold text-center"></div>
          {DAYS_OF_WEEK.map(day => (
            <div key={day} className="font-bold text-center py-2 border-b-2 border-gray-200 dark:border-gray-700">{day.substring(0,3)}</div>
          ))}

          {/* Timetable grid */}
          {timeSlots.map(time => (
            <React.Fragment key={time}>
              <div className="text-xs text-center text-gray-500 dark:text-gray-400 pr-2 pt-2">{time}</div>
              {DAYS_OF_WEEK.map(day => {
                const dayClasses = classes
                  .filter(c => c.day === day)
                  .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
                
                const slotStartMinutes = timeToMinutes(time);
                const slotEndMinutes = slotStartMinutes + 60;
                const isOccupied = dayClasses.some(c => {
                    if (!c.startTime || !c.endTime) return false;
                    const classStartMinutes = timeToMinutes(c.startTime);
                    const classEndMinutes = timeToMinutes(c.endTime);
                    return Math.max(slotStartMinutes, classStartMinutes) < Math.min(slotEndMinutes, classEndMinutes);
                });
                
                return (
                  <div 
                    key={`${day}-${time}`} 
                    className={`border-l border-b border-gray-200 dark:border-gray-700 min-h-[60px] relative ${!isOccupied ? 'group cursor-pointer' : ''}`}
                    onClick={!isOccupied ? () => onSlotClick(day, time) : undefined}
                  >
                     {!isOccupied && (
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-primary-50 dark:bg-primary-900/50 flex items-center justify-center transition-opacity pointer-events-none">
                            <Plus size={20} className="text-primary-500" />
                        </div>
                    )}
                    {dayClasses.map(c => {
                      if (!c.startTime || !c.endTime) return null;
                      const startMinutes = timeToMinutes(c.startTime);
                      const endMinutes = timeToMinutes(c.endTime);
                      
                      const isCurrentClass = c.day === currentDay && startMinutes <= currentMinutes && currentMinutes < endMinutes;
                      const height = endMinutes - startMinutes;

                      const timeMatches = Math.floor(startMinutes / 60) === parseInt(time.split(':')[0]);

                      if (!timeMatches) return null;

                      return (
                        <div
                          key={c.id}
                          className={`absolute w-full p-1 rounded-md text-xs z-10 ${c.color} border cursor-pointer hover:ring-2 hover:ring-primary-500 transition-shadow ${isCurrentClass ? 'ring-2 ring-offset-2 ring-yellow-400 dark:ring-yellow-500 dark:ring-offset-gray-800 animate-pulse' : ''}`}
                          style={{
                              top: `${(startMinutes % 60)}px`,
                              height: `${height}px`,
                          }}
                           onClick={(e) => { e.stopPropagation(); onClassClick(c.id); }}
                        >
                          <div className={`absolute top-1 right-1 w-2 h-2 rounded-full ${priorityIndicator[c.priority || Priority.Medium]}`}></div>
                          <p className="font-bold truncate">{c.subjectName}</p>
                          <p className="truncate">{c.roomNumber}</p>
                          <p className="truncate">{c.startTime}-{c.endTime}</p>
                        </div>
                      );
                    })}
                  </div>
                )
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  };
  
  const renderDailyView = () => {
    const today = new Date().toLocaleString('en-US', { weekday: 'long' }) as DayOfWeek;
    const [selectedDay, setSelectedDay] = useState<DayOfWeek>(today);
    const dayClasses = classes
        .filter(c => c.day === selectedDay)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    return (
      <div>
        <div className="flex space-x-2 mb-4 overflow-x-auto pb-2">
            {DAYS_OF_WEEK.map(day => (
                <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${selectedDay === day ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}
                >
                    {day}
                </button>
            ))}
        </div>
        {dayClasses.length > 0 ? (
            dayClasses.map(c => (
              <ClassCard key={c.id} classItem={c} onEdit={() => onEdit(c.id)} onDelete={() => onDelete(c.id)} onUpdateAttendance={onUpdateAttendance} />
            ))
        ) : (
            <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <p className="text-gray-500 dark:text-gray-400">No classes scheduled for {selectedDay}.</p>
            </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="flex justify-center mb-4 bg-gray-200 dark:bg-gray-700 rounded-full p-1 w-max mx-auto">
        <button
          onClick={() => setView('weekly')}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold ${view === 'weekly' ? 'bg-white dark:bg-gray-900 text-primary-600 dark:text-primary-300 shadow' : 'text-gray-600 dark:text-gray-300'}`}
        >
          Weekly
        </button>
        <button
          onClick={() => setView('daily')}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold ${view === 'daily' ? 'bg-white dark:bg-gray-900 text-primary-600 dark:text-primary-300 shadow' : 'text-gray-600 dark:text-gray-300'}`}
        >
          Daily
        </button>
      </div>
      {view === 'weekly' ? renderWeeklyView() : renderDailyView()}
    </div>
  );
};

export default TimetableView;