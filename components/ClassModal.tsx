import React, { useState, useEffect } from 'react';
import type { Class, SubjectFolder } from '../types';
import { DayOfWeek, Priority } from '../types';
import { DAYS_OF_WEEK, CLASS_COLORS } from '../constants';

interface ClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (classData: Class) => void;
  initialData?: Class | null;
  prefillData?: { day: DayOfWeek; startTime: string } | null;
  subjectFolders: SubjectFolder[];
}

const ClassModal: React.FC<ClassModalProps> = ({ isOpen, onClose, onSave, initialData, prefillData, subjectFolders }) => {
  const [formData, setFormData] = useState<Omit<Class, 'id' | 'attendance'>>({
    subjectName: '',
    facultyName: '',
    startTime: '',
    endTime: '',
    roomNumber: '',
    remarks: '',
    day: DayOfWeek.Monday,
    color: CLASS_COLORS[0],
    priority: Priority.Medium,
    subjectFolderId: '',
    reminderEnabled: false,
    reminderValue: 10,
    reminderUnit: 'minutes',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
          ...initialData,
          priority: initialData.priority || Priority.Medium,
          subjectFolderId: initialData.subjectFolderId || '',
          reminderEnabled: initialData.reminderEnabled || false,
          reminderValue: initialData.reminderValue || 10,
          reminderUnit: initialData.reminderUnit || 'minutes',
      });
    } else {
      setFormData({
        subjectName: '',
        facultyName: '',
        startTime: prefillData?.startTime || '',
        endTime: '',
        roomNumber: '',
        remarks: '',
        day: prefillData?.day || DayOfWeek.Monday,
        color: CLASS_COLORS[Math.floor(Math.random() * CLASS_COLORS.length)],
        priority: Priority.Medium,
        subjectFolderId: '',
        reminderEnabled: false,
        reminderValue: 10,
        reminderUnit: 'minutes',
      });
    }
  }, [initialData, prefillData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
        setFormData(prev => ({ ...prev, [name]: name === 'reminderValue' ? parseInt(value) || 1 : value }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.subjectName && formData.startTime && formData.endTime) {
      onSave({
        ...(initialData || {}),
        ...formData,
        subjectFolderId: formData.subjectFolderId || undefined,
        id: initialData?.id || '', // id is set in App.tsx for new classes
      });
    } else {
        alert("Please fill in Subject Name, Start Time, and End Time.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 w-full max-w-md m-4">
        <h2 className="text-2xl font-bold mb-6">{initialData ? 'Edit Class' : 'Add New Class'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" name="subjectName" value={formData.subjectName} onChange={handleChange} placeholder="Subject Name" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" required />
          <input type="text" name="facultyName" value={formData.facultyName} onChange={handleChange} placeholder="Faculty Name" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Start Time</label>
              <input type="time" name="startTime" value={formData.startTime} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">End Time</label>
              <input type="time" name="endTime" value={formData.endTime} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" required />
            </div>
          </div>
          <input type="text" name="roomNumber" value={formData.roomNumber} onChange={handleChange} placeholder="Room Number" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          <div className="grid grid-cols-2 gap-4">
            <select name="day" value={formData.day} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                {DAYS_OF_WEEK.map(day => <option key={day} value={day}>{day}</option>)}
            </select>
            <select name="priority" value={formData.priority} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Subject Folder (Optional)</label>
            <select name="subjectFolderId" value={formData.subjectFolderId} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                <option value="">Uncategorized</option>
                {subjectFolders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
            </select>
          </div>
          <textarea name="remarks" value={formData.remarks} onChange={handleChange} placeholder="Remarks/Notes (optional)" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 h-20"></textarea>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Color</label>
            <div className="flex flex-wrap gap-2 mt-1">
                {CLASS_COLORS.map(color => (
                    <div key={color} onClick={() => setFormData(prev => ({ ...prev, color }))} className={`w-8 h-8 rounded-full cursor-pointer ${color.split(' ')[0]} ${formData.color === color ? 'ring-2 ring-offset-2 ring-primary-500 dark:ring-offset-gray-800' : ''}`}></div>
                ))}
            </div>
          </div>
          
          <div className="pt-2">
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600">
                  <label className="flex items-center space-x-3 cursor-pointer">
                      <input 
                          type="checkbox"
                          name="reminderEnabled"
                          checked={!!formData.reminderEnabled}
                          onChange={handleChange}
                          className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="font-medium text-gray-800 dark:text-gray-200">Set Custom Reminder</span>
                  </label>
                  {formData.reminderEnabled && (
                      <div className="mt-3 grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Remind</label>
                              <input 
                                  type="number"
                                  name="reminderValue"
                                  value={formData.reminderValue}
                                  onChange={handleChange}
                                  min="1"
                                  className="mt-1 w-full p-2 border rounded bg-white dark:bg-gray-800 dark:border-gray-600"
                              />
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Unit</label>
                              <select 
                                  name="reminderUnit" 
                                  value={formData.reminderUnit} 
                                  onChange={handleChange}
                                  className="mt-1 w-full p-2 border rounded bg-white dark:bg-gray-800 dark:border-gray-600"
                              >
                                  <option value="minutes">Minutes Before</option>
                                  <option value="hours">Hours Before</option>
                                  <option value="days">Days Before</option>
                              </select>
                          </div>
                      </div>
                  )}
              </div>
          </div>


          <div className="flex justify-end space-x-4">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-primary-600 text-white hover:bg-primary-700">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClassModal;