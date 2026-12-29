import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, LayoutDashboard, GraduationCap, BookOpen, FileText,
  ShoppingBag, Users, Settings, Inbox, Plus, Trash2, Search,
  IndianRupee, CheckCircle2, Mail, Save, LogOut, X
} from 'lucide-react';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import AdminContentManager from '../components/AdminContentManager';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'content', label: 'Manage Content', icon: BookOpen },
  { id: 'courses', label: 'Boards & Courses', icon: GraduationCap },
  { id: 'notes', label: 'All Notes & Pricing', icon: FileText },
  { id: 'sales', label: 'Sales & Orders', icon: ShoppingBag },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'settings', label: 'Site Settings', icon: Settings },
];

const AdminPanel = () => {
  const { user, login, logout, isLoading: authLoading } = useAuthStore();
  const { settings, updateSettings, fetchSettings } = useSettingsStore();
  const navigate = useNavigate();

  // Admin login gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Panel state
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [overview, setOverview] = useState(null);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [salesData, setSalesData] = useState({ orders: [], totalRevenue: 0, totalOrders: 0 });
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [contentTarget, setContentTarget] = useState(null);

  // Forms
  const [courseForm, setCourseForm] = useState({
    name: '', category: 'college', stream: '', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branchesText: 'General'
  });
  const [subjectForm, setSubjectForm] = useState({ name: '', course: '', department: 'General', semester: 1 });
  const [notePriceEdits, setNotePriceEdits] = useState({});
  const [settingsForm, setSettingsForm] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Note Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({ title: '', subject: '', folder: '', newFolderName: '', section: 'notes', type: 'pdf', price: 0, previewText: '', content: '' });
  const [subjectFolders, setSubjectFolders] = useState([]);
  const [noteFile, setNoteFile] = useState(null);
  const [uploadingNote, setUploadingNote] = useState(false);

  const isAdmin = user?.role === 'admin';

  const notify = (msg) => {
    setErrorMsg('');
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const showError = (msg) => {
    setToast('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5000);
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const data = await login(loginEmail.trim(), loginPassword);
      if (data.role !== 'admin') {
        logout();
        setLoginError('This account is a student account, not an admin account.');
        return;
      }
      setLoginPassword('');
    } catch (err) {
      setLoginError(err?.response?.data?.message || 'Invalid email or password.');
    }
  };

  const loadTabData = async (targetTab = tab) => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      if (targetTab === 'overview') {
        const { data } = await api.get('/admin/overview');
        setOverview(data);
      } else if (targetTab === 'content') {
        const { data } = await api.get('/courses');
        setCourses(data);
      } else if (targetTab === 'courses') {
        const { data } = await api.get('/courses');
        setCourses(data);
      } else if (targetTab === 'subjects') {
        const [subRes, cRes] = await Promise.all([api.get('/subjects'), api.get('/courses')]);
        setSubjects(subRes.data);
        setCourses(cRes.data);
      } else if (targetTab === 'notes') {
        const [nRes, sRes] = await Promise.all([api.get('/notes'), api.get('/subjects')]);
        setNotes(nRes.data);
        setSubjects(sRes.data);
      } else if (targetTab === 'sales') {
        const { data } = await api.get('/payments/admin/orders');
        setSalesData(data);
      } else if (targetTab === 'users') {
        const { data } = await api.get('/admin/users');
        setUsers(data);
      } else if (targetTab === 'settings') {
        await fetchSettings();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      setSearchTerm('');
      loadTabData(tab);
    }
  }, [tab, isAdmin]);

  useEffect(() => {
    if (settings && !settingsForm) {
      setSettingsForm({
        siteName: settings.siteName || 'NoteVault Pro',
        heroTitle: settings.heroTitle || '',
        heroSubtitle: settings.heroSubtitle || '',
        supportEmail: settings.supportEmail || '',
        developerName: settings.developerName || '',
        contactPhone: settings.contactPhone || '',
        contactAddress: settings.contactAddress || '',
        socialLinks: {
          instagram: settings.socialLinks?.instagram || '',
          linkedin: settings.socialLinks?.linkedin || '',
          youtube: settings.socialLinks?.youtube || '',
          github: settings.socialLinks?.github || '',
        }
      });
    }
  }, [settings, settingsForm]);

  const filteredCourses = useMemo(() => {
    if (!searchTerm.trim()) return courses;
    const q = searchTerm.toLowerCase();
    return courses.filter((c) => c.name.toLowerCase().includes(q) || (c.stream || '').toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q));
  }, [courses, searchTerm]);

  const filteredSubjects = useMemo(() => {
    if (!searchTerm.trim()) return subjects;
    const q = searchTerm.toLowerCase();
    return subjects.filter((s) => s.name.toLowerCase().includes(q) || (s.course || '').toLowerCase().includes(q) || (s.department || '').toLowerCase().includes(q));
  }, [subjects, searchTerm]);

  const filteredNotes = useMemo(() => {
    if (!searchTerm.trim()) return notes;
    const q = searchTerm.toLowerCase();
    return notes.filter((n) => n.title.toLowerCase().includes(q) || (n.subject?.name || '').toLowerCase().includes(q) || (n.subject?.course || '').toLowerCase().includes(q));
  }, [notes, searchTerm]);

  const filteredUsers = useMemo(() => {
    if (!searchTerm.trim()) return users;
    const q = searchTerm.toLowerCase();
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, searchTerm]);

  // ---------------- Admin Sign In Gate ----------------
  if (!isAdmin) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-dark-card border border-dark-border rounded-2xl shadow-sm p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
              <ShieldCheck size={26} />
            </div>
            <h1 className="text-2xl font-bold text-dark-text">Admin Panel Login</h1>
            <p className="text-sm text-dark-muted mt-1">
              Sign in with your administrator account to manage courses, notes, sales & settings.
            </p>
          </div>

          {user && user.role !== 'admin' && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 text-xs">
              Currently signed in as student (<strong>{user.email}</strong>). Sign in below with an admin account to continue.
            </div>
          )}

          {loginError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 text-xs font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Admin Email</label>
              <input
                type="email"
                required
                className="input-field"
                placeholder="admin@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Password</label>
              <input
                type="password"
                required
                className="input-field"
                placeholder="Enter password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={authLoading} className="btn-primary w-full py-2.5 text-sm">
              {authLoading ? 'Signing In...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <p className="text-center text-xs text-dark-muted mt-6">
            Student? <Link to="/login" className="text-primary hover:underline font-medium">Go to Student Login</Link>
          </p>
        </div>
      </div>
    );
  }

  // ---------------- Handlers ----------------
  const handleAddCourse = async (e) => {
    e.preventDefault();
    try {
      const branches = courseForm.branchesText.split(',').map((b) => b.trim()).filter(Boolean);
      const { data } = await api.post('/courses', {
        name: courseForm.name.trim(),
        category: courseForm.category,
        stream: courseForm.stream.trim() || (courseForm.category === 'school' ? 'School Boards' : 'General'),
        levelLabel: courseForm.levelLabel,
        durationYears: Number(courseForm.durationYears),
        maxSemesters: Number(courseForm.maxSemesters),
        branches: branches.length ? branches : ['General']
      });
      setCourses((p) => [data, ...p]);
      setCourseForm({ name: '', category: 'college', stream: '', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branchesText: 'General' });
      notify(`Added "${data.name}" successfully.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add board/course.');
    }
  };

  const handleDeleteCourse = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await api.delete(`/courses/${id}`);
      setCourses((p) => p.filter((c) => c._id !== id));
      notify(`Deleted "${name}".`);
    } catch (err) {
      showError(err.response?.data?.message || 'Delete failed.');
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/subjects', {
        ...subjectForm,
        semester: Number(subjectForm.semester) || 1
      });
      setSubjects((p) => [data, ...p]);
      setSubjectForm((p) => ({ ...p, name: '' }));
      notify(`Subject "${data.name}" created.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to create subject.');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Delete this subject?')) return;
    try {
      await api.delete(`/subjects/${id}`);
      setSubjects((p) => p.filter((s) => s._id !== id));
      notify('Subject removed.');
    } catch (err) {
      showError('Failed to delete subject.');
    }
  };

  const handleSaveNotePrice = async (noteId) => {
    const newPrice = Math.max(0, Number(notePriceEdits[noteId] ?? 0));
    try {
      const { data } = await api.put(`/notes/${noteId}`, { price: newPrice });
      setNotes((p) => p.map((n) => (n._id === noteId ? { ...n, price: data.price, isFree: data.isFree } : n)));
      notify(`Updated price to ${newPrice > 0 ? `₹${newPrice}` : 'Free'}.`);
    } catch (err) {
      showError('Failed to update price.');
    }
  };

  useEffect(() => {
    if (!noteForm.subject) {
      setSubjectFolders([]);
      return;
    }
    api.get(`/folders?subject=${noteForm.subject}`)
      .then(({ data }) => setSubjectFolders(data || []))
      .catch(() => setSubjectFolders([]));
  }, [noteForm.subject]);

  const selectedCourseObj = useMemo(
    () => courses.find((c) => c.name === subjectForm.course) || null,
    [courses, subjectForm.course]
  );

  const openSubjectsForCourse = (courseObj) => {
    setContentTarget({ category: courseObj.category || 'college', name: courseObj.name, ts: Date.now() });
    setTab('content');
  };

  const openUploadForSubject = async (subjectObj) => {
    if (notes.length === 0) {
      try {
        const [nRes, sRes] = await Promise.all([api.get('/notes'), api.get('/subjects')]);
        setNotes(nRes.data);
        setSubjects(sRes.data);
      } catch (e) {}
    }
    setNoteForm({
      title: '',
      subject: subjectObj._id,
      folder: '',
      newFolderName: '',
      section: 'notes',
      type: 'pdf',
      price: 0,
      previewText: '',
      content: ''
    });
    setUploadOpen(true);
  };

  const handleUploadNote = async (e) => {
    e.preventDefault();
    if (noteForm.type === 'pdf' && !noteFile) {
      showError('Please choose a PDF file.');
      return;
    }
    try {
      setUploadingNote(true);
      let folderId = noteForm.folder || undefined;
      if (noteForm.newFolderName.trim()) {
        const fRes = await api.post('/folders', {
          name: noteForm.newFolderName.trim(),
          subject: noteForm.subject
        });
        folderId = fRes.data._id;
      }
      let fileUrl = '';
      if (noteForm.type === 'pdf' && noteFile) {
        const fd = new FormData();
        fd.append('file', noteFile);
        const up = await api.post('/notes/upload-pdf', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        fileUrl = up.data.fileUrl;
      }
      const { data } = await api.post('/notes', {
        title: noteForm.title,
        subject: noteForm.subject,
        ...(folderId ? { folder: folderId } : {}),
        section: noteForm.section,
        type: noteForm.type,
        content: noteForm.content,
        previewText: noteForm.previewText,
        price: Math.max(0, Number(noteForm.price) || 0),
        fileUrl
      });
      setNotes((p) => [data, ...p]);
      setUploadOpen(false);
      setNoteForm({ title: '', subject: '', folder: '', newFolderName: '', section: 'notes', type: 'pdf', price: 0, previewText: '', content: '' });
      setNoteFile(null);
      notify(`Uploaded "${data.title}".`);
    } catch (err) {
      showError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploadingNote(false);
    }
  };

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await api.delete(`/notes/${id}`);
      setNotes((p) => p.filter((n) => n._id !== id));
      notify('Note deleted.');
    } catch (err) {
      showError('Failed to delete note.');
    }
  };

  const handleUpdateUser = async (id, patch) => {
    try {
      const { data } = await api.put(`/admin/users/${id}`, patch);
      setUsers((p) => p.map((u) => (u._id === id ? { ...u, ...data } : u)));
      notify(`Updated ${data.email}.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update user.');
    }
  };

  const handleDeleteUser = async (id, email) => {
    if (!window.confirm(`Delete user "${email}"?`)) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers((p) => p.filter((u) => u._id !== id));
      notify(`Deleted user ${email}.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const handleResendEmail = async (orderId) => {
    try {
      const { data } = await api.post(`/payments/resend-email/${orderId}`);
      notify(data.message || 'Email resent!');
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to resend email.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    const res = await updateSettings(settingsForm);
    setSavingSettings(false);
    if (res.success) notify('Site settings updated!');
    else showError(res.error || 'Failed to save settings.');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-text flex items-center gap-2.5">
            <ShieldCheck className="text-primary" size={26} />
            Admin Control Panel
          </h1>
          <p className="text-sm text-dark-muted mt-0.5">
            Signed in as <strong className="text-dark-text">{user.email}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/contact" className="btn-secondary text-sm py-2 px-3.5 inline-flex items-center gap-1.5">
            <Inbox size={16} /> Enquiries
          </Link>
          <button
            onClick={() => { logout(); navigate('/'); }}
            className="btn-secondary text-sm py-2 px-3.5 inline-flex items-center gap-1.5 text-red-600 dark:text-red-400"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto hide-scrollbar gap-2 border-b border-dark-border pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
              tab === t.id
                ? 'bg-primary text-white'
                : 'bg-dark-card border border-dark-border text-dark-muted hover:text-dark-text'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300 rounded-lg px-4 py-3 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 rounded-lg px-4 py-3 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : tab === 'overview' && overview ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', value: `₹${overview.totalRevenue}`, sub: `${overview.totalOrders} paid orders`, icon: IndianRupee },
              { label: 'Registered Users', value: overview.totalUsers, sub: `${overview.totalAdmins} admins`, icon: Users },
              { label: 'Boards & Courses', value: overview.totalCourses, sub: `${overview.schoolBoards} school • ${overview.collegeCourses} college`, icon: GraduationCap },
              { label: 'Notes Uploaded', value: overview.totalNotes, sub: `${overview.paidNotes} paid • ${overview.freeNotes} free`, icon: FileText },
              { label: 'Subjects', value: overview.totalSubjects, sub: 'Across all streams', icon: BookOpen },
              { label: 'Competitive Exams', value: overview.competitiveExams, sub: 'Active tracks', icon: ShieldCheck },
              { label: 'Unread Enquiries', value: overview.unreadEnquiries, sub: 'Contact messages', icon: Inbox },
              { label: 'Video Lectures', value: overview.totalVideos, sub: 'Uploaded videos', icon: LayoutDashboard },
            ].map((card) => (
              <div key={card.label} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-dark-muted">{card.label}</span>
                  <card.icon size={16} className="text-primary" />
                </div>
                <div className="text-2xl font-bold text-dark-text">{card.value}</div>
                <p className="text-[11px] text-dark-muted mt-1">{card.sub}</p>
              </div>
            ))}
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-dark-text mb-4">Quick Actions</h2>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setTab('content')} className="btn-primary text-sm">+ Add Subject, Folder & Upload Content</button>
              <button onClick={() => setTab('courses')} className="btn-secondary text-sm">+ Add Board / Course</button>
              <button onClick={() => setTab('notes')} className="btn-secondary text-sm">Edit All Note Prices</button>
              <button onClick={() => setTab('settings')} className="btn-secondary text-sm">Edit Home & Site Settings</button>
            </div>
          </div>
        </div>
      ) : tab === 'content' ? (
        <AdminContentManager
          courses={courses}
          initialTarget={contentTarget}
          onToast={notify}
          onError={showError}
          onStatsChange={() => api.get('/admin/overview').then((r) => setOverview(r.data)).catch(() => {})}
        />
      ) : tab === 'courses' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddCourse} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-dark-text">Add New Board / Course / Exam</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Board / Course Name</label>
                <input className="input-field" placeholder="e.g. Odisha Board or B.Sc AI" required value={courseForm.name} onChange={(e) => setCourseForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Category</label>
                <select className="input-field" value={courseForm.category} onChange={(e) => {
                  const cat = e.target.value;
                  setCourseForm((p) => ({ ...p, category: cat, levelLabel: cat === 'school' ? 'Class' : cat === 'competitive' ? 'Stage' : 'Semester', durationYears: cat === 'school' ? 12 : 3, maxSemesters: cat === 'school' ? 12 : 6, stream: cat === 'school' ? 'School Boards' : '' }));
                }}>
                  <option value="school">School Board</option>
                  <option value="college">College / University</option>
                  <option value="competitive">Competitive Exam</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Field / Stream Group</label>
                <input className="input-field" placeholder="e.g. Engineering, Science, School Boards" value={courseForm.stream} onChange={(e) => setCourseForm((p) => ({ ...p, stream: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Branches / Streams (comma separated)</label>
                <input className="input-field" placeholder="General, Science (PCM), Commerce" value={courseForm.branchesText} onChange={(e) => setCourseForm((p) => ({ ...p, branchesText: e.target.value }))} />
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Duration (Years) <span className="opacity-70">e.g. B.Tech = 4</span></label>
                <input type="number" min="1" max="12" className="input-field w-44" value={courseForm.durationYears} onChange={(e) => setCourseForm((p) => ({ ...p, durationYears: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">
                  Total {courseForm.levelLabel}s <span className="opacity-70">e.g. B.Tech = 8</span>
                </label>
                <input type="number" min="1" max="12" className="input-field w-48" value={courseForm.maxSemesters} onChange={(e) => setCourseForm((p) => ({ ...p, maxSemesters: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Level Label</label>
                <select className="input-field w-36" value={courseForm.levelLabel} onChange={(e) => setCourseForm((p) => ({ ...p, levelLabel: e.target.value }))}>
                  <option value="Class">Class</option>
                  <option value="Semester">Semester</option>
                  <option value="Year">Year</option>
                  <option value="Stage">Stage</option>
                </select>
              </div>
              <button type="submit" className="btn-primary text-sm inline-flex items-center gap-1.5 py-2.5"><Plus size={15} /> Add Board / Course</button>
            </div>
          </form>

          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
            <input className="input-field pl-9 py-2" placeholder="Search boards or courses..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border text-xs uppercase text-dark-muted">
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Stream</th>
                  <th className="p-3.5">Levels</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c._id} className="border-b border-dark-border">
                    <td className="p-3.5 font-semibold text-dark-text">{c.name}</td>
                    <td className="p-3.5 uppercase text-xs text-dark-muted">{c.category}</td>
                    <td className="p-3.5 text-dark-muted">{c.stream}</td>
                    <td className="p-3.5 text-dark-muted">{c.maxSemesters} {c.levelLabel}(s)</td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => openSubjectsForCourse(c)}
                        className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1"
                      >
                        <BookOpen size={13} /> + Subjects
                      </button>
                      <button onClick={() => handleDeleteCourse(c._id, c.name)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md align-middle"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'subjects' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddSubject} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-dark-text">Add Subject Inside a Board / Course</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Board / Course</label>
                <select
                  className="input-field"
                  required
                  value={subjectForm.course}
                  onChange={(e) => {
                    const name = e.target.value;
                    const found = courses.find((c) => c.name === name);
                    setSubjectForm((p) => ({
                      ...p,
                      course: name,
                      department: found?.branches?.[0] || 'General'
                    }));
                  }}
                >
                  <option value="">Select Board/Course</option>
                  {courses.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Branch / Stream</label>
                {selectedCourseObj?.branches?.length > 0 ? (
                  <select className="input-field" value={subjectForm.department} onChange={(e) => setSubjectForm((p) => ({ ...p, department: e.target.value }))}>
                    {selectedCourseObj.branches.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                ) : (
                  <input className="input-field" placeholder="e.g. CSE / General" value={subjectForm.department} onChange={(e) => setSubjectForm((p) => ({ ...p, department: e.target.value }))} />
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">{selectedCourseObj?.levelLabel || 'Class / Sem'} (1–{selectedCourseObj?.maxSemesters || 12})</label>
                <input type="number" min="1" max={selectedCourseObj?.maxSemesters || 12} className="input-field" value={subjectForm.semester} onChange={(e) => setSubjectForm((p) => ({ ...p, semester: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Subject Name</label>
                <input className="input-field" placeholder="e.g. Physics, DBMS" required value={subjectForm.name} onChange={(e) => setSubjectForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <button type="submit" className="btn-primary text-sm inline-flex items-center justify-center gap-1.5 py-2.5"><Plus size={15} /> Add Subject</button>
            </div>
          </form>

          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
            <input className="input-field pl-9 py-2" placeholder="Search subjects..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border text-xs uppercase text-dark-muted">
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Board / Course</th>
                  <th className="p-3.5">Branch / Stream</th>
                  <th className="p-3.5">Class / Sem</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((s) => (
                  <tr key={s._id} className="border-b border-dark-border">
                    <td className="p-3.5 font-semibold text-dark-text">{s.name}</td>
                    <td className="p-3.5 text-dark-muted">{s.course}</td>
                    <td className="p-3.5 text-dark-muted">{s.department}</td>
                    <td className="p-3.5 text-dark-muted">{s.semester}</td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => openUploadForSubject(s)}
                        className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1"
                      >
                        <Plus size={13} /> Upload Note
                      </button>
                      <button onClick={() => handleDeleteSubject(s._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md align-middle"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'notes' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
              <input className="input-field pl-9 py-2" placeholder="Search notes..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <button onClick={() => setUploadOpen(true)} className="btn-primary text-sm inline-flex items-center gap-1.5">
              <Plus size={16} /> Upload Note
            </button>
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border text-xs uppercase text-dark-muted">
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Section</th>
                  <th className="p-3.5">Price (₹)</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredNotes.map((n) => (
                  <tr key={n._id} className="border-b border-dark-border">
                    <td className="p-3.5 font-semibold text-dark-text">{n.title}</td>
                    <td className="p-3.5 text-dark-muted">{n.subject ? `${n.subject.course} — ${n.subject.name}` : 'General'}</td>
                    <td className="p-3.5 uppercase text-xs text-dark-muted">{n.section}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          className="input-field py-1 px-2 w-24 text-xs"
                          value={notePriceEdits[n._id] !== undefined ? notePriceEdits[n._id] : (n.price || 0)}
                          onChange={(e) => setNotePriceEdits((p) => ({ ...p, [n._id]: e.target.value }))}
                        />
                        <button onClick={() => handleSaveNotePrice(n._id)} className="btn-secondary py-1 px-2 text-xs">Save</button>
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <button onClick={() => handleDeleteNote(n._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
                {filteredNotes.length === 0 && (
                  <tr><td colSpan="5" className="p-8 text-center text-dark-muted">No notes uploaded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'sales' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm">
              <p className="text-xs text-dark-muted font-medium">Total Revenue</p>
              <h3 className="text-2xl font-bold text-dark-text">₹{salesData.totalRevenue}</h3>
            </div>
            <div className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm">
              <p className="text-xs text-dark-muted font-medium">Total Paid Orders</p>
              <h3 className="text-2xl font-bold text-dark-text">{salesData.totalOrders}</h3>
            </div>
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border text-xs uppercase text-dark-muted">
                  <th className="p-3.5">Buyer</th>
                  <th className="p-3.5">Note</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {salesData.orders.map((o) => (
                  <tr key={o._id} className="border-b border-dark-border">
                    <td className="p-3.5">
                      <div className="font-medium text-dark-text">{o.buyerName || o.user?.name || 'Student'}</div>
                      <div className="text-xs text-dark-muted">{o.buyerEmail}</div>
                    </td>
                    <td className="p-3.5 text-dark-text">{o.note?.title || 'Deleted Note'}</td>
                    <td className="p-3.5 font-semibold text-primary">₹{o.amount}</td>
                    <td className="p-3.5 text-xs">{o.emailSent ? 'Sent' : 'Pending'}</td>
                    <td className="p-3.5 text-right">
                      <button onClick={() => handleResendEmail(o._id)} className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1">
                        <Mail size={13} /> Resend
                      </button>
                    </td>
                  </tr>
                ))}
                {salesData.orders.length === 0 && (
                  <tr><td colSpan="5" className="p-8 text-center text-dark-muted">No sales recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'users' ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
            <input className="input-field pl-9 py-2" placeholder="Search users by name or email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border text-xs uppercase text-dark-muted">
                  <th className="p-3.5">User</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Verified</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="border-b border-dark-border">
                    <td className="p-3.5">
                      <div className="font-semibold text-dark-text">{u.name}</div>
                      <div className="text-xs text-dark-muted">{u.email}</div>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-dark-bg border border-dark-border text-dark-muted'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <button
                        onClick={() => handleUpdateUser(u._id, { isVerified: !u.isVerified })}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${u.isVerified ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'}`}
                      >
                        {u.isVerified ? 'Verified' : 'Unverified (Click to Verify)'}
                      </button>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      {u._id !== user._id && (
                        <>
                          <button
                            onClick={() => handleUpdateUser(u._id, { role: u.role === 'admin' ? 'user' : 'admin' })}
                            className="btn-secondary py-1 px-2.5 text-xs"
                          >
                            {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                          </button>
                          <button onClick={() => handleDeleteUser(u._id, u.email)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md">
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'settings' && settingsForm ? (
        <form onSubmit={handleSaveSettings} className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm space-y-5 max-w-3xl">
          <h2 className="text-lg font-bold text-dark-text">Website Content & Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Site Name</label>
              <input className="input-field" value={settingsForm.siteName} onChange={(e) => setSettingsForm((p) => ({ ...p, siteName: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Support Email</label>
              <input className="input-field" value={settingsForm.supportEmail} onChange={(e) => setSettingsForm((p) => ({ ...p, supportEmail: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-dark-text mb-1">Hero Title</label>
            <input className="input-field" value={settingsForm.heroTitle} onChange={(e) => setSettingsForm((p) => ({ ...p, heroTitle: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-dark-text mb-1">Hero Subtitle</label>
            <textarea rows="3" className="input-field resize-none" value={settingsForm.heroSubtitle} onChange={(e) => setSettingsForm((p) => ({ ...p, heroSubtitle: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Developer Name</label>
              <input className="input-field" value={settingsForm.developerName} onChange={(e) => setSettingsForm((p) => ({ ...p, developerName: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-text mb-1">Contact Phone</label>
              <input className="input-field" value={settingsForm.contactPhone} onChange={(e) => setSettingsForm((p) => ({ ...p, contactPhone: e.target.value }))} />
            </div>
          </div>
          <button type="submit" disabled={savingSettings} className="btn-primary text-sm inline-flex items-center gap-2">
            <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      ) : null}

      {/* Upload Note Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-[150] flex items-center justify-center px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dark-text">Upload Note (Free or Paid)</h3>
              <button onClick={() => setUploadOpen(false)} className="p-1 text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <form onSubmit={handleUploadNote} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-dark-muted mb-1">Note Title</label>
                <input className="input-field" placeholder="e.g. Unit 1 Complete Handwritten Notes" required value={noteForm.title} onChange={(e) => setNoteForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Subject</label>
                  <select className="input-field" required value={noteForm.subject} onChange={(e) => setNoteForm((p) => ({ ...p, subject: e.target.value, folder: '' }))}>
                    <option value="">Select Subject</option>
                    {subjects.map((s) => <option key={s._id} value={s._id}>{s.course} — {s.name} ({s.department})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Material Section</label>
                  <select className="input-field" value={noteForm.section} onChange={(e) => setNoteForm((p) => ({ ...p, section: e.target.value }))}>
                    <option value="notes">Notes</option>
                    <option value="pyqs">PYQs</option>
                    <option value="quantum">Quantum</option>
                    <option value="syllabus">Syllabus</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Select Existing Folder (Unit / Chapter)</label>
                  <select className="input-field" value={noteForm.folder} onChange={(e) => setNoteForm((p) => ({ ...p, folder: e.target.value }))}>
                    <option value="">No existing folder</option>
                    {subjectFolders.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Or Create New Folder</label>
                  <input className="input-field" placeholder="e.g. Unit 1 / Chapter 1" value={noteForm.newFolderName} onChange={(e) => setNoteForm((p) => ({ ...p, newFolderName: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Price (₹ INR, 0 = Free)</label>
                  <input type="number" min="0" className="input-field" value={noteForm.price} onChange={(e) => setNoteForm((p) => ({ ...p, price: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">File Type</label>
                  <select className="input-field" value={noteForm.type} onChange={(e) => setNoteForm((p) => ({ ...p, type: e.target.value }))}>
                    <option value="pdf">PDF Upload</option>
                    <option value="text">Text Note</option>
                  </select>
                </div>
              </div>
              {Number(noteForm.price) > 0 && (
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Preview Text (shown before purchase)</label>
                  <input className="input-field" placeholder="e.g. 40 pages clean handwritten notes + solved PYQs" value={noteForm.previewText} onChange={(e) => setNoteForm((p) => ({ ...p, previewText: e.target.value }))} />
                </div>
              )}
              {noteForm.type === 'pdf' ? (
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Upload PDF File</label>
                  <input type="file" accept=".pdf" required onChange={(e) => setNoteFile(e.target.files[0])} className="input-field py-2" />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-dark-muted mb-1">Note Content</label>
                  <textarea rows="4" required className="input-field resize-none" placeholder="Write note content..." value={noteForm.content} onChange={(e) => setNoteForm((p) => ({ ...p, content: e.target.value }))} />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setUploadOpen(false)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={uploadingNote} className="btn-primary text-sm">{uploadingNote ? 'Uploading...' : 'Upload Note'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
