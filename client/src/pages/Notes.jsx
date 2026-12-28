import React, { useState, useEffect } from 'react';
import { Plus, Search, X, Pin, Trash2, FileText, Grid, List, BookText, FolderOpen, ArrowLeft, Lock, ShoppingCart } from 'lucide-react';
import api, { getBackendUrl } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import PurchaseModal from '../components/PurchaseModal';

const Notes = () => {
  const sectionOptions = [
    { value: 'notes', label: 'Notes' },
    { value: 'pyqs', label: 'PYQs' },
    { value: 'quantum', label: 'Quantum' },
    { value: 'syllabus', label: 'Syllabus' }
  ];
  const { user } = useAuthStore();
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '', previewText: '', price: 0, subject: '', section: 'notes', type: 'text' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedNoteView, setSelectedNoteView] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [purchaseNote, setPurchaseNote] = useState(null);

  useEffect(() => {
    fetchNotes();
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const { data } = await api.get('/subjects');
      setSubjects(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchNotes = async () => {
    try {
      const res = await api.get('/notes');
      setNotes(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePin = async (id) => {
    try {
      await api.post(`/notes/${id}/pin`);
      fetchNotes();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await api.delete(`/notes/${id}`);
        setNotes(notes.filter((n) => n._id !== id));
      } catch (error) {
        console.error(error);
      }
    }
  };

  const filteredNotes = notes.filter((n) => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = selectedSubject ? n.subject?._id === selectedSubject._id : false;
    return matchesSearch && matchesSubject;
  });

  const subjectFolders = subjects
    .map((subject) => {
      const subjectNotes = notes.filter((note) => note.subject?._id === subject._id);
      return { ...subject, noteCount: subjectNotes.length };
    })
    .filter((subject) => subject.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto h-full flex flex-col space-y-6 pb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-text">
            {selectedSubject ? selectedSubject.name : 'My Notes'}
          </h1>
          <p className="text-sm text-dark-muted mt-0.5">
            {selectedSubject ? 'Browse notes inside this subject folder' : 'Select a subject folder to view its notes'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-64 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" size={16} />
            <input
              type="text"
              placeholder={selectedSubject ? 'Search notes...' : 'Search subjects...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 py-2"
            />
          </div>
          {selectedSubject && (
            <button onClick={() => { setSelectedSubject(null); setSearch(''); }} className="btn-secondary text-sm py-2 px-3.5 inline-flex items-center gap-1.5">
              <ArrowLeft size={15} /> Back
            </button>
          )}
          {selectedSubject && (
            <div className="flex bg-dark-card border border-dark-border rounded-lg p-0.5">
              <button onClick={() => setView('grid')} className={`p-1.5 rounded-md ${view === 'grid' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}><Grid size={16} /></button>
              <button onClick={() => setView('list')} className={`p-1.5 rounded-md ${view === 'list' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}><List size={16} /></button>
            </div>
          )}
          {user?.role === 'admin' && (
            <button
              onClick={() => {
                if (selectedSubject) setNewNote((prev) => ({ ...prev, subject: selectedSubject._id }));
                setIsAddingNote(true);
              }}
              className="btn-primary text-sm py-2 px-4 inline-flex items-center gap-1.5"
            >
              <Plus size={16} /> New Note
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : !selectedSubject ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectFolders.map((subject) => (
            <div
              key={subject._id}
              onClick={() => setSelectedSubject(subject)}
              className="bg-dark-card border border-dark-border rounded-xl p-5 cursor-pointer hover:border-primary/50 shadow-sm transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <FolderOpen className="text-primary" size={22} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-base text-dark-text group-hover:text-primary transition-colors truncate">{subject.name}</h3>
                    <p className="text-xs text-dark-muted">{subject.course} • Open notes</p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="text-xl font-bold text-dark-text">{subject.noteCount}</p>
                  <p className="text-[11px] text-dark-muted">notes</p>
                </div>
              </div>
            </div>
          ))}
          {subjectFolders.length === 0 && (
            <div className="col-span-full py-16 text-center text-sm text-dark-muted bg-dark-card border border-dark-border border-dashed rounded-xl">
              No subjects found.
            </div>
          )}
        </div>
      ) : (
        <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {filteredNotes.map((note) => {
            const price = Number(note.price || 0);
            const isLocked = Boolean(note.isLocked);
            return (
              <div
                key={note._id}
                className={`bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-5 shadow-sm relative transition-colors ${view === 'list' ? 'flex items-center gap-4' : 'flex flex-col min-h-[190px]'}`}
              >
                <div
                  className="flex flex-col flex-1 cursor-pointer min-w-0"
                  onClick={() => {
                    if (isLocked) {
                      setPurchaseNote(note);
                    } else if (note.type === 'pdf') {
                      const fullUrl = note.fileUrl.startsWith('http') ? note.fileUrl : `${getBackendUrl()}${note.fileUrl}`;
                      window.open(`/view-pdf?url=${encodeURIComponent(fullUrl)}&title=${encodeURIComponent(note.title)}`, '_blank');
                    } else {
                      setSelectedNoteView(note);
                    }
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {isLocked ? (
                        <Lock className="text-amber-500 shrink-0" size={16} />
                      ) : note.type === 'pdf' ? (
                        <FileText className="text-red-500 shrink-0" size={18} />
                      ) : (
                        <BookText className="text-primary shrink-0" size={18} />
                      )}
                      <h3 className="font-semibold text-base text-dark-text truncate">{note.title}</h3>
                    </div>
                    {user?.role === 'admin' && (
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handlePin(note._id)} className={`p-1.5 rounded-md hover:bg-dark-cardHover transition-colors ${note.isPinned ? 'text-primary' : 'text-dark-muted'}`}><Pin size={15} /></button>
                        <button onClick={() => handleDelete(note._id)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-500/10 text-dark-muted hover:text-red-600 transition-colors"><Trash2 size={15} /></button>
                      </div>
                    )}
                  </div>

                  <div className={`flex-1 text-dark-muted text-sm ${view === 'list' ? 'line-clamp-1' : 'line-clamp-3 mb-4'}`}>
                    {note.content ? note.content.replace(/<[^>]*>?/gm, '') : 'PDF document'}
                  </div>
                </div>

                <div className={`flex items-center justify-between gap-2 mt-auto pt-3 border-t border-dark-border ${view === 'list' ? 'border-t-0 pt-0 shrink-0' : ''}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-md bg-primary/10 text-primary font-medium">
                      {note.section || 'notes'}
                    </span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-md font-semibold ${price > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                      {price > 0 ? `₹${price}` : 'Free'}
                    </span>
                  </div>
                  {isLocked ? (
                    <button onClick={() => setPurchaseNote(note)} className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1">
                      <ShoppingCart size={12} /> Buy
                    </button>
                  ) : (
                    <span className="text-xs text-dark-muted">{new Date(note.updatedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            );
          })}
          {filteredNotes.length === 0 && (
            <div className="col-span-full py-16 text-center text-sm text-dark-muted bg-dark-card border border-dark-border border-dashed rounded-xl">
              No notes found in this subject.
            </div>
          )}
        </div>
      )}

      {/* Add Note Modal */}
      {isAddingNote && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-dark-text">Add New Note</h2>
              <button onClick={() => setIsAddingNote(false)} className="p-1 text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (newNote.type === 'pdf' && !selectedFile) {
                alert('Please select a PDF file to upload.');
                return;
              }
              setIsSubmitting(true);
              try {
                let fileUrl = '';
                if (newNote.type === 'pdf' && selectedFile) {
                  if (selectedFile.size > 500 * 1024 * 1024) {
                    alert('File size too large! Maximum allowed size is 500MB.');
                    setIsSubmitting(false);
                    return;
                  }
                  const formData = new FormData();
                  formData.append('file', selectedFile);
                  const uploadRes = await api.post('/notes/upload-pdf', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
                  fileUrl = uploadRes.data.fileUrl;
                }

                const { data } = await api.post('/notes', {
                  ...newNote,
                  price: Math.max(0, Number(newNote.price) || 0),
                  fileUrl,
                  color: '#2563eb'
                });
                setNotes([data, ...notes]);
                setIsAddingNote(false);
                setNewNote({ title: '', content: '', previewText: '', price: 0, subject: '', section: 'notes', type: 'text' });
                setSelectedFile(null);
              } catch (error) {
                console.error(error);
              } finally {
                setIsSubmitting(false);
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-text mb-1">Title</label>
                <input type="text" required value={newNote.title} onChange={(e) => setNewNote({ ...newNote, title: e.target.value })} className="input-field" placeholder="Note title" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Subject</label>
                  <select required value={newNote.subject} onChange={(e) => setNewNote({ ...newNote, subject: e.target.value })} className="input-field">
                    <option value="" disabled>Select subject</option>
                    {subjects.map((sub) => <option key={sub._id} value={sub._id}>{sub.course} — {sub.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Section</label>
                  <select value={newNote.section} onChange={(e) => setNewNote({ ...newNote, section: e.target.value })} className="input-field">
                    {sectionOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-text mb-1">Price (₹ INR, 0 = Free)</label>
                <input type="number" min="0" value={newNote.price} onChange={(e) => setNewNote({ ...newNote, price: e.target.value })} className="input-field" placeholder="0 for free" />
              </div>

              {Number(newNote.price) > 0 && (
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Preview Text (shown before purchase)</label>
                  <input type="text" value={newNote.previewText} onChange={(e) => setNewNote({ ...newNote, previewText: e.target.value })} className="input-field" placeholder="Short summary of what's inside" />
                </div>
              )}

              <div className="flex gap-3">
                <button type="button" className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors border ${newNote.type === 'text' ? 'bg-primary/10 border-primary text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`} onClick={() => setNewNote({ ...newNote, type: 'text' })}>Text Note</button>
                <button type="button" className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors border ${newNote.type === 'pdf' ? 'bg-primary/10 border-primary text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`} onClick={() => setNewNote({ ...newNote, type: 'pdf' })}>PDF Upload</button>
              </div>

              {newNote.type === 'text' ? (
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Content</label>
                  <textarea required value={newNote.content} onChange={(e) => setNewNote({ ...newNote, content: e.target.value })} className="input-field h-28 resize-none" placeholder="Write your note here..."></textarea>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Upload PDF File</label>
                  <input type="file" accept=".pdf" required onChange={(e) => setSelectedFile(e.target.files[0])} className="input-field py-2 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-primary file:text-white" />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsAddingNote(false)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary text-sm">{isSubmitting ? 'Saving...' : 'Save Note'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note View Modal */}
      {selectedNoteView && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-dark-border flex justify-between items-center bg-dark-bg">
              <h2 className="text-lg font-bold text-dark-text flex items-center gap-2"><BookText className="text-primary" size={18} />{selectedNoteView.title}</h2>
              <button onClick={() => setSelectedNoteView(null)} className="p-1.5 rounded-lg hover:bg-dark-cardHover text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 whitespace-pre-wrap text-sm text-dark-text leading-relaxed">{selectedNoteView.content}</div>
          </div>
        </div>
      )}

      {purchaseNote && (
        <PurchaseModal
          note={purchaseNote}
          onClose={() => setPurchaseNote(null)}
          onSuccess={(unlockedNote) => {
            setNotes((prev) => prev.map((it) => (it._id === unlockedNote._id ? { ...it, ...unlockedNote } : it)));
          }}
        />
      )}
    </div>
  );
};

export default Notes;
