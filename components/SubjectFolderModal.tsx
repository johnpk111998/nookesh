import React, { useState, useEffect } from 'react';
import type { SubjectFolder } from '../types';

interface SubjectFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (folderData: {id?: string; name: string}) => void;
  initialData?: SubjectFolder | null;
}

const SubjectFolderModal: React.FC<SubjectFolderModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [name, setName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave({
        id: initialData?.id,
        name: name.trim(),
      });
    } else {
        alert("Folder name cannot be empty.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 w-full max-w-sm m-4">
        <h2 className="text-2xl font-bold mb-6">{initialData ? 'Edit Subject Folder' : 'Create New Subject Folder'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="text" 
            name="folderName" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            placeholder="e.g., Semester 1, Core Subjects" 
            className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" 
            required 
            autoFocus
          />
          <div className="flex justify-end space-x-4 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-primary-600 text-white hover:bg-primary-700">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubjectFolderModal;