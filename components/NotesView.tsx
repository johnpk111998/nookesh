import React, { useState, useMemo } from 'react';
import type { Note, Folder, Class, SubjectFolder } from '../types';
import { Upload, FileText, Trash2, Image, File as FileIcon, Folder as FolderIcon, Plus, Edit, Book, FolderPlus, ChevronDown, GripVertical, Search } from 'lucide-react';

interface NotesViewProps {
  notes: Note[];
  classes: Class[];
  folders: Folder[];
  subjectFolders: SubjectFolder[];
  onAddNote: (noteDetails: { subjectName: string; title: string; folderId?: string }, file: File) => Promise<void>;
  onDeleteNote: (noteId: string) => void;
  onReorderNotes: (draggedId: string, targetId: string) => void;
  onDeleteFolder: (folderId: string) => void;
  openFolderModal: (folder: Folder | null, subjectName?: string) => void;
  onDeleteSubjectFolder: (folderId: string) => void;
  openSubjectFolderModal: (folder: SubjectFolder | null) => void;
}

interface NoteCardProps {
    note: Note;
    onDelete: () => void;
    isDragging: boolean;
    onDragStart: (e: React.DragEvent<HTMLDivElement>, noteId: string) => void;
    onDragEnd: (e: React.DragEvent<HTMLDivElement>) => void;
    onDrop: (e: React.DragEvent<HTMLDivElement>, targetNoteId: string) => void;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, onDelete, isDragging, onDragStart, onDragEnd, onDrop }) => {
    const [isDragOver, setIsDragOver] = useState(false);
    
    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith('image/')) return <Image className="w-6 h-6 text-blue-500" />;
        if (mimeType === 'application/pdf') return <FileText className="w-6 h-6 text-red-500" />;
        return <FileIcon className="w-6 h-6 text-gray-500" />;
    };

    return (
        <div
          draggable
          onDragStart={(e) => onDragStart(e, note.id)}
          onDragEnd={onDragEnd}
          onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
              onDrop(e, note.id);
              setIsDragOver(false);
          }}
          className={`group bg-white dark:bg-gray-800 rounded-lg shadow flex items-center relative transition-all duration-200 hover:shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 ${isDragging ? 'opacity-40' : 'opacity-100'}`}
        >
            {isDragOver && <div className="absolute top-0 left-0 right-0 h-1.5 bg-primary-500 rounded-full z-10" aria-hidden="true" />}
            
            <div className="flex items-center flex-grow min-w-0">
              {/* Grab Handle */}
              <div className="p-3 cursor-grab active:cursor-grabbing text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-colors" aria-label="Drag to reorder">
                  <GripVertical size={20} />
              </div>

              {/* File Icon */}
              <div className="pr-3">
                  {getFileIcon(note.fileType)}
              </div>

              {/* Main content */}
              <div className="flex-1 truncate py-3">
                  <a href={note.fileContent} target="_blank" rel="noopener noreferrer" download={note.fileName} className="font-semibold hover:underline truncate text-gray-800 dark:text-gray-100">{note.title}</a>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">File: {note.fileName} | Uploaded: {new Date(note.uploadDate).toLocaleDateString()}</p>
              </div>
            </div>
            
            {/* Delete button */}
            <div className="flex-shrink-0">
                <button 
                  onClick={onDelete} 
                  aria-label={`Delete note ${note.title}`} 
                  className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 ml-2 z-20 p-4 opacity-0 group-hover:opacity-100 transition-all duration-200"
                >
                    <Trash2 size={20} />
                </button>
            </div>
        </div>
    );
};

interface SubjectSectionProps {
    subject: { subjectName: string },
    notes: Note[],
    folders: Folder[],
    isExpanded: boolean,
    onToggle: () => void,
    onAddNote: (noteDetails: { subjectName: string; title: string; folderId?: string }, file: File) => Promise<void>;
    openFolderModal: (folder: Folder | null, subjectName?: string) => void,
    onDeleteFolder: (folderId: string) => void,
    onDeleteNote: (noteId: string) => void
    onReorderNotes: (draggedId: string, targetId: string) => void;
    draggedNoteId: string | null;
    setDraggedNoteId: React.Dispatch<React.SetStateAction<string | null>>;
    searchQuery: string;
}


