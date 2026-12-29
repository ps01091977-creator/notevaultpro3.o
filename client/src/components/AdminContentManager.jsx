import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight, Plus, Trash2, CheckCircle2, FolderOpen, FileText,
  Video, ExternalLink, Upload, BookOpen, Eye, Layers, IndianRupee
} from 'lucide-react';
import api, { getBackendUrl } from '../api/axios';

const getLevelOptionLabel = (levelNum, course) => {
  if (!course) return `Level ${levelNum}`;
  const label = course.levelLabel || 'Semester';
  if (label === 'Class') return `Class ${levelNum}`;
  if (label === 'Year') return `Year ${levelNum}`;
  if (label === 'Stage') return `Stage ${levelNum}`;
  const yearNum = Math.ceil(levelNum / 2);
  const suffix = yearNum === 1 ? 'st' : yearNum === 2 ? 'nd' : yearNum === 3 ? 'rd' : 'th';
  return `Semester ${levelNum} (${yearNum}${suffix} Year)`;
};

const getYearParam = (levelNum, course) => {
  if (!course) return `Year 1`;
  if (course.levelLabel === 'Class') return `Class ${levelNum}`;
  const yearNum = Math.ceil(levelNum / (course.levelLabel === 'Semester' ? 2 : 1));
  const suffix = yearNum === 1 ? 'st' : yearNum === 2 ? 'nd' : yearNum === 3 ? 'rd' : 'th';
  return `${yearNum}${suffix} Year`;
};

