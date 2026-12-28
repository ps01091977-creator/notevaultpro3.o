import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, GraduationCap, School, BookOpen, FileText, Video, ArrowRight, Sparkles, Lock } from 'lucide-react';
import api from '../api/axios';

const GlobalSearch = () => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click closes dropdown
  useEffect(() => {
    const onClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Debounced live search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/search?q=${encodeURIComponent(trimmed)}&limit=4`);
        setResults(data);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const goCourse = (c) => {
    setOpen(false);
    setQuery('');
    const p = new URLSearchParams({ category: c.category || 'college', course: c.name });
    if (c.stream && c.category !== 'school') p.set('stream', c.stream);
    navigate(`/courses?${p.toString()}`);
  };

  const goSubject = (s) => {
    setOpen(false);
    setQuery('');
    const p = new URLSearchParams({
      course: s.course || 'B.Tech',
      branch: s.department || 'General',
      semester: String(s.semester || 1),
      subjectId: s._id,
      subjectName: s.name,
      material: 'Notes'
    });
    navigate(`/courses/results?${p.toString()}`);
  };

  const goSearch = (term) => {
    setOpen(false);
    setQuery('');
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-sm lg:max-w-md hidden sm:block">
      <form onSubmit={handleSubmit} className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search boards, courses, notes..."
          className="w-full bg-dark-bg border border-dark-border rounded-lg pl-9 pr-14 py-1.5 text-sm text-dark-text placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
        />
        {query ? (
          <button
            type="button"
            onClick={() => { setQuery(''); setResults(null); inputRef.current?.focus(); }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dark-muted hover:text-dark-text"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        ) : (
          <kbd className="hidden lg:inline-flex items-center absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-medium text-dark-muted bg-dark-card border border-dark-border rounded">
            Ctrl K
          </kbd>
        )}
      </form>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 bg-dark-card border border-dark-border rounded-xl shadow-xl overflow-hidden z-[200] max-h-[440px] flex flex-col">
          {loading ? (
            <div className="p-5 text-center text-xs text-dark-muted">Searching...</div>
          ) : results ? (
            <div className="overflow-y-auto divide-y divide-dark-border">
              {results.showingRelated && (
                <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-1.5">
                  <Sparkles size={13} className="shrink-0" />
                  <span>No exact match — showing <strong>related</strong> results</span>
                </div>
              )}

              {results.courses?.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-dark-muted">
                    Boards & Courses
                  </p>
                  {results.courses.map((c) => (
                    <button
                      key={c._id}
                      onClick={() => goCourse(c)}
                      className="w-full px-2.5 py-2 rounded-lg hover:bg-dark-cardHover flex items-center gap-2.5 text-left transition-colors"
                    >
                      {c.category === 'school' ? (
                        <School size={15} className="text-primary shrink-0" />
                      ) : (
                        <GraduationCap size={15} className="text-primary shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-dark-text truncate">{c.name}</p>
                        <p className="text-[11px] text-dark-muted truncate">{c.stream} • {c.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.subjects?.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-dark-muted">
                    Subjects
                  </p>
                  {results.subjects.map((s) => (
                    <button
                      key={s._id}
                      onClick={() => goSubject(s)}
                      className="w-full px-2.5 py-2 rounded-lg hover:bg-dark-cardHover flex items-center gap-2.5 text-left transition-colors"
                    >
                      <BookOpen size={15} className="text-accent shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-dark-text truncate">{s.name}</p>
                        <p className="text-[11px] text-dark-muted truncate">{s.course} • {s.department}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.notes?.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-dark-muted">
                    Notes & PDFs
                  </p>
                  {results.notes.map((n) => (
                    <button
                      key={n._id}
                      onClick={() => goSearch(n.title)}
                      className="w-full px-2.5 py-2 rounded-lg hover:bg-dark-cardHover flex items-center gap-2.5 text-left transition-colors"
                    >
                      {n.isLocked ? (
                        <Lock size={14} className="text-amber-500 shrink-0" />
                      ) : (
                        <FileText size={15} className="text-primary shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-dark-text truncate">{n.title}</p>
                        <p className="text-[11px] text-dark-muted truncate">
                          {n.subject?.course || 'General'} • {n.price > 0 ? `₹${n.price}` : 'Free'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.videos?.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-dark-muted">
                    Video Lectures
                  </p>
                  {results.videos.map((v) => (
                    <button
                      key={v._id}
                      onClick={() => goSearch(v.title)}
                      className="w-full px-2.5 py-2 rounded-lg hover:bg-dark-cardHover flex items-center gap-2.5 text-left transition-colors"
                    >
                      <Video size={15} className="text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-dark-text truncate">{v.title}</p>
                        <p className="text-[11px] text-dark-muted truncate">{v.subject?.name || 'Lecture'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={handleSubmit}
                className="w-full px-4 py-2.5 bg-dark-bg hover:bg-dark-cardHover text-xs font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors"
              >
                View all results for "{query.trim()}" <ArrowRight size={14} />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
