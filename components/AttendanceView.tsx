import React, { useState, useMemo } from 'react';
import type { Class, ExtraClass } from '../types';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, UserCheck, UserX } from 'lucide-react';
import { DayOfWeek } from '../types';

interface AttendanceViewProps {
  classes: Class[];
  extraClasses: ExtraClass[];
  onUpdateAttendance: (classId: string, status: 'present' | 'absent', date: string) => void;
  onUpdateExtraClassAttendance: (extraClassId: string, status: 'present' | 'absent') => void;
  onMarkAllForDay: (date: string, status: 'present' | 'absent') => void;
}

const AttendanceView: React.FC<AttendanceViewProps> = ({ classes, extraClasses, onUpdateAttendance, onUpdateExtraClassAttendance, onMarkAllForDay }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0=Sun, 1=Mon
  const startDayOffset = (firstDayOfMonth === 0) ? 6 : firstDayOfMonth - 1; // 0=Mon, 6=Sun


  const attendanceData = useMemo(() => {
    const data: Record<string, { present: number, absent: number, total: number }> = {};
    const daysWithClasses = Object.values(DayOfWeek);
    
    for(let i=1; i <= daysInMonth; i++) {
        const date = new Date(year, month, i);
        const dateString = date.toISOString().split('T')[0];
        const dayOfWeekIndex = date.getDay();
        const dayOfWeek = daysWithClasses[dayOfWeekIndex === 0 ? 6 : dayOfWeekIndex - 1];

        const classesOnThisDay = classes.filter(c => c.day === dayOfWeek);
        const extraClassesOnThisDay = extraClasses.filter(ec => ec.date === dateString && ec.isAttendanceRequired);
        
        if(classesOnThisDay.length === 0 && extraClassesOnThisDay.length === 0) continue;

        const scheduledClassCount = classesOnThisDay.length + extraClassesOnThisDay.length;
        
        const regularAttendance = classesOnThisDay.flatMap(c => c.attendance?.filter(a => a.date === dateString) || []);
        const regularPresent = regularAttendance.filter(a => a.status === 'present').length;
        const regularAbsent = regularAttendance.filter(a => a.status === 'absent').length;

        const extraPresent = extraClassesOnThisDay.filter(ec => ec.attendanceStatus === 'present').length;
        const extraAbsent = extraClassesOnThisDay.filter(ec => ec.attendanceStatus === 'absent').length;
        
        const totalPresent = regularPresent + extraPresent;
        const totalAbsent = regularAbsent + extraAbsent;

        if (totalPresent > 0 || totalAbsent > 0) {
            data[dateString] = { present: totalPresent, absent: totalAbsent, total: scheduledClassCount };
        }
    }
    return data;
  }, [classes, extraClasses, year, month, daysInMonth]);

  const subjectStats = useMemo(() => {
    const stats: Record<string, { present: number, total: number }> = {};
    
    classes.forEach(c => {
        if (!stats[c.subjectName]) {
            stats[c.subjectName] = { present: 0, total: 0 };
        }
        c.attendance?.forEach(att => {
            stats[c.subjectName].total++;
            if (att.status === 'present') {
                stats[c.subjectName].present++;
            }
        });
    });

    extraClasses.forEach(ec => {
      if (ec.isAttendanceRequired) {
        if (!stats[ec.subjectName]) {
            stats[ec.subjectName] = { present: 0, total: 0 };
        }
        if (ec.attendanceStatus === 'present' || ec.attendanceStatus === 'absent') {
          stats[ec.subjectName].total++;
          if (ec.attendanceStatus === 'present') {
            stats[ec.subjectName].present++;
          }
        }
      }
    });

    return Object.entries(stats).map(([subject, data]) => ({
      subject,
      ...data,
      percentage: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    })).sort((a,b) => a.subject.localeCompare(b.subject));
  }, [classes, extraClasses]);

  const renderCalendar = () => {
    const calendarDays = [];
    for (let i = 0; i < startDayOffset; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="border-r border-b dark:border-gray-700"></div>);
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const date = new Date(year, month, i);
        const dateString = date.toISOString().split('T')[0];
        const dayData = attendanceData[dateString];

        let bgColor = 'bg-transparent';
        if (dayData) {
            if (dayData.present === dayData.total) bgColor = 'bg-green-100 dark:bg-green-900';
            else if (dayData.absent === dayData.total) bgColor = 'bg-red-100 dark:bg-red-900';
            else if (dayData.present > 0 || dayData.absent > 0) bgColor = 'bg-yellow-100 dark:bg-yellow-900';
        }

        const isSelected = selectedDate?.toISOString().split('T')[0] === dateString;
        const isToday = new Date().toISOString().split('T')[0] === dateString;
        
        calendarDays.push(
            <div 
                key={i} 
                className={`p-2 h-14 border-r border-b dark:border-gray-700 text-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center ${bgColor} ${isSelected ? 'ring-2 ring-primary-500' : ''}`}
                onClick={() => setSelectedDate(date)}
            >
                <span className={`text-sm w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-primary-600 text-white' : ''}`}>{i}</span>
            </div>
        );
    }
    return calendarDays;
  };
  
  const selectedDayDetails = useMemo(() => {
    if (!selectedDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isMarkable = selectedDate <= today;

    const dateString = selectedDate.toISOString().split('T')[0];
    const days = Object.values(DayOfWeek);
    const dayOfWeek = days[selectedDate.getDay() === 0 ? 6 : selectedDate.getDay() - 1];

    const attendedClasses = classes
        .filter(c => c.day === dayOfWeek)
        .map(c => {
            const attendance = c.attendance?.find(a => a.date === dateString);
            return {
                id: c.id,
                subjectName: c.subjectName,
                status: attendance?.status,
                isExtra: false,
            };
        });
    
    const attendedExtraClasses = extraClasses
      .filter(ec => ec.date === dateString)
      .map(ec => ({
        id: ec.id,
        subjectName: ec.subjectName,
        status: ec.isAttendanceRequired ? ec.attendanceStatus : 'not-required',
        isExtra: true,
      }));

    const combinedClasses = [...attendedClasses, ...attendedExtraClasses];

    if (combinedClasses.length === 0) {
        return <p className="text-center text-gray-500 dark:text-gray-400">No classes scheduled for this day.</p>
    }
    
    const markableClassesExist = isMarkable && combinedClasses.some(c => c.status !== 'not-required');

    return (
        <div className="space-y-3">
             {markableClassesExist && (
                <div className="flex items-center justify-end space-x-2 mb-4 pb-4 border-b dark:border-gray-600">
                    <span className="text-sm font-medium mr-auto text-gray-600 dark:text-gray-300 self-center">Quick Actions:</span>
                    <button 
                        onClick={() => onMarkAllForDay(dateString, 'present')}
                        className="flex items-center text-xs px-2 py-1.5 rounded-md font-semibold bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"
                    >
                        Mark All Present
                    </button>
                    <button 
                        onClick={() => onMarkAllForDay(dateString, 'absent')}
                        className="flex items-center text-xs px-2 py-1.5 rounded-md font-semibold bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800"
                    >
                        Mark All Absent
                    </button>
                </div>
            )}
            {combinedClasses.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                    <div className="flex-grow">
                      <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center">
                        {item.subjectName}
                        {item.isExtra && <span className="ml-2 px-1.5 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Extra</span>}
                      </span>
                    </div>
                    <div className="flex-shrink-0">
                      {item.status === 'not-required' && <span className="text-gray-400 dark:text-gray-500 text-sm font-medium">Not Required</span>}
                      
                      {isMarkable && item.status !== 'not-required' && (
                        <div className="flex items-center space-x-2">
                           <button 
                              onClick={() => item.isExtra ? onUpdateExtraClassAttendance(item.id, 'present') : onUpdateAttendance(item.id, 'present', dateString)}
                              className={`flex items-center text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${item.status === 'present' ? 'bg-green-600 text-white shadow' : 'bg-gray-200 text-gray-700 hover:bg-green-200 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-green-800'}`}
                            >
                              <UserCheck size={14} className="mr-1"/> Present
                           </button>
                           <button 
                              onClick={() => item.isExtra ? onUpdateExtraClassAttendance(item.id, 'absent') : onUpdateAttendance(item.id, 'absent', dateString)}
                              className={`flex items-center text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${item.status === 'absent' ? 'bg-red-600 text-white shadow' : 'bg-gray-200 text-gray-700 hover:bg-red-200 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-red-800'}`}
                            >
                              <UserX size={14} className="mr-1"/> Absent
                           </button>
                        </div>
                      )}

                      {!isMarkable && item.status !== 'not-required' && (
                        <>
                          {item.status === 'present' && <span className="flex items-center text-green-600 dark:text-green-400 text-sm font-medium"><CheckCircle2 size={16} className="mr-1.5"/> Present</span>}
                          {item.status === 'absent' && <span className="flex items-center text-red-600 dark:text-red-400 text-sm font-medium"><XCircle size={16} className="mr-1.5"/> Absent</span>}
                          {!item.status && <span className="text-gray-500 text-sm font-medium">Not Marked</span>}
                        </>
                      )}
                    </div>
                </div>
            ))}
        </div>
    );

  }, [selectedDate, classes, extraClasses, onUpdateAttendance, onUpdateExtraClassAttendance, onMarkAllForDay]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-4">
          <button onClick={goToPreviousMonth} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronLeft /></button>
          <h2 className="text-xl font-bold">{monthName} {year}</h2>
          <button onClick={goToNextMonth} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronRight /></button>
        </div>
        <div className="grid grid-cols-7 border-t border-l dark:border-gray-700">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} className="font-bold text-center text-sm py-2 border-r border-b dark:border-gray-700">{day}</div>
          ))}
          {renderCalendar()}
        </div>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-4 text-xs text-gray-600 dark:text-gray-400">
            <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-100 dark:bg-green-900 mr-2 border border-green-300 dark:border-green-700"></span> Fully Attended</div>
            <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-yellow-100 dark:bg-yellow-900 mr-2 border border-yellow-300 dark:border-yellow-700"></span> Partially Attended</div>
            <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-100 dark:bg-red-900 mr-2 border border-red-300 dark:border-red-700"></span> Fully Absent</div>
        </div>
         {selectedDate ? (
            <div className="mt-6 border-t dark:border-gray-700 pt-4">
                <h3 className="font-bold mb-3 text-lg text-gray-800 dark:text-gray-200">Details for {selectedDate.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
                {selectedDayDetails}
            </div>
        ) : (
             <div className="mt-6 border-t dark:border-gray-700 pt-6 text-center">
                <p className="text-gray-500 dark:text-gray-400">Select a day from the calendar to view and edit attendance details.</p>
            </div>
        )}
      </div>

      <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-fit">
        <h2 className="text-xl font-bold mb-4">Attendance Summary</h2>
        <div className="space-y-3">
          {subjectStats.length > 0 ? subjectStats.map(stat => {
              const color = stat.percentage < 75 ? (stat.percentage < 50 ? '#ef4444' : '#f59e0b') : '#22c55e';
              return (
                <div key={stat.subject} className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4 className="font-bold text-gray-800 dark:text-gray-100">{stat.subject}</h4>
                    <span className="font-bold text-lg" style={{ color: color }}>
                      {stat.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-600">
                    <div 
                      className="h-2.5 rounded-full transition-all duration-500" 
                      style={{ 
                        width: `${stat.percentage}%`, 
                        backgroundColor: color
                      }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span>Attended: {stat.present}</span>
                    <span>Total Marked: {stat.total}</span>
                  </div>
                </div>
              )
          }) : (
            <p className="text-center text-gray-500 dark:text-gray-400">No attendance data available.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;