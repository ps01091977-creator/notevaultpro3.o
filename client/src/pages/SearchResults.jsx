import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search, GraduationCap, School, BookOpen, FileText, Video,
  Sparkles, Lock, ShoppingCart, Eye, Download, ChevronRight, Bookmark
} from 'lucide-react';
import api, { getBackendUrl } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import PurchaseModal from '../components/PurchaseModal';

const POPULAR_TERMS = ['CBSE', 'ICSE', 'B.Tech', 'BCA', 'B.Com', 'B.Sc', 'MBA', 'NEET', 'JEE', 'UPSC', 'LLB', 'B.Pharm'];

const SearchResults = () => {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';

  const [input, setInput] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState('all'); // all | courses | subjects | notes | videos
  const [category, setCategory] = useState(initialCategory);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [purchaseNote, setPurchaseNote] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());

  useEffect(() => {
    setInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!user) return;
    api.get('/bookmarks')
      .then((res) => setSavedIds(new Set((res.data || []).map((n) => String(n._id)))))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!initialQuery.trim()) {
      setData(null);
      return;
    }

    const run = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ q: initialQuery.trim(), limit: '24' });
        if (category) params.set('category', category);
        const res = await api.get(`/search?${params.toString()}`);
        setData(res.data);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [initialQuery, category]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    const next = {};
    if (trimmed) next.q = trimmed;
    if (category) next.category = category;
    setSearchParams(next);
  };

  const handleQuickTerm = (term) => {
    setInput(term);
    setSearchParams({ q: term });
  };

  const handleBookmark = async (noteId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const { data: res } = await api.post(`/bookmarks/${noteId}`);
      setSavedIds(new Set(res.savedNotes));
    } catch (err) {
      console.error(err);
    }
  };

  const getFileUrl = (url = '') => (url.startsWith('http') ? url : `${getBackendUrl()}${url}`);

  const showCourses = activeTab === 'all' || activeTab === 'courses';
  const showSubjects = activeTab === 'all' || activeTab === 'subjects';
  const showNotes = activeTab === 'all' || activeTab === 'notes';
  const showVideos = activeTab === 'all' || activeTab === 'videos';

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Search Header */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-text">Search NoteVault Pro</h1>
          <p className="text-sm text-dark-muted mt-1">
            Find school boards, classes, college courses, subjects, notes, PYQs, or video lectures. Typos & short forms work too!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-muted" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Try: CBSE, BTech CSE, phsyics, DBMS, JEE, B.Com..."
              className="input-field pl-10 py-3 text-base"
            />
          </div>
          <button type="submit" className="btn-primary px-6 py-3 text-sm sm:text-base shrink-0">
            Search
          </button>
        </form>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-dark-muted font-medium mr-1">Filter:</span>
          {[
            { id: '', label: 'All Levels' },
            { id: 'school', label: 'School (1–12)' },
            { id: 'college', label: 'College' },
            { id: 'competitive', label: 'Competitive' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setCategory(f.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                category === f.id
                  ? 'bg-primary text-white border-primary'
                  : 'bg-dark-bg border-dark-border text-dark-muted hover:text-dark-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty state: Popular search suggestions */}
      {!initialQuery.trim() && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-dark-text uppercase tracking-wider">Popular Searches</h2>
          <div className="flex flex-wrap gap-2">
            {POPULAR_TERMS.map((term) => (
              <button
                key={term}
                onClick={() => handleQuickTerm(term)}
                className="px-3.5 py-2 rounded-lg bg-dark-bg border border-dark-border hover:border-primary hover:text-primary text-sm font-medium text-dark-text transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {initialQuery.trim() && (
        loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : data ? (
          <div className="space-y-6">
            {data.showingRelated && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 rounded-xl p-4 text-sm flex items-center gap-2.5">
                <Sparkles size={18} className="shrink-0" />
                <span>
                  No exact match found for <strong>"{data.query}"</strong>. Showing closest <strong>related results</strong> instead.
                </span>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-dark-border pb-3">
              {[
                { id: 'all', label: `All (${data.counts.total})` },
                { id: 'courses', label: `Boards & Courses (${data.counts.courses})` },
                { id: 'subjects', label: `Subjects (${data.counts.subjects})` },
                { id: 'notes', label: `Notes (${data.counts.notes})` },
                { id: 'videos', label: `Videos (${data.counts.videos})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === t.id
                      ? 'bg-primary text-white'
                      : 'bg-dark-card border border-dark-border text-dark-muted hover:text-dark-text'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Courses / Boards */}
            {showCourses && data.courses.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-dark-text">Boards, Courses & Exams</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.courses.map((c) => (
                    <button
                      key={c._id}
                      onClick={() => {
                        const p = new URLSearchParams({ category: c.category || 'college', course: c.name });
                        if (c.stream && c.category !== 'school') p.set('stream', c.stream);
                        navigate(`/courses?${p.toString()}`);
                      }}
                      className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-5 text-left shadow-sm transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          {c.category === 'school' ? <School size={20} /> : <GraduationCap size={20} />}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-base text-dark-text truncate">{c.name}</h3>
                          <p className="text-xs text-dark-muted mt-0.5">{c.stream}</p>
                          <div className="flex items-center gap-1.5 mt-2">
                            <span className="text-[11px] uppercase font-medium px-2 py-0.5 rounded bg-dark-bg border border-dark-border text-dark-muted">
                              {c.category}
                            </span>
                            {c.matchType !== 'exact' && (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300 font-medium">
                                Related
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={17} className="text-dark-muted shrink-0 mt-1" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Subjects */}
            {showSubjects && data.subjects.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-dark-text">Subjects</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.subjects.map((s) => (
                    <button
                      key={s._id}
                      onClick={() => {
                        const p = new URLSearchParams({
                          course: s.course || 'B.Tech',
                          branch: s.department || 'General',
                          semester: String(s.semester || 1),
                          subjectId: s._id,
                          subjectName: s.name,
                          material: 'Notes'
                        });
                        navigate(`/courses/results?${p.toString()}`);
                      }}
                      className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-5 text-left shadow-sm transition-colors flex items-center gap-3.5"
                    >
                      <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
                        <BookOpen size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-base text-dark-text truncate">{s.name}</h3>
                        <p className="text-xs text-dark-muted">{s.course} • {s.department} • Level {s.semester}</p>
                      </div>
                      <ChevronRight size={17} className="text-dark-muted shrink-0" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Notes */}
            {showNotes && data.notes.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-dark-text">Notes, PYQs & Study Material</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.notes.map((n) => {
                    const isLocked = Boolean(n.isLocked);
                    const price = Number(n.price || 0);
                    const isSaved = savedIds.has(String(n._id));
                    return (
                      <div key={n._id} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded text-xs font-semibold ${price > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                                {price > 0 ? `₹${price}` : 'Free'}
                              </span>
                              <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">
                                {n.section || 'notes'}
                              </span>
                            </div>
                            <button
                              onClick={() => handleBookmark(n._id)}
                              title={isSaved ? 'Remove bookmark' : 'Save note'}
                              className={`p-1.5 rounded-md transition-colors ${isSaved ? 'text-primary bg-primary/10' : 'text-dark-muted hover:text-primary'}`}
                            >
                              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          <h3 className="font-semibold text-base text-dark-text">{n.title}</h3>
                          <p className="text-xs text-dark-muted mt-0.5 mb-2">
                            {n.subject ? `${n.subject.course} • ${n.subject.name}` : 'General'}
                          </p>
                          <p className="text-xs text-dark-muted line-clamp-2">{n.content}</p>
                        </div>

                        <div className="pt-3 border-t border-dark-border flex gap-2">
                          {isLocked ? (
                            <button onClick={() => setPurchaseNote(n)} className="btn-primary w-full text-xs py-2 inline-flex items-center justify-center gap-1.5">
                              <Lock size={13} /> <ShoppingCart size={13} /> Buy Now • ₹{price}
                            </button>
                          ) : n.type === 'pdf' && n.fileUrl ? (
                            <>
                              <a
                                href={`/view-pdf?url=${encodeURIComponent(getFileUrl(n.fileUrl))}&title=${encodeURIComponent(n.title)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                              >
                                <Eye size={13} /> Open
                              </a>
                              <a href={getFileUrl(n.fileUrl)} download className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5">
                                <Download size={13} /> Download
                              </a>
                            </>
                          ) : (
                            <span className="text-xs text-dark-muted font-medium flex items-center gap-1">
                              <FileText size={13} /> Text Note
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Videos */}
            {showVideos && data.videos.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-dark-text">Video Lectures</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.videos.map((v) => (
                    <button
                      key={v._id}
                      onClick={() => {
                        if (v.subject?._id) {
                          const p = new URLSearchParams({
                            subjectId: v.subject._id,
                            subjectName: v.subject.name || 'Subject',
                            material: 'Video Lectures',
                            videoId: v._id,
                            ...(v.folder ? { folderId: v.folder } : {})
                          });
                          navigate(`/courses/results?${p.toString()}`);
                        }
                      }}
                      className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-5 text-left shadow-sm flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Video size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm text-dark-text truncate">{v.title}</h3>
                        <p className="text-xs text-dark-muted truncate">{v.subject?.name || 'Lecture'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : null
      )}

      {purchaseNote && (
        <PurchaseModal
          note={purchaseNote}
          onClose={() => setPurchaseNote(null)}
          onSuccess={(unlocked) => {
            setData((prev) =>
              prev
                ? { ...prev, notes: prev.notes.map((it) => (it._id === unlocked._id ? { ...it, ...unlocked } : it)) }
                : prev
            );
          }}
        />
      )}
    </div>
  );
};

export default SearchResults;