const SubjectSection: React.FC<SubjectSectionProps> = ({ subject, notes, folders, isExpanded, onToggle, onAddNote, openFolderModal, onDeleteFolder, onDeleteNote, onReorderNotes, draggedNoteId, setDraggedNoteId, searchQuery }) => {
    
    const [showAddNoteForm, setShowAddNoteForm] = useState(false);
    const [newNoteTitle, setNewNoteTitle] = useState('');
    const [newNoteFolderId, setNewNoteFolderId] = useState('');
    const [newNoteFile, setNewNoteFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [fileError, setFileError] = useState('');
    const [expandedNoteFolders, setExpandedNoteFolders] = useState<Set<string>>(new Set());

    const toggleNoteFolderExpansion = (folderId: string) => {
        setExpandedNoteFolders(prev => {
            const newSet = new Set(prev);
            if (newSet.has(folderId)) {
                newSet.delete(folderId);
            } else {
                newSet.add(folderId);
            }
            return newSet;
        });
    };
    
    const getOrderedNotes = (allNotes: Note[], folderId?: string) => {
      return allNotes.filter(n => (folderId ? n.folderId === folderId : !n.folderId) && n.subjectName === subject.subjectName);
    };

    const subjectFolders = folders.filter(f => f.subjectName === subject.subjectName);
    
    const foldersWithNotes = subjectFolders.map(folder => ({
        ...folder,
        notes: getOrderedNotes(notes, folder.id)
    }));

    const uncategorizedNotes = getOrderedNotes(notes);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFileError('');
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const allowedTypes = ['application/pdf', 'image/jpeg'];
            if (!allowedTypes.includes(file.type)) {
                setFileError('Invalid file type. Please upload a PDF or JPEG.');
                e.target.value = '';
                setNewNoteFile(null);
                return;
            }
            setNewNoteFile(file);
        }
    };

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newNoteFile || !newNoteTitle) {
            alert('Please provide a title and choose a file.');
            return;
        }
        setIsUploading(true);
        try {
            await onAddNote({ subjectName: subject.subjectName, title: newNoteTitle, folderId: newNoteFolderId || undefined }, newNoteFile);
            setNewNoteTitle('');
            setNewNoteFolderId('');
            setNewNoteFile(null);
            setFileError('');
            setShowAddNoteForm(false);
            if (document.getElementById(`file-input-${subject.subjectName}`)) {
                (document.getElementById(`file-input-${subject.subjectName}`) as HTMLInputElement).value = '';
            }
        } catch (error) {
             console.error("Failed to add note:", error);
        } finally {
            setIsUploading(false);
        }
    };
    
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, noteId: string) => {
      e.dataTransfer.setData('noteId', noteId);
      setDraggedNoteId(noteId);
    };

    const handleDragEnd = () => {
      setDraggedNoteId(null);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetNoteId: string) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('noteId');
      if (draggedId && draggedId !== targetNoteId) {
        onReorderNotes(draggedId, targetNoteId);
      }
      setDraggedNoteId(null);
    };

    const noteCardProps = {
        isDragging: false,
        onDragStart: handleDragStart,
        onDragEnd: handleDragEnd,
        onDrop: handleDrop,
    };

    return (
        <div className="mb-4 p-4 border rounded-lg dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
            <header onClick={onToggle} className="cursor-pointer flex justify-between items-center">
                <div className="flex items-center">
                    <Book className="w-6 h-6 mr-3 text-primary-500" />
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">{subject.subjectName}</h3>
                </div>
                <ChevronDown size={24} className={`text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
            </header>

            {isExpanded && (
                <div className="mt-4 pt-4 border-t dark:border-gray-700">
                    {foldersWithNotes.map(folder => {
                        const isNoteFolderExpanded = expandedNoteFolders.has(folder.id);
                        return (
                            <div key={folder.id} className="mb-4">
                                <div onClick={() => toggleNoteFolderExpansion(folder.id)} className="flex items-center justify-between mb-2 ml-2 cursor-pointer group rounded-md p-1 hover:bg-gray-100 dark:hover:bg-gray-700/50">
                                    <div className="flex items-center">
                                        <ChevronDown size={20} className={`text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-transform duration-200 mr-1 ${isNoteFolderExpanded ? 'rotate-0' : '-rotate-90'}`} />
                                        <FolderIcon className="w-5 h-5 mr-2 text-yellow-500" />
                                        <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">{folder.name}</h4>
                                    </div>
                                    <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={(e) => { e.stopPropagation(); openFolderModal(folder, subject.subjectName)}} className="text-blue-500 hover:text-blue-700"><Edit size={16} /></button>
                                        <button onClick={(e) => { e.stopPropagation(); onDeleteFolder(folder.id)}} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                                    </div>
                                </div>
                                {isNoteFolderExpanded && (
                                    <>
                                        {folder.notes.length > 0 ? (
                                            <div className="space-y-2 pl-9">
                                                {folder.notes.map(note => (
                                                    <NoteCard key={note.id} note={note} onDelete={() => onDeleteNote(note.id)} {...noteCardProps} isDragging={draggedNoteId === note.id} />
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-gray-500 dark:text-gray-400 pl-9">This folder is empty.</p>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
                    
                    {uncategorizedNotes.length > 0 && (
                        <div className="mb-4">
                            <h4 className="text-md font-semibold mb-2 ml-2 text-gray-600 dark:text-gray-400">Uncategorized Notes</h4>
                            <div className="space-y-2 pl-9">
                                {uncategorizedNotes.map(note => (
                                    <NoteCard key={note.id} note={note} onDelete={() => onDeleteNote(note.id)} {...noteCardProps} isDragging={draggedNoteId === note.id} />
                                ))}
                            </div>
                        </div>
                    )}

                    {foldersWithNotes.length === 0 && uncategorizedNotes.length === 0 && !showAddNoteForm && (
                        <p className="text-center text-gray-500 dark:text-gray-400 py-4">
                            {searchQuery ? 'No matching notes in this subject.' : 'No notes for this subject yet.'}
                        </p>
                    )}

                     <div className="flex items-center justify-end space-x-2 mt-6 pt-4 border-t dark:border-gray-600">
                        <button onClick={() => openFolderModal(null, subject.subjectName)} className="flex items-center px-3 py-1.5 rounded-md bg-blue-500 text-white hover:bg-blue-600 text-sm font-semibold">
                            <Plus size={16} className="mr-1"/> Create Folder
                        </button>
                        <button onClick={() => setShowAddNoteForm(prev => !prev)} className="flex items-center px-3 py-1.5 rounded-md bg-primary-600 text-white hover:bg-primary-700 text-sm font-semibold">
                            {showAddNoteForm ? 'Cancel' : <><Plus size={16} className="mr-1"/> Add Note</>}
                        </button>
                    </div>

                    {showAddNoteForm && (
                        <form onSubmit={handleAddNote} className="mt-4 space-y-3 bg-white dark:bg-gray-700/50 p-4 rounded-md border dark:border-gray-600">
                           <h5 className="font-semibold text-lg">Add new note to {subject.subjectName}</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <input 
                                    type="text" 
                                    placeholder="Note Title" 
                                    value={newNoteTitle}
                                    onChange={(e) => setNewNoteTitle(e.target.value)}
                                    className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-800 dark:border-gray-600"
                                    disabled={isUploading}
                                    required
                                />
                                <select 
                                    value={newNoteFolderId} 
                                    onChange={(e) => setNewNoteFolderId(e.target.value)}
                                    className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-800 dark:border-gray-600"
                                    disabled={isUploading}
                                >
                                    <option value="">Uncategorized</option>
                                    {subjectFolders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="w-full flex items-center justify-center p-2 border-2 border-dashed rounded bg-gray-50 dark:bg-gray-800 dark:border-gray-600 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600">
                                    <Upload size={20} className="mr-2 text-gray-500"/>
                                    <span className="truncate text-gray-600 dark:text-gray-300">{newNoteFile ? newNoteFile.name : 'Choose PDF or JPEG File'}</span>
                                    <input id={`file-input-${subject.subjectName}`} type="file" onChange={handleFileChange} className="hidden" disabled={isUploading} required accept="application/pdf,image/jpeg"/>
                                </label>
                                {fileError && <p className="text-red-500 text-sm mt-1">{fileError}</p>}
                            </div>
                            <div className="flex justify-end">
                                <button type="submit" className="px-6 py-2 rounded bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-400" disabled={isUploading || !!fileError}>
                                    {isUploading ? 'Saving...' : 'Save Note'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}


const NotesView: React.FC<NotesViewProps> = ({ notes, classes, folders, subjectFolders, onAddNote, onDeleteNote, onReorderNotes, onDeleteFolder, openFolderModal, onDeleteSubjectFolder, openSubjectFolderModal }) => {
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [expandedSubjectFolders, setExpandedSubjectFolders] = useState<Set<string>>(new Set());
  const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNotes = useMemo(() => {
    if (!searchQuery.trim()) {
        return notes;
    }
    const lowercasedQuery = searchQuery.toLowerCase().trim();
    return notes.filter(note =>
        note.title.toLowerCase().includes(lowercasedQuery) ||
        note.fileName.toLowerCase().includes(lowercasedQuery)
    );
  }, [notes, searchQuery]);

  const toggleSubjectExpansion = (subjectName: string) => {
    setExpandedSubjects(prev => {
        const newSet = new Set(prev);
        if (newSet.has(subjectName)) {
            newSet.delete(subjectName);
        } else {
            newSet.add(subjectName);
        }
        return newSet;
    });
  };
  
  const toggleSubjectFolderExpansion = (folderId: string) => {
    setExpandedSubjectFolders(prev => {
        const newSet = new Set(prev);
        if (newSet.has(folderId)) {
            newSet.delete(folderId);
        } else {
            newSet.add(folderId);
        }
        return newSet;
    });
  };

  const uniqueSubjects: Class[] = useMemo(() => {
    const subjects: Class[] = [...new Map(classes.map(item => [item.subjectName, item])).values()];
    return subjects.sort((a,b) => a.subjectName.localeCompare(b.subjectName));
  }, [classes]);
  
  const organizedData = useMemo(() => {
    const categorizedSubjects = subjectFolders.map(sf => ({
      ...sf,
      subjects: uniqueSubjects.filter(sub => sub.subjectFolderId === sf.id)
    })).sort((a, b) => a.name.localeCompare(b.name));

    const uncategorizedSubjects = uniqueSubjects.filter(sub => !sub.subjectFolderId);

    return { categorizedSubjects, uncategorizedSubjects };
  }, [uniqueSubjects, subjectFolders]);
  
  const commonSubjectSectionProps = { 
      notes: filteredNotes, 
      folders, 
      openFolderModal, 
      onDeleteFolder, 
      onDeleteNote, 
      onAddNote,
      onReorderNotes,
      draggedNoteId,
      setDraggedNoteId,
      searchQuery,
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Your Notes</h2>
             <button onClick={() => openSubjectFolderModal(null)} className="flex items-center px-4 py-2 rounded-md bg-green-600 text-white hover:bg-green-700 text-sm font-semibold">
                <FolderPlus size={18} className="mr-2"/> Create Subject Folder
            </button>
        </div>
        
        <div className="relative mb-6">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
            <input
                type="search"
                placeholder="Search notes by title or file name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-3 pl-11 border rounded-lg bg-white dark:bg-gray-700/50 dark:border-gray-600 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow"
            />
        </div>
        
        {notes.length > 0 && filteredNotes.length === 0 && searchQuery && (
            <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-gray-600 dark:text-gray-400 font-semibold">No notes found</p>
                <p className="text-gray-500 dark:text-gray-500 text-sm mt-1">
                    Your search for "{searchQuery}" did not match any notes.
                </p>
            </div>
        )}

        {notes.length === 0 && classes.length > 0 && !searchQuery && (
           <p className="text-center text-gray-500 dark:text-gray-400 mt-8">You haven't added any notes yet. Click on a subject to expand it and add a note.</p>
        )}

        {classes.length === 0 && (
             <p className="text-center text-gray-500 dark:text-gray-400 mt-8">You haven't added any classes yet. Go to the Timetable tab to add a class first.</p>
        )}

        {(filteredNotes.length > 0 || !searchQuery.trim()) && (
          <>
            {organizedData.categorizedSubjects.map(subjectFolder => {
                const isSubjectFolderExpanded = expandedSubjectFolders.has(subjectFolder.id);
                // Hide folder if it has no subjects and we are not searching (or if it has subjects but none have matching notes)
                const subjectsInFolder = subjectFolder.subjects;
                const notesInSubjects = filteredNotes.filter(note => subjectsInFolder.some(s => s.subjectName === note.subjectName));
                if (searchQuery && notesInSubjects.length === 0) {
                    return null;
                }

                return (
                    <div key={subjectFolder.id} className="mb-6 rounded-lg bg-gray-50 dark:bg-gray-800/50 border dark:border-gray-700">
                        <div onClick={() => toggleSubjectFolderExpansion(subjectFolder.id)} className="flex justify-between items-center p-4 cursor-pointer">
                            <div className="flex items-center">
                                <FolderPlus size={20} className="mr-3 text-primary-600 dark:text-primary-400" />
                                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">{subjectFolder.name}</h3>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button onClick={(e) => { e.stopPropagation(); openSubjectFolderModal(subjectFolder) }} className="text-blue-500 hover:text-blue-700"><Edit size={18} /></button>
                                <button onClick={(e) => { e.stopPropagation(); onDeleteSubjectFolder(subjectFolder.id) }} className="text-red-500 hover:text-red-700"><Trash2 size={18} /></button>
                                <ChevronDown size={24} className={`text-gray-500 transition-transform duration-300 ${isSubjectFolderExpanded ? 'rotate-180' : ''}`} />
                            </div>
                        </div>
                        {isSubjectFolderExpanded && (
                            <div className="space-y-4 p-4 border-t dark:border-gray-700">
                                {subjectsInFolder.map(subject => {
                                    const notesForSubject = filteredNotes.filter(n => n.subjectName === subject.subjectName);
                                    if(searchQuery && notesForSubject.length === 0) return null;
                                    
                                    return <SubjectSection 
                                        key={subject.id} 
                                        subject={subject} 
                                        isExpanded={expandedSubjects.has(subject.subjectName)}
                                        onToggle={() => toggleSubjectExpansion(subject.subjectName)}
                                        {...commonSubjectSectionProps} 
                                    />
                                })}
                                {subjectsInFolder.length === 0 && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 pl-2">No subjects in this folder.</p>
                                )}
                            </div>
                        )}
                    </div>
                )
            })}
            
            {organizedData.uncategorizedSubjects.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-xl font-bold text-gray-600 dark:text-gray-400 mb-4 border-b pb-2">Uncategorized Subjects</h3>
                    <div className="space-y-6">
                        {organizedData.uncategorizedSubjects.map(subject => {
                            const notesForSubject = filteredNotes.filter(n => n.subjectName === subject.subjectName);
                            if (searchQuery && notesForSubject.length === 0) return null;

                            return <SubjectSection 
                                key={subject.id} 
                                subject={subject} 
                                isExpanded={expandedSubjects.has(subject.subjectName)}
                                onToggle={() => toggleSubjectExpansion(subject.subjectName)}
                                {...commonSubjectSectionProps}
                            />
                        })}
                    </div>
                </div>
            )}
          </>
        )}

      </div>
    </div>
  );
};

export default NotesView;
