
import React, { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';

import type { Class, Note, Settings, View, User } from './types';
import { DayOfWeek, Priority } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import Header from './components/Header';
import TimetableView from './components/TimetableView';
import NotesView from './components/NotesView';
import SettingsView from './components/SettingsView';
import ClassModal from './components/ClassModal';
import AiSuggestion from './components/AiSuggestion';
import AttendanceView from './components/AttendanceView';
import { initTokenClient, uploadFileToDrive, deleteFileFromDrive } from './services/googleService';


const App: React.FC = () => {
  const [user, setUser] = useLocalStorage<User | null>('timemate_user', null);

  const [classes, setClasses] = useLocalStorage<Class[]>(user ? `timemate_classes_${user.id}` : 'timemate_classes_guest', []);
  const [notes, setNotes] = useLocalStorage<Note[]>(user ? `timemate_notes_${user.id}` : 'timemate_notes_guest', []);
  const [settings, setSettings] = useLocalStorage<Settings>('timemate_settings', {
    reminderTime: 10,
    notificationType: 'vibrate-ringtone',
    theme: 'light',
  });

  const [currentView, setCurrentView] = useState<View>('timetable');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [prefillData, setPrefillData] = useState<{ day: DayOfWeek; startTime: string } | null>(null);
  const [isGapiInitialized, setIsGapiInitialized] = useState(false);
  const [tokenClient, setTokenClient] = useState<any>(null);

  useEffect(() => {
    const initializeGapi = async () => {
      await new Promise((resolve) => {
        const checkGapi = () => {
          if (window.gapi) {
            window.gapi.load('client', resolve);
          } else {
            setTimeout(checkGapi, 100);
          }
        };
        checkGapi();
      });
      setIsGapiInitialized(true);
    };
    initializeGapi();
  }, []);
  
  useEffect(() => {
    if(isGapiInitialized && !tokenClient){
      const client = initTokenClient( (tokenResponse) => {
         window.gapi.client.setToken(tokenResponse);
      });
      setTokenClient(client);
    }
  }, [isGapiInitialized, tokenClient]);


  const handleLoginSuccess = useCallback((credentialResponse: any) => {
    const decoded: { sub: string; name: string; email: string; picture: string; } = jwtDecode(credentialResponse.credential);
    const newUser: User = {
      id: decoded.sub,
      name: decoded.name,
      email: decoded.email,
      imageUrl: decoded.picture,
    };
    setUser(newUser);
  }, [setUser]);

  const handleLogout = useCallback(() => {
    setUser(null);
    setClasses([]);
    setNotes([]);
    if (window.google) {
      window.google.accounts.id.disableAutoSelect();
    }
  }, [setUser, setClasses, setNotes]);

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
    setIsModalOpen(false);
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
      setIsModalOpen(true);
    }
  };

  const handleOpenNewClassModal = (day?: DayOfWeek, startTime?: string) => {
    setEditingClass(null);
    setPrefillData(day && startTime ? { day, startTime } : null);
    setIsModalOpen(true);
  };

  const handleDeleteClass = (classId: string) => {
    if(window.confirm('Are you sure you want to delete this class?')) {
      setClasses(classes.filter(c => c.id !== classId));
    }
  };
  
  const handleUpdateAttendance = (classId: string, status: 'present' | 'absent') => {
      const today = new Date().toISOString().split('T')[0];

      setClasses(classes.map(c => {
        if (c.id === classId) {
          const newAttendance = c.attendance ? [...c.attendance] : [];
          const todayIndex = newAttendance.findIndex(att => att.date === today);

          if (todayIndex > -1) {
            newAttendance[todayIndex].status = status;
          } else {
            newAttendance.push({ date: today, status });
          }
          return { ...c, attendance: newAttendance };
        }
        return c;
      }));
    };

  const handleAddNote = async (noteDetails: { subjectName: string; title: string }, file: File) => {
    if (!user) {
        alert("Please log in to add notes to Google Drive.");
        return;
    }
    try {
        // Fix: Use a type assertion to explicitly type `driveFile` as the return type from `uploadFileToDrive` is not inferred correctly.
        const driveFile = await uploadFileToDrive(file, noteDetails.title, tokenClient) as { id: string; webViewLink: string; };
        const newNote: Note = {
            id: new Date().toISOString(),
            subjectName: noteDetails.subjectName,
            title: noteDetails.title,
            driveFileId: driveFile.id,
            webViewLink: driveFile.webViewLink,
            fileName: file.name,
            fileType: file.type,
            uploadDate: new Date().toISOString(),
        };
        setNotes([...notes, newNote]);
    } catch (error) {
        console.error("Error uploading to Google Drive:", error);
        alert("Failed to upload note. Please make sure you've granted Google Drive permissions.");
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if(window.confirm('Are you sure you want to delete this note from your Google Drive?')) {
        const noteToDelete = notes.find(n => n.id === noteId);
        if (noteToDelete) {
             try {
                await deleteFileFromDrive(noteToDelete.driveFileId, tokenClient);
                setNotes(notes.filter(n => n.id !== noteId));
            } catch (error) {
                console.error("Error deleting file from Google Drive:", error);
                alert("Failed to delete note. Please try again.");
            }
        }
    }
  };

  const toggleTheme = () => {
    setSettings(prev => ({...prev, theme: prev.theme === 'light' ? 'dark' : 'light'}));
  };
  
  const renderView = () => {
    const timetableProps = {
        classes: classes,
        onEdit: handleEditClass,
        onDelete: handleDeleteClass,
        onSlotClick: handleOpenNewClassModal,
        onClassClick: handleEditClass,
        onUpdateAttendance: handleUpdateAttendance,
    };
    switch (currentView) {
      case 'timetable':
        return <TimetableView {...timetableProps} />;
      case 'notes':
        return <NotesView notes={notes} subjects={classes.map(c => c.subjectName)} onAddNote={handleAddNote} onDeleteNote={handleDeleteNote} isLoggedIn={!!user} />;
      case 'settings':
        return <SettingsView settings={settings} setSettings={setSettings} />;
      case 'attendance':
        return <AttendanceView classes={classes} />;
      default:
        return <TimetableView {...timetableProps} />;
    }
  };

  return (
    <div className="min-h-screen text-gray-800 dark:text-gray-200 transition-colors duration-300">
      <Header 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        toggleTheme={toggleTheme} 
        theme={settings.theme}
        user={user}
        onLogin={handleLoginSuccess}
        onLogout={handleLogout}
        isGapiReady={isGapiInitialized}
      />
      <main className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-primary-600 dark:text-primary-400 capitalize">{currentView}</h1>
          {currentView === 'timetable' && <AiSuggestion classes={classes} />}
        </div>
        {renderView()}
      </main>
      { (currentView === 'timetable') &&
        <button
          onClick={() => handleOpenNewClassModal()}
          className="fixed bottom-20 md:bottom-6 right-6 bg-primary-600 hover:bg-primary-700 text-white rounded-full p-4 shadow-lg transition transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
          aria-label="Add new class"
        >
          <Plus size={24} />
        </button>
      }
      {isModalOpen && (
        <ClassModal
          isOpen={isModalOpen}
          onClose={() => { setEditingClass(null); setPrefillData(null); setIsModalOpen(false); }}
          onSave={handleSaveClass}
          initialData={editingClass}
          prefillData={prefillData}
        />
      )}
    </div>
  );
};

export default App;