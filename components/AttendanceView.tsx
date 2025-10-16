import React, { useState, useMemo } from 'react';
import type { Class, AttendanceRecord } from '../types';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { DayOfWeek } from '../types';

interface AttendanceViewProps {
  classes: Class[];
}

const AttendanceView: React.FC<AttendanceViewProps> = ({ classes }) => {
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
        const dayOfWeek = daysWithClasses[date.getDay() === 0 ? 6 : date.getDay() - 1];

        const classesOnThisDay = classes.filter(c => c.day === dayOfWeek);
        if(classesOnThisDay.length === 0) continue;

        const attendanceRecords = classesOnThisDay.flatMap(c => c.attendance?.filter(a => a.date === dateString) || []);
        
        if (attendanceRecords.length > 0) {
            const present = attendanceRecords.filter(a => a.status === 'present').length;
            const absent = attendanceRecords.filter(a => a.status === 'absent').length;
            data[dateString] = { present, absent, total: attendanceRecords.length };
        }
    }
    return data;
  }, [classes, year, month, daysInMonth]);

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
    return Object.entries(stats).map(([subject, data]) => ({
      subject,
      ...data,
      percentage: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    })).sort((a,b) => a.subject.localeCompare(b.subject));
  }, [classes]);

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
            else bgColor = 'bg-yellow-100 dark:bg-yellow-900';
        }

        const isSelected = selectedDate?.toISOString().split('T')[0] === dateString;
        
        calendarDays.push(
            <div 
                key={i} 
                className={`p-2 border-r border-b dark:border-gray-700 text-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${bgColor} ${isSelected ? 'ring-2 ring-primary-500' : ''}`}
                onClick={() => setSelectedDate(date)}
            >
                <span className="text-sm">{i}</span>
            </div>
        );
    }
    return calendarDays;
  };
  
  const selectedDayDetails = useMemo(() => {
    if (!selectedDate) return null;
    const dateString = selectedDate.toISOString().split('T')[0];
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayOfWeek = days[selectedDate.getDay()] as DayOfWeek;

    const attendedClasses = classes
        .filter(c => c.day === dayOfWeek)
        .map(c => {
            const attendance = c.attendance?.find(a => a.date === dateString);
            return {
                subjectName: c.subjectName,
                status: attendance?.status,
            };
        });

    if (attendedClasses.length === 0) {
        return <p className="text-center text-gray-500 dark:text-gray-400">No classes scheduled for this day.</p>
    }

    return (
        <div className="space-y-2">
            {attendedClasses.map((item, index) => (
                <div key={index} className="flex justify-between items-center p-2 rounded-md bg-gray-50 dark:bg-gray-700">
                    <span className="font-medium">{item.subjectName}</span>
                    {item.status === 'present' && <span className="flex items-center text-green-600 dark:text-green-400 text-sm"><CheckCircle2 size={16} className="mr-1"/> Present</span>}
                    {item.status === 'absent' && <span className="flex items-center text-red-600 dark:text-red-400 text-sm"><XCircle size={16} className="mr-1"/> Absent</span>}
                    {!item.status && <span className="text-gray-500 text-sm">Not Marked</span>}
                </div>
            ))}
        </div>
    );

  }, [selectedDate, classes]);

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
         {selectedDate && (
            <div className="mt-6">
                <h3 className="font-bold mb-2">Details for {selectedDate.toLocaleDateString()}</h3>
                {selectedDayDetails}
            </div>
        )}
      </div>

      <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-fit">
        <h2 className="text-xl font-bold mb-4">Attendance Summary</h2>
        <div className="space-y-4">
          {subjectStats.length > 0 ? subjectStats.map(stat => (
            <div key={stat.subject}>
              <div className="flex justify-between text-sm font-medium">
                <span>{stat.subject}</span>
                <span>{stat.present} / {stat.total}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-1">
                <div 
                  className="h-2.5 rounded-full" 
                  style={{ width: `${stat.percentage}%`, 
                           backgroundColor: stat.percentage < 75 ? (stat.percentage < 50 ? '#ef4444' : '#f59e0b') : '#22c55e'
                  }}
                ></div>
              </div>
              <p className="text-right text-xs text-gray-500 mt-0.5">{stat.percentage}%</p>
            </div>
          )) : (
            <p className="text-center text-gray-500 dark:text-gray-400">No attendance data available.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
