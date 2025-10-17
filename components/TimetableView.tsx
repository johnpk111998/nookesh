
import React, { useState, useEffect, useMemo } from 'react';
import type { Class, ExtraClass } from '../types';
import { DayOfWeek, Priority } from '../types';
import { DAYS_OF_WEEK } from '../constants';
import { Edit, Trash2, Clock, MapPin, User, Info, Plus, BarChart, UserCheck, UserX, Filter, X, CalendarPlus, Bell } from 'lucide-react';

interface TimetableViewProps {
  classes: Class[];
  extraClasses: ExtraClass[];
  onEdit: (classId: string) => void;
  onDelete: (classId: string) => void;
  onSlotClick: (day: DayOfWeek, time: string) => void;
  onClassClick: (classId: string) => void;
  onUpdateAttendance: (classId: string, status: 'present' | 'absent', date: string) => void;
  onOpenExtraClassModal: (date: string) => void;
  onEditExtraClass: (id: string) => void;
  onDeleteExtraClass: (id: string) => void;
  onUpdateExtraClassAttendance: (extraClassId: string, status: 'present' | 'absent') => void;
}

const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const ClassCard: React.FC<{ 
    classItem: Class | ExtraClass; 
    isExtra?: boolean;
    onEdit: () => void; 
    onDelete: () => void; 
    onUpdateAttendance: (classId: string, status: 'present' | 'absent', date: string) => void; 
    onUpdateExtraClassAttendance: (extraClassId: string, status: 'present' | 'absent') => void;
    isAttendanceMarkable: boolean; 
    displayDate: string;
}> = ({ classItem, isExtra = false, onEdit, onDelete, onUpdateAttendance, onUpdateExtraClassAttendance, isAttendanceMarkable, displayDate }) => {
    const priorityStyles: Record<Priority, string> = {
        [Priority.High]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        [Priority.Medium]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
        [Priority.Low]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    };

    const isRegularClass = (item: Class | ExtraClass): item is Class => 'attendance' in item;
    const isExtraClass = (item: Class | ExtraClass): item is ExtraClass => 'isAttendanceRequired' in item;

    const attendance = isRegularClass(classItem) ? classItem.attendance : undefined;
    const dayAttendanceRecord = attendance?.find(a => a.date === displayDate);
    const presentCount = attendance?.filter(a => a.status === 'present').length || 0;
    const totalTracked = attendance?.length || 0;
    const attendancePercentage = totalTracked > 0 ? Math.round((presentCount / totalTracked) * 100) : 100;

    return (
    <div className={`p-4 rounded-lg shadow-md border-l-4 ${classItem.color} bg-white dark:bg-gray-800 mb-4`}>
      <div className="flex justify-between items-start">
        <div className="flex-grow">
          <h3 className="font-bold text-lg">{classItem.subjectName}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center"><User size={14} className="mr-2" />{classItem.facultyName}</p>
        </div>
        <div className="flex items-center space-x-2 flex-shrink-0">
          {isExtra && <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Extra</span>}
          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${priorityStyles[classItem.priority || Priority.Medium]}`}>{classItem.priority || Priority.Medium}</span>
          <button onClick={onEdit} className="text-blue-500 hover:text-blue-700 dark:hover:text-blue-300"><Edit size={18} /></button>
          <button onClick={onDelete} className="text-red-500 hover:text-red-700 dark:hover:text-red-300"><Trash2 size={18} /></button>
        </div>
      </div>
      <div className="mt-2 space-y-1 text-sm text-gray-700 dark:text-gray-300">
          <p className="flex items-center"><Clock size={14} className="mr-2" />{classItem.startTime} - {classItem.endTime}</p>
          <p className="flex items-center"><MapPin size={14} className="mr-2" />Room: {classItem.roomNumber}</p>
          {classItem.remarks && <p className="flex items-center"><Info size={14} className="mr-2" />{classItem.remarks}</p>}
          {classItem.reminderEnabled && classItem.reminderValue && classItem.reminderUnit && (
            <p className="flex items-center text-blue-600 dark:text-blue-400 font-medium pt-1">
                <Bell size={14} className="mr-2" />
                Reminder: {classItem.reminderValue} {classItem.reminderUnit} before
            </p>
          )}
      </div>
      {isAttendanceMarkable && isRegularClass(classItem) && (
        <div className="mt-4 border-t pt-3 dark:border-gray-700">
          <h4 className="text-sm font-semibold mb-2 flex items-center"><BarChart size={16} className="mr-2" />Attendance</h4>
          <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <div>
                   <p className="font-medium">Status for {new Date(displayDate).toLocaleDateString()}:</p>
                   {dayAttendanceRecord ? (
                      <div className="flex items-center space-x-2">
                        <span className={`capitalize font-semibold ${dayAttendanceRecord.status === 'present' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{dayAttendanceRecord.status}</span>
                        <button onClick={() => onUpdateAttendance(classItem.id, dayAttendanceRecord.status === 'present' ? 'absent' : 'present', displayDate)} className="text-xs text-blue-500 hover:underline">(Change)</button>
                      </div>
                  ) : (
                      <div className="flex space-x-2 mt-1">
                          <button onClick={() => onUpdateAttendance(classItem.id, 'present', displayDate)} className="flex items-center text-xs px-2 py-1 rounded-md bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"><UserCheck size={14} className="mr-1"/>Present</button>
                          <button onClick={() => onUpdateAttendance(classItem.id, 'absent', displayDate)} className="flex items-center text-xs px-2 py-1 rounded-md bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800"><UserX size={14} className="mr-1"/>Absent</button>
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
      )}
       {isAttendanceMarkable && isExtraClass(classItem) && classItem.isAttendanceRequired && (
        <div className="mt-4 border-t pt-3 dark:border-gray-700">
          <h4 className="text-sm font-semibold mb-2 flex items-center"><BarChart size={16} className="mr-2" />Attendance</h4>
          <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="font-medium">Status for {new Date(displayDate).toLocaleDateString()}:</p>
              {classItem.attendanceStatus ? (
                  <div className="flex items-center space-x-2">
                    <span className={`capitalize font-semibold ${classItem.attendanceStatus === 'present' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{classItem.attendanceStatus}</span>
                    <button onClick={() => onUpdateExtraClassAttendance(classItem.id, classItem.attendanceStatus === 'present' ? 'absent' : 'present')} className="text-xs text-blue-500 hover:underline">(Change)</button>
                  </div>
              ) : (
                  <div className="flex space-x-2 mt-1">
                      <button onClick={() => onUpdateExtraClassAttendance(classItem.id, 'present')} className="flex items-center text-xs px-2 py-1 rounded-md bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"><UserCheck size={14} className="mr-1"/>Present</button>
                      <button onClick={() => onUpdateExtraClassAttendance(classItem.id, 'absent')} className="flex items-center text-xs px-2 py-1 rounded-md bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800"><UserX size={14} className="mr-1"/>Absent</button>
                  </div>
              )}
          </div>
        </div>
      )}
    </div>
    );
};

const FilterTag: React.FC<{ label: string, onRemove: () => void }> = ({ label, onRemove }) => (
    <span className="flex items-center bg-gray-200 dark:bg-gray-600 text-xs font-medium pl-2.5 pr-1.5 py-1 rounded-full">
        {label}
        <button 
            onClick={(e) => {
                e.stopPropagation(); 
                onRemove();
            }} 
            className="ml-1.5 text-gray-500 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white rounded-full hover:bg-gray-300 dark:hover:bg-gray-500 p-0.5"
            aria-label={`Remove filter: ${label}`}
        >
            <X size={12} />
        </button>
    </span>
);

const TimetableView: React.FC<TimetableViewProps> = ({ classes, extraClasses, onEdit, onDelete, onSlotClick, onClassClick, onUpdateAttendance, onOpenExtraClassModal, onEditExtraClass, onDeleteExtraClass, onUpdateExtraClassAttendance }) => {
  const [view, setView] = useState<'weekly' | 'daily'>('weekly');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const todayDayOfWeek = useMemo(() => new Date().toLocaleString('en-US', { weekday: 'long' }) as DayOfWeek, []);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(todayDayOfWeek);

  // Filter states
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedFaculties, setSelectedFaculties] = useState<string[]>([]);
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filterOptions = useMemo(() => {
    const combinedClasses = [...classes, ...extraClasses];
    const subjects = [...new Set(combinedClasses.map(c => c.subjectName))].sort();
    const faculties = [...new Set(combinedClasses.map(c => c.facultyName).filter(Boolean))].sort();
    return { subjects, faculties, days: DAYS_OF_WEEK };
  }, [classes, extraClasses]);

  const filteredClasses = useMemo(() => {
    return classes.filter(c => {
      const subjectMatch = selectedSubjects.length === 0 || selectedSubjects.includes(c.subjectName);
      const facultyMatch = selectedFaculties.length === 0 || selectedFaculties.includes(c.facultyName);
      const dayMatch = selectedDays.length === 0 || selectedDays.includes(c.day);
      return subjectMatch && facultyMatch && dayMatch;
    });
  }, [classes, selectedSubjects, selectedFaculties, selectedDays]);
  
  const filteredExtraClasses = useMemo(() => {
    return extraClasses.filter(c => {
      const subjectMatch = selectedSubjects.length === 0 || selectedSubjects.includes(c.subjectName);
      const facultyMatch = selectedFaculties.length === 0 || selectedFaculties.includes(c.facultyName);
      // Day filter is handled in daily view logic
      return subjectMatch && facultyMatch;
    });
  }, [extraClasses, selectedSubjects, selectedFaculties]);

  const activeFilterCount = selectedSubjects.length + selectedFaculties.length + selectedDays.length;

  const handleFilterChange = (value: string, filterType: 'subject' | 'faculty' | 'day') => {
    const updater = (prev: string[]) => prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value];
    if (filterType === 'subject') setSelectedSubjects(updater);
    if (filterType === 'faculty') setSelectedFaculties(updater);
    if (filterType === 'day') setSelectedDays(updater as any);
  };

  const clearFilters = () => {
    setSelectedSubjects([]);
    setSelectedFaculties([]);
    setSelectedDays([]);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => {
      clearInterval(timer);
    };
  }, []);

  const renderFilterControls = () => (
    <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border dark:border-gray-700">
        <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsFilterOpen(!isFilterOpen)}>
            <div className="flex items-center">
                <Filter size={18} className="mr-2" />
                <h3 className="text-lg font-semibold">Filters</h3>
                {activeFilterCount > 0 && !isFilterOpen &&
                    <span className="ml-2 px-2 py-0.5 bg-primary-200 text-primary-800 dark:bg-primary-800 dark:text-primary-100 text-xs font-bold rounded-full">{activeFilterCount}</span>
                }
            </div>
            {activeFilterCount > 0 && 
                <button className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400" onClick={(e) => { e.stopPropagation(); clearFilters(); }}>Clear All</button>
            }
        </div>

        {!isFilterOpen && activeFilterCount > 0 && (
            <div className="mt-3 pt-3 border-t dark:border-gray-600 flex flex-wrap gap-2 items-center">
                {selectedSubjects.map(s => <FilterTag key={s} label={s} onRemove={() => handleFilterChange(s, 'subject')} />)}
                {selectedFaculties.map(f => <FilterTag key={f} label={f} onRemove={() => handleFilterChange(f, 'faculty')} />)}
                {selectedDays.map(d => <FilterTag key={d} label={d} onRemove={() => handleFilterChange(d, 'day')} />)}
            </div>
        )}

        {isFilterOpen && (
            <div className="mt-4 pt-4 border-t dark:border-gray-600 grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Subjects Filter */}
                <div>
                    <h4 className="font-semibold mb-2">Subjects</h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-2">
                        {filterOptions.subjects.map(subject => (
                            <label key={subject} className="flex items-center text-sm">
                                <input type="checkbox" checked={selectedSubjects.includes(subject)} onChange={() => handleFilterChange(subject, 'subject')} className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">{subject}</span>
                            </label>
                        ))}
                    </div>
                </div>
                {/* Faculties Filter */}
                <div>
                    <h4 className="font-semibold mb-2">Faculties</h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-2">
                        {filterOptions.faculties.map(faculty => (
                            <label key={faculty} className="flex items-center text-sm">
                                <input type="checkbox" checked={selectedFaculties.includes(faculty)} onChange={() => handleFilterChange(faculty, 'faculty')} className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">{faculty}</span>
                            </label>
                        ))}
                    </div>
                </div>
                {/* Days Filter */}
                <div>
                    <h4 className="font-semibold mb-2">Days</h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-2">
                        {filterOptions.days.map(day => (
                            <label key={day} className="flex items-center text-sm">
                                <input type="checkbox" checked={selectedDays.includes(day)} onChange={() => handleFilterChange(day, 'day')} className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">{day}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>
        )}
    </div>
  );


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
            <div key={day} className={`font-bold text-center py-2 border-b-2 border-gray-200 dark:border-gray-700 ${day === todayDayOfWeek ? 'text-primary-600 dark:text-primary-400' : ''}`}>{day.substring(0,3)}</div>
          ))}

          {/* Timetable grid */}
          {timeSlots.map(time => (
            <React.Fragment key={time}>
              <div className="text-xs text-center text-gray-500 dark:text-gray-400 pr-2 pt-2">{time}</div>
              {DAYS_OF_WEEK.map(day => {
                const dayClasses = filteredClasses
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
    // Note: The logic for calculating the selectedDate based on selectedDay assumes the current week.
    // A full calendar implementation would be needed for navigating to other weeks.
    const todayDate = new Date();
    const todayDayIndex = todayDate.getDay() === 0 ? 6 : todayDate.getDay() - 1; // Mon=0, Sun=6
    const selectedDayIndex = DAYS_OF_WEEK.indexOf(selectedDay);
    const dayDifference = selectedDayIndex - todayDayIndex;
    const selectedDate = new Date(todayDate);
    selectedDate.setDate(todayDate.getDate() + dayDifference);
    const selectedDateString = selectedDate.toISOString().split('T')[0];
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const dayClasses = filteredClasses.filter(c => c.day === selectedDay);
    const dayExtraClasses = filteredExtraClasses.filter(ec => ec.date === selectedDateString && (selectedDays.length === 0 || selectedDays.includes(selectedDay)));

    const combinedEvents = [
        ...dayClasses.map(item => ({ type: 'regular' as const, data: item })),
        ...dayExtraClasses.map(item => ({ type: 'extra' as const, data: item }))
    ];
    combinedEvents.sort((a, b) => timeToMinutes(a.data.startTime) - timeToMinutes(b.data.startTime));

    return (
      <div>
        <div className="flex items-center space-x-2 mb-4 overflow-x-auto pb-2">
            {DAYS_OF_WEEK.map(day => (
                <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${selectedDay === day ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}
                >
                    {day}
                </button>
            ))}
            <button 
                onClick={() => onOpenExtraClassModal(selectedDateString)}
                className="flex-shrink-0 ml-auto flex items-center px-3 py-2 rounded-md bg-green-500 text-white hover:bg-green-600 text-sm font-semibold"
            >
                <CalendarPlus size={16} className="mr-2"/>
                Schedule Extra Class
            </button>
        </div>
        {combinedEvents.length > 0 ? (
            combinedEvents.map(event => {
              const displayDate = event.type === 'regular' ? selectedDateString : event.data.date;
              
              return (
                <ClassCard 
                  key={event.data.id} 
                  classItem={event.data}
                  isExtra={event.type === 'extra'}
                  onEdit={() => event.type === 'regular' ? onEdit(event.data.id) : onEditExtraClass(event.data.id)}
                  onDelete={() => event.type === 'regular' ? onDelete(event.data.id) : onDeleteExtraClass(event.data.id)}
                  onUpdateAttendance={onUpdateAttendance} 
                  onUpdateExtraClassAttendance={onUpdateExtraClassAttendance}
                  isAttendanceMarkable={false}
                  displayDate={displayDate}
                />
              )
            })
        ) : (
            <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <p className="text-gray-500 dark:text-gray-400">
                  {activeFilterCount > 0 ? 'No classes match your current filters for ' : 'No classes scheduled for '}
                  {selectedDay}.
                </p>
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
      {renderFilterControls()}
      {view === 'weekly' ? renderWeeklyView() : renderDailyView()}
    </div>
  );
};

export default TimetableView;