const AdminContentManager = ({ courses, initialTarget, onToast, onError, onStatsChange }) => {
  // Step 1: Selection state
  const [category, setCategory] = useState(initialTarget?.category || 'school');
  const [selectedCourseName, setSelectedCourseName] = useState(initialTarget?.name || '');
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [selectedBranch, setSelectedBranch] = useState('');

  useEffect(() => {
    if (initialTarget?.name) {
      setCategory(initialTarget.category || 'college');
      setSelectedCourseName(initialTarget.name);
      setSelectedLevel(1);
    }
  }, [initialTarget]);

  // Step 2: Subjects
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [creatingSubject, setCreatingSubject] = useState(false);

  // Step 3: Folders
  const [folders, setFolders] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  // Step 4: Content inside folder
  const [contentKind, setContentKind] = useState('note'); // 'note' | 'video'
  const [materialSection, setMaterialSection] = useState('notes'); // notes | pyqs | quantum | syllabus
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Upload form
  const [noteType, setNoteType] = useState('pdf'); // 'pdf' | 'text'
  const [videoType, setVideoType] = useState('url'); // 'url' | 'file'
  const [form, setForm] = useState({
    title: '',
    content: '',
    price: 0,
    previewText: '',
    url: '',
    description: ''
  });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [priceEdits, setPriceEdits] = useState({});

  const filteredCourses = useMemo(
    () => courses.filter((c) => (c.category || 'college') === category),
    [courses, category]
  );

  // Auto-pick first course when category changes
  useEffect(() => {
    if (filteredCourses.length === 0) {
      setSelectedCourseName('');
      return;
    }
    const stillValid = filteredCourses.some((c) => c.name === selectedCourseName);
    if (!stillValid) {
      setSelectedCourseName(filteredCourses[0].name);
      setSelectedLevel(1);
    }
  }, [filteredCourses, selectedCourseName]);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.name === selectedCourseName) || null,
    [courses, selectedCourseName]
  );

  const isSchool = category === 'school';

  const levelOptions = useMemo(() => {
    const count = selectedCourse?.maxSemesters || (isSchool ? 12 : 6);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [selectedCourse, isSchool]);

  // Keep selectedLevel within bounds
  useEffect(() => {
    if (selectedLevel > levelOptions.length) {
      setSelectedLevel(1);
    }
  }, [levelOptions, selectedLevel]);

  const branchOptions = useMemo(() => {
    const raw = selectedCourse?.branches?.length ? selectedCourse.branches : ['General'];
    if (isSchool && selectedLevel <= 10) {
      return ['General (Class 1-10)'];
    }
    if (isSchool && selectedLevel >= 11) {
      const senior = raw.filter((b) => !b.includes('1-10'));
      return senior.length ? senior : ['Science (PCM)', 'Science (PCB)', 'Commerce', 'Arts / Humanities'];
    }
    return raw;
  }, [selectedCourse, isSchool, selectedLevel]);

  // Auto-select valid branch
  useEffect(() => {
    if (!branchOptions.includes(selectedBranch)) {
      setSelectedBranch(branchOptions[0] || 'General');
    }
  }, [branchOptions, selectedBranch]);

  // Fetch subjects whenever course / branch / level changes
  useEffect(() => {
    setSelectedSubject(null);
    setSelectedFolder(null);
    setFolders([]);
    setItems([]);

    if (!selectedCourseName || !selectedBranch || !selectedLevel) {
      setSubjects([]);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        setLoadingSubjects(true);
        const { data } = await api.get(
          `/subjects?course=${encodeURIComponent(selectedCourseName)}&semester=${selectedLevel}&department=${encodeURIComponent(selectedBranch)}`
        );
        if (!cancelled) setSubjects(data || []);
      } catch (err) {
        if (!cancelled) onError(err.response?.data?.message || 'Failed to load subjects.');
      } finally {
        if (!cancelled) setLoadingSubjects(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [selectedCourseName, selectedBranch, selectedLevel]);

  // Fetch folders when subject selected
  useEffect(() => {
    setSelectedFolder(null);
    setItems([]);
    if (!selectedSubject?._id) {
      setFolders([]);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        setLoadingFolders(true);
        const { data } = await api.get(`/folders?subject=${selectedSubject._id}`);
        if (!cancelled) setFolders(data || []);
      } catch (err) {
        if (!cancelled) onError('Failed to load folders.');
      } finally {
        if (!cancelled) setLoadingFolders(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [selectedSubject]);

  // Fetch items when folder / kind / section changes
  const refreshItems = async () => {
    if (!selectedSubject?._id || !selectedFolder?._id) {
      setItems([]);
      return;
    }
    try {
      setLoadingItems(true);
      if (contentKind === 'video') {
        const { data } = await api.get(`/videos?subject=${selectedSubject._id}&section=video-lectures&folder=${selectedFolder._id}`);
        setItems(data || []);
      } else {
        const { data } = await api.get(`/notes?subject=${selectedSubject._id}&section=${materialSection}&folder=${selectedFolder._id}`);
        setItems(data || []);
      }
    } catch (err) {
      onError('Failed to load content inside this folder.');
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    refreshItems();
  }, [selectedSubject, selectedFolder, contentKind, materialSection]);

  // Handlers
  const handleAddSubject = async (e) => {
    e.preventDefault();
    const name = newSubjectName.trim();
    if (!name || !selectedCourseName) return;
    try {
      setCreatingSubject(true);
      const { data } = await api.post('/subjects', {
        name,
        course: selectedCourseName,
        department: selectedBranch,
        semester: Number(selectedLevel),
        color: '#2563eb',
        emoji: '📘'
      });
      setSubjects((prev) => [data, ...prev]);
      setSelectedSubject(data);
      setNewSubjectName('');
      onToast(`Subject "${data.name}" added under ${selectedCourseName} → ${getLevelOptionLabel(selectedLevel, selectedCourse)} → ${selectedBranch}.`);
      if (onStatsChange) onStatsChange();
    } catch (err) {
      onError(err.response?.data?.message || 'Failed to add subject.');
    } finally {
      setCreatingSubject(false);
    }
  };

  const handleDeleteSubject = async (e, subj) => {
    e.stopPropagation();
    if (!window.confirm(`Delete subject "${subj.name}"?`)) return;
    try {
      await api.delete(`/subjects/${subj._id}`);
      setSubjects((prev) => prev.filter((s) => s._id !== subj._id));
      if (selectedSubject?._id === subj._id) setSelectedSubject(null);
      onToast(`Deleted subject "${subj.name}".`);
    } catch (err) {
      onError('Failed to delete subject.');
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name || !selectedSubject?._id) return;
    try {
      setCreatingFolder(true);
      const { data } = await api.post('/folders', { name, subject: selectedSubject._id });
      setFolders((prev) => [data, ...prev]);
      setSelectedFolder(data);
      setNewFolderName('');
      onToast(`Folder "${data.name}" created inside ${selectedSubject.name}.`);
    } catch (err) {
      onError(err.response?.data?.message || 'Failed to create folder.');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDeleteFolder = async (e, folder) => {
    e.stopPropagation();
    if (!window.confirm(`Delete folder "${folder.name}"?`)) return;
    try {
      await api.delete(`/folders/${folder._id}`);
      setFolders((prev) => prev.filter((f) => f._id !== folder._id));
      if (selectedFolder?._id === folder._id) setSelectedFolder(null);
      onToast(`Deleted folder "${folder.name}".`);
    } catch (err) {
      onError('Failed to delete folder.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedSubject?._id || !selectedFolder?._id) {
      onError('Please select a Subject and Folder first.');
      return;
    }
    if (!form.title.trim()) {
      onError('Please enter a title.');
      return;
    }

    try {
      setUploading(true);
      if (contentKind === 'video') {
        if (videoType === 'file' && !file) {
          onError('Please select a video file.');
          setUploading(false);
          return;
        }
        if (videoType === 'url' && !form.url.trim()) {
          onError('Please paste a YouTube or direct video URL.');
          setUploading(false);
          return;
        }
        let payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          subject: selectedSubject._id,
          folder: selectedFolder._id,
          section: 'video-lectures',
          duration: 0
        };
        if (videoType === 'file') {
          const fd = new FormData();
          fd.append('file', file);
          const up = await api.post('/videos/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
          payload = { ...payload, type: 'upload', fileUrl: up.data.fileUrl };
        } else {
          const url = form.url.trim();
          const isYt = url.includes('youtube.com') || url.includes('youtu.be');
          payload = isYt ? { ...payload, type: 'url', youtubeUrl: url } : { ...payload, type: 'upload', fileUrl: url };
        }
        const { data } = await api.post('/videos', payload);
        setItems((prev) => [data, ...prev]);
        onToast(`Video lecture "${data.title}" uploaded!`);
      } else {
        if (noteType === 'pdf' && !file) {
          onError('Please select a PDF file to upload.');
          setUploading(false);
          return;
        }
        if (noteType === 'text' && !form.content.trim()) {
          onError('Please enter note text content.');
          setUploading(false);
          return;
        }
        let fileUrl = '';
        if (noteType === 'pdf') {
          const fd = new FormData();
          fd.append('file', file);
          const up = await api.post('/notes/upload-pdf', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
          fileUrl = up.data.fileUrl;
        }
        const numericPrice = Math.max(0, Number(form.price) || 0);
        const { data } = await api.post('/notes', {
          title: form.title.trim(),
          content: noteType === 'text' ? form.content : '',
          previewText: form.previewText.trim(),
          price: numericPrice,
          type: noteType,
          fileUrl,
          subject: selectedSubject._id,
          folder: selectedFolder._id,
          section: materialSection,
          color: '#2563eb'
        });
        setItems((prev) => [data, ...prev]);
        onToast(`"${data.title}" uploaded (${numericPrice > 0 ? `₹${numericPrice}` : 'Free'})!`);
      }

      setForm({ title: '', content: '', price: 0, previewText: '', url: '', description: '' });
      setFile(null);
      const inputEl = document.getElementById('acm-file-input');
      if (inputEl) inputEl.value = '';
      if (onStatsChange) onStatsChange();
    } catch (err) {
      onError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSavePrice = async (noteId) => {
    const newPrice = Math.max(0, Number(priceEdits[noteId] ?? 0));
    try {
      const { data } = await api.put(`/notes/${noteId}`, { price: newPrice });
      setItems((prev) => prev.map((it) => (it._id === noteId ? { ...it, price: data.price, isFree: data.isFree } : it)));
      onToast(`Price updated to ${newPrice > 0 ? `₹${newPrice}` : 'Free'}.`);
    } catch (err) {
      onError('Failed to update price.');
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      const endpoint = contentKind === 'video' ? `/videos/${item._id}` : `/notes/${item._id}`;
      await api.delete(endpoint);
      setItems((prev) => prev.filter((it) => it._id !== item._id));
      onToast(`Deleted "${item.title}".`);
    } catch (err) {
      onError('Failed to delete item.');
    }
  };

  const previewUrl = selectedSubject
    ? `/courses/results?${new URLSearchParams({
        course: selectedCourseName,
        year: getYearParam(selectedLevel, selectedCourse),
        material: contentKind === 'video' ? 'Video Lectures' : (materialSection === 'pyqs' ? 'PYQs' : materialSection === 'quantum' ? 'Quantum' : materialSection === 'syllabus' ? 'Syllabus' : 'Notes'),
        branch: selectedBranch,
        semester: String(selectedLevel),
        subjectId: selectedSubject._id,
        subjectName: selectedSubject.name
      }).toString()}`
    : `/courses?category=${category}${selectedCourseName ? `&course=${encodeURIComponent(selectedCourseName)}` : ''}`;

  return (
    <div className="space-y-6">

      {/* STEP 1: Select Board / Course / Class or Semester / Branch */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">1</span>
            <div>
              <h2 className="text-base font-bold text-dark-text">Select Where You Want to Add Content</h2>
              <p className="text-xs text-dark-muted">Pick Category, Board/Course, Class/Semester, and Branch/Stream.</p>
            </div>
          </div>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
          >
            Preview on Site <ExternalLink size={13} />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-text mb-1.5">Category</label>
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="school">School (Class 1–12)</option>
              <option value="college">College & University</option>
              <option value="competitive">Competitive Exams</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-dark-text mb-1.5">
              {isSchool ? 'School Board' : category === 'competitive' ? 'Exam Name' : 'Degree / Course'}
            </label>
            <select
              className="input-field"
              value={selectedCourseName}
              onChange={(e) => {
                setSelectedCourseName(e.target.value);
                setSelectedLevel(1);
              }}
            >
              {filteredCourses.map((c) => (
                <option key={c._id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {!isSchool && (
            <div>
              <label className="block text-xs font-semibold text-dark-text mb-1.5 flex items-center justify-between">
                <span>Branch / Specialization</span>
                {selectedCourse && (
                  <button
                    type="button"
                    onClick={async () => {
                      const b = window.prompt(`Add new branch/stream to ${selectedCourse.name}:`);
                      if (!b || !b.trim()) return;
                      try {
                        await api.post(`/courses/${selectedCourse._id}/branches`, { branch: b.trim() });
                        selectedCourse.branches.push(b.trim());
                        setSelectedBranch(b.trim());
                        onToast(`Added branch "${b.trim()}" to ${selectedCourse.name}.`);
                      } catch (err) {
                        onError(err.response?.data?.message || 'Failed to add branch.');
                      }
                    }}
                    className="text-[10px] font-semibold text-primary hover:underline"
                  >
                    + Add Branch
                  </button>
                )}
              </label>
              <select
                className="input-field"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
              >
                {branchOptions.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-dark-text mb-1.5">
              {selectedCourse?.levelLabel || 'Class / Semester'}
            </label>
            <select
              className="input-field"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(Number(e.target.value))}
            >
              {levelOptions.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {getLevelOptionLabel(lvl, selectedCourse)}
                </option>
              ))}
            </select>
          </div>

          {isSchool && (
            <div>
              <label className="block text-xs font-semibold text-dark-text mb-1.5">Stream</label>
              <select
                className="input-field"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                disabled={selectedLevel <= 10}
              >
                {branchOptions.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              {selectedLevel <= 10 && (
                <p className="text-[11px] text-dark-muted mt-1">Auto-set for Classes 1–10</p>
              )}
            </div>
          )}
        </div>

        {/* Live Student Path Bar */}
        <div className="bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-dark-muted font-medium mr-1">Student Path:</span>
          <span className="font-semibold text-dark-text">{selectedCourseName || '—'}</span>
          {!isSchool && (
            <>
              <ChevronRight size={13} className="text-dark-muted" />
              <span className="font-semibold text-dark-text">{selectedBranch}</span>
            </>
          )}
          <ChevronRight size={13} className="text-dark-muted" />
          <span className="font-semibold text-dark-text">{getLevelOptionLabel(selectedLevel, selectedCourse)}</span>
          {isSchool && (
            <>
              <ChevronRight size={13} className="text-dark-muted" />
              <span className="font-semibold text-dark-text">{selectedBranch}</span>
            </>
          )}
          {selectedSubject && (
            <>
              <ChevronRight size={13} className="text-dark-muted" />
              <span className="font-semibold text-primary">{selectedSubject.name}</span>
            </>
          )}
          {selectedFolder && (
            <>
              <ChevronRight size={13} className="text-dark-muted" />
              <span className="font-semibold text-primary">{selectedFolder.name}</span>
            </>
          )}
        </div>
      </div>

      {/* STEP 2: Subjects */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">2</span>
          <div>
            <h2 className="text-base font-bold text-dark-text">Select or Add Subject</h2>
            <p className="text-xs text-dark-muted">
              Subjects inside <strong>{selectedCourseName}</strong> • <strong>{getLevelOptionLabel(selectedLevel, selectedCourse)}</strong> • <strong>{selectedBranch}</strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSubject} className="flex flex-col sm:flex-row gap-2.5">
          <input
            className="input-field flex-1 max-w-md"
            placeholder={isSchool ? 'Type subject name (e.g. Physics, Mathematics, English)...' : 'Type subject name (e.g. Data Structures, DBMS, Accounting)...'}
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            required
          />
          <button type="submit" disabled={creatingSubject} className="btn-primary text-sm inline-flex items-center justify-center gap-1.5 px-5">
            <Plus size={16} />
            {creatingSubject ? 'Adding...' : 'Add Subject'}
          </button>
        </form>

        {loadingSubjects ? (
          <p className="text-xs text-dark-muted py-4">Loading subjects...</p>
        ) : subjects.length === 0 ? (
          <div className="bg-dark-bg border border-dark-border border-dashed rounded-lg p-6 text-center text-sm text-dark-muted">
            No subjects yet for this selection. Type a name above and click <strong>Add Subject</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subjects.map((subj) => {
              const active = selectedSubject?._id === subj._id;
              return (
                <button
                  key={subj._id}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    active ? 'border-primary bg-primary/10' : 'border-dark-border bg-dark-bg hover:border-primary/50'
                  }`}
                >
                  <BookOpen size={18} className={active ? 'text-primary shrink-0' : 'text-dark-muted shrink-0'} />
                  <span className={`font-semibold text-sm flex-1 truncate ${active ? 'text-primary' : 'text-dark-text'}`}>
                    {subj.name}
                  </span>
                  {active && <CheckCircle2 size={16} className="text-primary shrink-0" />}
                  <span
                    onClick={(e) => handleDeleteSubject(e, subj)}
                    className="p-1 text-dark-muted hover:text-red-500 rounded"
                    title="Delete subject"
                  >
                    <Trash2 size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* STEP 3: Folders (Unit / Chapter) */}
      {selectedSubject && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">3</span>
            <div>
              <h2 className="text-base font-bold text-dark-text">Select or Create Folder (Unit / Chapter)</h2>
              <p className="text-xs text-dark-muted">
                Organize <strong>{selectedSubject.name}</strong> into folders so students can browse cleanly.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateFolder} className="flex flex-col sm:flex-row gap-2.5">
            <input
              className="input-field flex-1 max-w-md"
              placeholder={isSchool ? 'e.g. Chapter 1: Real Numbers' : 'e.g. Unit 1: Introduction'}
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              required
            />
            <button type="submit" disabled={creatingFolder} className="btn-primary text-sm inline-flex items-center justify-center gap-1.5 px-5">
              <Plus size={16} />
              {creatingFolder ? 'Creating...' : 'Create Folder'}
            </button>
          </form>

          {loadingFolders ? (
            <p className="text-xs text-dark-muted py-4">Loading folders...</p>
          ) : folders.length === 0 ? (
            <div className="bg-dark-bg border border-dark-border border-dashed rounded-lg p-6 text-center text-sm text-dark-muted">
              No folders yet inside <strong>{selectedSubject.name}</strong>. Create your first folder above (e.g. <code>Unit 1</code> or <code>Chapter 1</code>).
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {folders.map((folder) => {
                const active = selectedFolder?._id === folder._id;
                return (
                  <button
                    key={folder._id}
                    type="button"
                    onClick={() => setSelectedFolder(folder)}
                    className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                      active ? 'border-primary bg-primary/10' : 'border-dark-border bg-dark-bg hover:border-primary/50'
                    }`}
                  >
                    <FolderOpen size={18} className={active ? 'text-primary shrink-0' : 'text-dark-muted shrink-0'} />
                    <span className={`font-semibold text-sm flex-1 truncate ${active ? 'text-primary' : 'text-dark-text'}`}>
                      {folder.name}
                    </span>
                    {active && <CheckCircle2 size={16} className="text-primary shrink-0" />}
                    <span
                      onClick={(e) => handleDeleteFolder(e, folder)}
                      className="p-1 text-dark-muted hover:text-red-500 rounded"
                      title="Delete folder"
                    >
                      <Trash2 size={14} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STEP 4: Upload & Manage Content */}
      {selectedSubject && selectedFolder && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">4</span>
              <div>
                <h2 className="text-base font-bold text-dark-text">Upload Content to "{selectedFolder.name}"</h2>
                <p className="text-xs text-dark-muted">
                  Inside <strong>{selectedSubject.name}</strong> ({selectedCourseName} • {getLevelOptionLabel(selectedLevel, selectedCourse)})
                </p>
              </div>
            </div>

            <div className="flex p-1 bg-dark-bg border border-dark-border rounded-lg">
              <button
                type="button"
                onClick={() => setContentKind('note')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${contentKind === 'note' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}
              >
                <FileText size={14} /> Notes / PDF / PYQ
              </button>
              <button
                type="button"
                onClick={() => setContentKind('video')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${contentKind === 'video' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}
              >
                <Video size={14} /> Video Lecture
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upload Form */}
            <form onSubmit={handleUpload} className="bg-dark-bg border border-dark-border rounded-xl p-5 space-y-4">
              {contentKind === 'note' && (
                <div>
                  <label className="block text-xs font-semibold text-dark-text mb-1.5">Material Section</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'notes', label: 'Notes' },
                      { id: 'pyqs', label: 'PYQs' },
                      { id: 'quantum', label: 'Quantum' },
                      { id: 'syllabus', label: 'Syllabus' },
                    ].map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setMaterialSection(sec.id)}
                        className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          materialSection === sec.id
                            ? 'bg-primary text-white border-primary'
                            : 'bg-dark-card border-dark-border text-dark-muted hover:text-dark-text'
                        }`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-dark-text mb-1.5">Title</label>
                <input
                  className="input-field"
                  placeholder={contentKind === 'video' ? 'e.g. Lecture 1: Electrostatics Basics' : 'e.g. Complete Notes PDF — With Solved Examples'}
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              {contentKind === 'note' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Format</label>
                      <select className="input-field" value={noteType} onChange={(e) => setNoteType(e.target.value)}>
                        <option value="pdf">PDF Upload</option>
                        <option value="text">Text Note</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5 flex items-center justify-between">
                        <span>Price (₹ INR)</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${Number(form.price) > 0 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'}`}>
                          {Number(form.price) > 0 ? `PAID ₹${form.price}` : 'FREE'}
                        </span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="input-field"
                        placeholder="0 for Free"
                        value={form.price}
                        onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                      />
                    </div>
                  </div>

                  {Number(form.price) > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Short Preview (Shown Before Buying)</label>
                      <input
                        className="input-field"
                        placeholder="e.g. 42 pages handwritten notes with important questions"
                        value={form.previewText}
                        onChange={(e) => setForm((p) => ({ ...p, previewText: e.target.value }))}
                      />
                    </div>
                  )}

                  {noteType === 'pdf' ? (
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Choose PDF File</label>
                      <input
                        id="acm-file-input"
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setFile(e.target.files[0])}
                        className="input-field py-2 text-xs file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-primary file:text-white file:text-xs"
                        required
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Note Text Content</label>
                      <textarea
                        rows="4"
                        className="input-field resize-none"
                        placeholder="Write or paste note content..."
                        value={form.content}
                        onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                        required
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-dark-text mb-1.5">Video Source</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setVideoType('url')} className={`py-2 rounded-lg text-xs font-semibold border ${videoType === 'url' ? 'bg-primary text-white border-primary' : 'bg-dark-card border-dark-border text-dark-muted'}`}>YouTube / Link</button>
                      <button type="button" onClick={() => setVideoType('file')} className={`py-2 rounded-lg text-xs font-semibold border ${videoType === 'file' ? 'bg-primary text-white border-primary' : 'bg-dark-card border-dark-border text-dark-muted'}`}>Upload Video File</button>
                    </div>
                  </div>
                  {videoType === 'url' ? (
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Video URL</label>
                      <input type="url" className="input-field" placeholder="https://youtube.com/watch?v=..." value={form.url} onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))} required />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-dark-text mb-1.5">Video File (MP4/WebM)</label>
                      <input id="acm-file-input" type="file" accept="video/mp4,video/webm,video/ogg" onChange={(e) => setFile(e.target.files[0])} className="input-field py-2 text-xs" required />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-dark-text mb-1.5">Description (optional)</label>
                    <textarea rows="2" className="input-field resize-none" placeholder="Short summary of this lecture" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                </>
              )}

              <button type="submit" disabled={uploading} className="btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2">
                <Upload size={15} />
                {uploading ? 'Uploading...' : contentKind === 'video' ? 'Upload Video Lecture' : `Upload to ${materialSection.toUpperCase()}`}
              </button>
            </form>

            {/* Existing Items in This Folder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-dark-text">
                  Existing {contentKind === 'video' ? 'Videos' : materialSection.toUpperCase()} ({items.length})
                </h3>
              </div>

              {loadingItems ? (
                <p className="text-xs text-dark-muted py-6">Loading items...</p>
              ) : items.length === 0 ? (
                <div className="bg-dark-bg border border-dark-border border-dashed rounded-xl p-8 text-center text-xs text-dark-muted">
                  No {contentKind === 'video' ? 'videos' : materialSection} uploaded in <strong>{selectedFolder.name}</strong> yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {items.map((item) => {
                    const fileUrl = item.fileUrl ? (item.fileUrl.startsWith('http') ? item.fileUrl : `${getBackendUrl()}${item.fileUrl}`) : '';
                    return (
                      <div key={item._id} className="bg-dark-bg border border-dark-border rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-dark-text truncate">{item.title}</p>
                            <p className="text-[11px] text-dark-muted uppercase">
                              {contentKind === 'video' ? (item.youtubeUrl ? 'YouTube' : 'Video File') : (item.type === 'pdf' ? 'PDF Document' : 'Text Note')}
                            </p>
                          </div>
                          <button onClick={() => handleDeleteItem(item)} className="p-1.5 text-dark-muted hover:text-red-500 rounded">
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {contentKind === 'note' && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-dark-border">
                            <div className="flex items-center gap-1">
                              <IndianRupee size={12} className="text-dark-muted" />
                              <input
                                type="number"
                                min="0"
                                className="input-field py-1 px-2 w-20 text-xs"
                                value={priceEdits[item._id] !== undefined ? priceEdits[item._id] : (item.price || 0)}
                                onChange={(e) => setPriceEdits((p) => ({ ...p, [item._id]: e.target.value }))}
                              />
                              <button type="button" onClick={() => handleSavePrice(item._id)} className="btn-secondary py-1 px-2 text-[11px]">Save</button>
                            </div>
                            {item.type === 'pdf' && fileUrl && (
                              <a
                                href={`/view-pdf?url=${encodeURIComponent(fileUrl)}&title=${encodeURIComponent(item.title)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-secondary py-1 px-2 text-[11px] inline-flex items-center gap-1 ml-auto"
                              >
                                <Eye size={12} /> Open
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContentManager;
