import React, { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';

import type { Class, Note, Settings, View, Folder, SubjectFolder, ExtraClass } from './types';
import { DayOfWeek, Priority } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import Header from './components/Header';
import TimetableView from './components/TimetableView';
import NotesView from './components/NotesView';
import SettingsView from './components/SettingsView';
import ClassModal from './components/ClassModal';
import ExtraClassModal from './components/ExtraClassModal';
import AiSuggestion from './components/AiSuggestion';
import AttendanceView from './components/AttendanceView';
import ConfirmationModal from './components/ConfirmationModal';
import FolderModal from './components/FolderModal';
import SubjectFolderModal from './components/SubjectFolderModal';

const App: React.FC = () => {
  const [classes, setClasses] = useLocalStorage<Class[]>('timemate_classes', []);
  const [extraClasses, setExtraClasses] = useLocalStorage<ExtraClass[]>('timemate_extra_classes', []);
  const [notes, setNotes] = useLocalStorage<Note[]>('timemate_notes', []);
  const [folders, setFolders] = useLocalStorage<Folder[]>('timemate_folders', []);
  const [subjectFolders, setSubjectFolders] = useLocalStorage<SubjectFolder[]>('timemate_subject_folders', []);

  const [settings, setSettings] = useLocalStorage<Settings>('timemate_settings', {
    reminderTime: 10,
    notificationType: 'vibrate-ringtone',
    theme: 'light',
  });

  const [currentView, setCurrentView] = useState<View>('timetable');
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [prefillData, setPrefillData] = useState<{ day: DayOfWeek; startTime: string } | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState<Class | null>(null);

  const [isExtraClassModalOpen, setIsExtraClassModalOpen] = useState(false);
  const [editingExtraClass, setEditingExtraClass] = useState<ExtraClass | null>(null);
  const [prefillExtraClassDate, setPrefillExtraClassDate] = useState<string | null>(null);
  const [isDeleteExtraConfirmOpen, setIsDeleteExtraConfirmOpen] = useState(false);
  const [extraClassToDelete, setExtraClassToDelete] = useState<ExtraClass | null>(null);

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [folderCreationSubject, setFolderCreationSubject] = useState<string | null>(null);
  const [isDeleteFolderConfirmOpen, setIsDeleteFolderConfirmOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);

  const [isSubjectFolderModalOpen, setIsSubjectFolderModalOpen] = useState(false);
  const [editingSubjectFolder, setEditingSubjectFolder] = useState<SubjectFolder | null>(null);
  const [isDeleteSubjectFolderConfirmOpen, setIsDeleteSubjectFolderConfirmOpen] = useState(false);
  const [subjectFolderToDelete, setSubjectFolderToDelete] = useState<SubjectFolder | null>(null);


  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  const handleNotificationPermission = useCallback(() => {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    handleNotificationPermission();

    const scheduledNotifications: number[] = [];
    
    classes.forEach(cls => {
        if (cls.startTime) {
            const now = new Date();
            const [hour, minute] = cls.startTime.split(':').map(Number);
            const classTime = new Date();
            
            const dayIndex = Object.values(DayOfWeek).indexOf(cls.day);
            const currentDayIndex = now.getDay();
            
            let dayDifference = dayIndex - currentDayIndex;
            if(dayDifference < 0) dayDifference += 7;

            classTime.setDate(now.getDate() + dayDifference);
            classTime.setHours(hour, minute, 0, 0);

            const reminderTime = new Date(classTime.getTime() - settings.reminderTime * 60000);

            if (reminderTime > now) {
                const timeoutId = window.setTimeout(() => {
                    if (Notification.permission === 'granted') {
                        new Notification(`Upcoming Class: ${cls.subjectName}`, {
                            body: `Room: ${cls.roomNumber} at ${cls.startTime}`,
                            vibrate: settings.notificationType === 'vibrate-ringtone' ? [200, 100, 200] : undefined,
                        } as any);
                    }
                }, reminderTime.getTime() - now.getTime());
                scheduledNotifications.push(timeoutId);
            }
        }
    });

    return () => {
        scheduledNotifications.forEach(timeoutId => clearTimeout(timeoutId));
    };
  }, [classes, settings, handleNotificationPermission]);

  const handleSaveClass = (classData: Class) => {
    if (editingClass) {
      setClasses(classes.map(c => c.id === classData.id ? classData : c));
    } else {
       const newClass = {
        ...classData,
        id: new Date().toISOString(),
        attendance: [],
      };
      setClasses([...classes, newClass]);
    }
    setEditingClass(null);
    setIsClassModalOpen(false);
  };
  
  const handleEditClass = (classId: string) => {
    let classToEdit = classes.find(c => c.id === classId);
    if (classToEdit) {
      classToEdit = {
        ...classToEdit,
        priority: classToEdit.priority || Priority.Medium,
        attendance: classToEdit.attendance || []
      };
      setEditingClass(classToEdit);
      setPrefillData(null);
      setIsClassModalOpen(true);
    }
  };

  const handleOpenNewClassModal = (day?: DayOfWeek, startTime?: string) => {
    setEditingClass(null);
    setPrefillData(day && startTime ? { day, startTime } : null);
    setIsClassModalOpen(true);
  };

  const handleDeleteClass = (classId: string) => {
    const classToRemove = classes.find(c => c.id === classId);
    if (classToRemove) {
      setClassToDelete(classToRemove);
      setIsDeleteConfirmOpen(true);
    }
  };

  const confirmDeleteClass = () => {
    if (classToDelete) {
      setClasses(classes.filter(c => c.id !== classToDelete.id));
      setIsDeleteConfirmOpen(false);
      setClassToDelete(null);
    }
  };

  const handleOpenNewExtraClassModal = (date: string) => {
    setEditingExtraClass(null);
    setPrefillExtraClassDate(date);
    setIsExtraClassModalOpen(true);
  };
  
  const handleSaveExtraClass = (extraClassData: Omit<ExtraClass, 'id'>) => {
    if (editingExtraClass) {
      setExtraClasses(extraClasses.map(ec => ec.id === editingExtraClass.id ? { ...ec, ...extraClassData } : ec));
    } else {
      const newExtraClass = { ...extraClassData, id: new Date().toISOString() };
      setExtraClasses([...extraClasses, newExtraClass]);
    }
    setEditingExtraClass(null);
    setIsExtraClassModalOpen(false);
  };

  const handleEditExtraClass = (extraClassId: string) => {
    const extraClassToEdit = extraClasses.find(ec => ec.id === extraClassId);
    if (extraClassToEdit) {
      setEditingExtraClass(extraClassToEdit);
      setPrefillExtraClassDate(null);
      setIsExtraClassModalOpen(true);
    }
  };

  const handleDeleteExtraClass = (extraClassId: string) => {
    const extraClassToRemove = extraClasses.find(ec => ec.id === extraClassId);
    if (extraClassToRemove) {
      setExtraClassToDelete(extraClassToRemove);
      setIsDeleteExtraConfirmOpen(true);
    }
  };

  const confirmDeleteExtraClass = () => {
    if (extraClassToDelete) {
      setExtraClasses(extraClasses.filter(ec => ec.id !== extraClassToDelete.id));
      setIsDeleteExtraConfirmOpen(false);
      setExtraClassToDelete(null);
    }
  };
  
  const handleUpdateAttendance = (classId: string, status: 'present' | 'absent', date: string) => {
      setClasses(classes.map(c => {
        if (c.id === classId) {
          const newAttendance = c.attendance ? [...c.attendance] : [];
          const recordIndex = newAttendance.findIndex(att => att.date === date);

          if (recordIndex > -1) {
            newAttendance[recordIndex].status = status;
          } else {
            newAttendance.push({ date: date, status });
          }
          return { ...c, attendance: newAttendance };
        }
        return c;
      }));
    };
  
  const handleUpdateExtraClassAttendance = (extraClassId: string, status: 'present' | 'absent') => {
    setExtraClasses(extraClasses.map(ec => 
      ec.id === extraClassId ? { ...ec, attendanceStatus: status } : ec
    ));
  };

  const handleMarkAllForDay = (date: string, status: 'present' | 'absent') => {
    const targetDate = new Date(date);
    // Adjust for timezone offset which can be problematic when creating a date from a YYYY-MM-DD string
    targetDate.setMinutes(targetDate.getMinutes() + targetDate.getTimezoneOffset());
    const dayOfWeek = Object.values(DayOfWeek)[targetDate.getDay() === 0 ? 6 : targetDate.getDay() - 1];

    // Update regular classes
    const updatedClasses = classes.map(c => {
        if (c.day === dayOfWeek) {
            const newAttendance = c.attendance ? [...c.attendance] : [];
            const recordIndex = newAttendance.findIndex(att => att.date === date);

            if (recordIndex > -1) {
                newAttendance[recordIndex].status = status;
            } else {
                newAttendance.push({ date: date, status });
            }
            return { ...c, attendance: newAttendance };
        }
        return c;
    });
    setClasses(updatedClasses);

    // Update extra classes
    const updatedExtraClasses = extraClasses.map(ec => {
        if (ec.date === date && ec.isAttendanceRequired) {
            return { ...ec, attendanceStatus: status };
        }
        return ec;
    });
    setExtraClasses(updatedExtraClasses);
  };

  const handleAddNote = (noteDetails: { subjectName: string; title: string; folderId?: string }, file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) {
                const newNote: Note = {
                    id: new Date().toISOString(),
                    subjectName: noteDetails.subjectName,
                    title: noteDetails.title,
                    folderId: noteDetails.folderId,
                    fileContent: event.target.result as string,
                    fileName: file.name,
                    fileType: file.type,
                    uploadDate: new Date().toISOString(),
                };
                setNotes(prevNotes => [...prevNotes, newNote]);
                resolve();
            } else {
                reject(new Error("Failed to read file content."));
            }
        };
        reader.onerror = (error) => {
            console.error("Error reading file:", error);
            alert("Failed to read file.");
            reject(error);
        };
        reader.readAsDataURL(file);
    });
  };

  const handleDeleteNote = (noteId: string) => {
    if(window.confirm('Are you sure you want to delete this note?')) {
        setNotes(notes.filter(n => n.id !== noteId));
    }
  };
  
  const handleReorderNotes = (draggedId: string, targetId: string) => {
    setNotes(prevNotes => {
        const newNotes = [...prevNotes];
        const draggedItemIndex = newNotes.findIndex(n => n.id === draggedId);
        const targetItemIndex = newNotes.findIndex(n => n.id === targetId);

        if (draggedItemIndex === -1 || targetItemIndex === -1) {
            return prevNotes; 
        }

        const [draggedItem] = newNotes.splice(draggedItemIndex, 1);
        const newTargetIndex = newNotes.findIndex(n => n.id === targetId);
        newNotes.splice(newTargetIndex, 0, draggedItem);
        
        return newNotes;
    });
  };

  const handleOpenFolderModal = (folder: Folder | null, subjectName?: string) => {
    setEditingFolder(folder);
    setFolderCreationSubject(subjectName || null);
    setIsFolderModalOpen(true);
  };
  
  const handleSavefolder = (folderData: {id?: string, name: string}) => {
    if (folderData.id) { // Editing
      setFolders(folders.map(f => f.id === folderData.id ? { ...f, name: folderData.name } : f));
    } else { // Creating
      if (!folderCreationSubject) {
        alert("Cannot create a folder without a subject.");
        return;
      }
      const newFolder: Folder = {
        id: new Date().toISOString(),
        name: folderData.name,
        subjectName: folderCreationSubject
      };
      setFolders([...folders, newFolder]);
    }
    setIsFolderModalOpen(false);
    setEditingFolder(null);
    setFolderCreationSubject(null);
  };

  const handleDeleteFolder = (folderId: string) => {
    const folder = folders.find(f => f.id === folderId);
    if(folder) {
        setFolderToDelete(folder);
        setIsDeleteFolderConfirmOpen(true);
    }
  };

  const confirmDeleteFolder = () => {
    if (folderToDelete) {
      // Move notes from deleted folder to uncategorized
      setNotes(prevNotes => prevNotes.map(note => 
        note.folderId === folderToDelete.id ? { ...note, folderId: undefined } : note
      ));
      // Delete the folder
      setFolders(prevFolders => prevFolders.filter(f => f.id !== folderToDelete.id));

      setIsDeleteFolderConfirmOpen(false);
      setFolderToDelete(null);
    }
  };

  const handleOpenSubjectFolderModal = (folder: SubjectFolder | null) => {
    setEditingSubjectFolder(folder);
    setIsSubjectFolderModalOpen(true);
  };

  const handleSaveSubjectFolder = (folderData: {id?: string, name: string}) => {
    if (folderData.id) { // Editing
      setSubjectFolders(subjectFolders.map(f => f.id === folderData.id ? { ...f, name: folderData.name } : f));
    } else { // Creating
      const newFolder: SubjectFolder = {
        id: new Date().toISOString(),
        name: folderData.name,
      };
      setSubjectFolders([...subjectFolders, newFolder]);
    }
    setIsSubjectFolderModalOpen(false);
    setEditingSubjectFolder(null);
  };

  const handleDeleteSubjectFolder = (folderId: string) => {
    const folder = subjectFolders.find(f => f.id === folderId);
    if(folder) {
        setSubjectFolderToDelete(folder);
        setIsDeleteSubjectFolderConfirmOpen(true);
    }
  };

  const confirmDeleteSubjectFolder = () => {
    if (subjectFolderToDelete) {
      // Make classes in this folder uncategorized
      setClasses(prevClasses => prevClasses.map(c => 
        c.subjectFolderId === subjectFolderToDelete.id ? { ...c, subjectFolderId: undefined } : c
      ));
      // Delete the subject folder
      setSubjectFolders(prevFolders => prevFolders.filter(f => f.id !== subjectFolderToDelete.id));

      setIsDeleteSubjectFolderConfirmOpen(false);
      setSubjectFolderToDelete(null);
    }
  };

  const toggleTheme = () => {
    setSettings(prev => ({...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        currentView={currentView}
        setCurrentView={setCurrentView}
        toggleTheme={toggleTheme}
        theme={settings.theme}
      />
      
      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 mb-16 md:mb-0 w-full flex-grow">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold capitalize">{currentView}</h2>
            <div className="flex items-center space-x-4">
              {currentView === 'timetable' && (
                <>
                  <AiSuggestion classes={classes} />
                  <button onClick={() => handleOpenNewClassModal()} className="hidden md:flex items-center space-x-2 px-4 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition">
                    <Plus size={18} />
                    <span>Add Class</span>
                  </button>
                </>
              )}
            </div>
        </div>

        {currentView === 'timetable' && (
          <TimetableView 
            classes={classes}
            extraClasses={extraClasses}
            onEdit={handleEditClass} 
            onDelete={handleDeleteClass} 
            onSlotClick={(day, time) => handleOpenNewClassModal(day, time)} 
            onClassClick={handleEditClass}
            onUpdateAttendance={handleUpdateAttendance}
            onOpenExtraClassModal={handleOpenNewExtraClassModal}
            onEditExtraClass={handleEditExtraClass}
            onDeleteExtraClass={handleDeleteExtraClass}
            onUpdateExtraClassAttendance={handleUpdateExtraClassAttendance}
          />
        )}
        {currentView === 'notes' && (
          <NotesView
            notes={notes}
            classes={classes}
            folders={folders}
            subjectFolders={subjectFolders}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onReorderNotes={handleReorderNotes}
            onDeleteFolder={handleDeleteFolder}
            openFolderModal={handleOpenFolderModal}
            onDeleteSubjectFolder={handleDeleteSubjectFolder}
            openSubjectFolderModal={handleOpenSubjectFolderModal}
          />
        )}
        {currentView === 'settings' && <SettingsView settings={settings} setSettings={setSettings} />}
        {currentView === 'attendance' && (
          <AttendanceView
            classes={classes}
            extraClasses={extraClasses}
            onUpdateAttendance={handleUpdateAttendance}
            onUpdateExtraClassAttendance={handleUpdateExtraClassAttendance}
            onMarkAllForDay={handleMarkAllForDay}
          />
        )}
      </main>
      
      {/* Modals */}
      <ClassModal 
        isOpen={isClassModalOpen} 
        onClose={() => setIsClassModalOpen(false)} 
        onSave={handleSaveClass}
        initialData={editingClass}
        prefillData={prefillData}
        subjectFolders={subjectFolders}
      />
      <ExtraClassModal
        isOpen={isExtraClassModalOpen}
        onClose={() => setIsExtraClassModalOpen(false)}
        onSave={handleSaveExtraClass}
        initialData={editingExtraClass}
        prefillDate={prefillExtraClassDate}
      />
       <ConfirmationModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={confirmDeleteClass}
        title="Delete Class"
        message={`Are you sure you want to delete the class "${classToDelete?.subjectName}"? This action cannot be undone.`}
      />
      <ConfirmationModal
        isOpen={isDeleteExtraConfirmOpen}
        onClose={() => setIsDeleteExtraConfirmOpen(false)}
        onConfirm={confirmDeleteExtraClass}
        title="Delete Extra Class"
        message={`Are you sure you want to delete the extra class "${extraClassToDelete?.subjectName}"? This action cannot be undone.`}
      />
      <FolderModal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        onSave={handleSavefolder}
        initialData={editingFolder}
      />
      <ConfirmationModal
        isOpen={isDeleteFolderConfirmOpen}
        onClose={() => setIsDeleteFolderConfirmOpen(false)}
        onConfirm={confirmDeleteFolder}
        title="Delete Folder"
        message={`Are you sure you want to delete the folder "${folderToDelete?.name}"? Notes in this folder will become uncategorized.`}
      />
       <SubjectFolderModal
        isOpen={isSubjectFolderModalOpen}
        onClose={() => setIsSubjectFolderModalOpen(false)}
        onSave={handleSaveSubjectFolder}
        initialData={editingSubjectFolder}
      />
       <ConfirmationModal
        isOpen={isDeleteSubjectFolderConfirmOpen}
        onClose={() => setIsDeleteSubjectFolderConfirmOpen(false)}
        onConfirm={confirmDeleteSubjectFolder}
        title="Delete Subject Folder"
        message={`Are you sure you want to delete the folder "${subjectFolderToDelete?.name}"? Subjects in this folder will become uncategorized.`}
      />

       {/* Floating Action Button for mobile */}
       {currentView === 'timetable' && (
         <button onClick={() => handleOpenNewClassModal()} className="md:hidden fixed bottom-20 right-4 z-10 p-4 rounded-full bg-primary-600 text-white shadow-lg hover:bg-primary-700">
           <Plus size={24} />
         </button>
       )}
    </div>
  );
};

export default App;