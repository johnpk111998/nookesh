import React, { useState } from 'react';
import type { Note } from '../types';
import { Upload, FileText, Trash2, Image, File, User, AlertCircle } from 'lucide-react';

interface NotesViewProps {
  notes: Note[];
  subjects: string[];
  onAddNote: (noteDetails: { subjectName: string; title: string }, file: File) => Promise<void>;
  onDeleteNote: (noteId: string) => void;
  isLoggedIn: boolean;
}

const NoteCard: React.FC<{note: Note; onDelete: () => void}> = ({ note, onDelete }) => {
    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith('image/')) return <Image className="w-6 h-6 text-blue-500" />;
        if (mimeType === 'application/pdf') return <FileText className="w-6 h-6 text-red-500" />;
        return <File className="w-6 h-6 text-gray-500" />;
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 flex items-center justify-between">
            <div className="flex items-center space-x-4 min-w-0">
                {getFileIcon(note.fileType)}
                <div className="flex-1 truncate">
                    <a href={note.webViewLink} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline truncate">{note.title}</a>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">File: {note.fileName} | Uploaded: {new Date(note.uploadDate).toLocaleDateString()}</p>
                </div>
            </div>
            <button onClick={onDelete} className="text-red-500 hover:text-red-700 flex-shrink-0 ml-2">
                <Trash2 size={20} />
            </button>
        </div>
    );
};

const NotesView: React.FC<NotesViewProps> = ({ notes, subjects, onAddNote, onDeleteNote, isLoggedIn }) => {
  const [newNote, setNewNote] = useState({ subjectName: '', title: '' });
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const uniqueSubjects = [...new Set(subjects)].filter(Boolean);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleAddNote = async () => {
    if (!file || !newNote.subjectName || !newNote.title) {
      alert('Please select a subject, enter a title, and choose a file.');
      return;
    }

    setIsUploading(true);
    try {
        await onAddNote(newNote, file);
        // Reset form
        setNewNote({ subjectName: '', title: '' });
        setFile(null);
    } finally {
        setIsUploading(false);
    }
  };
  
  const notesBySubject = notes.reduce((acc, note) => {
    (acc[note.subjectName] = acc[note.subjectName] || []).push(note);
    return acc;
  }, {} as Record<string, Note[]>);

  if (!isLoggedIn) {
    return (
        <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <AlertCircle size={48} className="mx-auto text-yellow-500" />
            <h2 className="mt-4 text-xl font-bold">Please Log In</h2>
            <p className="mt-2 text-gray-500 dark:text-gray-400">Log in with your Google account to manage and store your notes in Google Drive.</p>
        </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Add New Note to Google Drive</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select 
            value={newNote.subjectName} 
            onChange={(e) => setNewNote({ ...newNote, subjectName: e.target.value })}
            className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600"
            disabled={isUploading}
          >
            <option value="">Select Subject</option>
            {uniqueSubjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input 
            type="text" 
            placeholder="Note Title" 
            value={newNote.title}
            onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
            className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600"
            disabled={isUploading}
          />
          <div className="md:col-span-1">
            <label className="w-full flex items-center justify-center p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600">
                <Upload size={20} className="mr-2"/>
                <span className="truncate">{file ? file.name : 'Choose File'}</span>
                <input type="file" onChange={handleFileChange} className="hidden" disabled={isUploading} />
            </label>
          </div>
        </div>
        <button onClick={handleAddNote} className="mt-4 w-full md:w-auto px-6 py-2 rounded bg-primary-600 text-white hover:bg-primary-700 disabled:bg-gray-400" disabled={isUploading}>
            {isUploading ? 'Uploading...' : 'Add Note'}
        </button>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Your Notes</h2>
        {Object.keys(notesBySubject).length > 0 ? (
            Object.keys(notesBySubject).map(subject => (
                <div key={subject} className="mb-6">
                    <h3 className="text-lg font-semibold mb-2 text-gray-700 dark:text-gray-300">{subject}</h3>
                    <div className="space-y-2">
                        {notesBySubject[subject].map(note => (
                            <NoteCard key={note.id} note={note} onDelete={() => onDeleteNote(note.id)} />
                        ))}
                    </div>
                </div>
            ))
        ) : (
            <p className="text-center text-gray-500 dark:text-gray-400 mt-8">You haven't added any notes yet.</p>
        )}
      </div>
    </div>
  );
};

export default NotesView;