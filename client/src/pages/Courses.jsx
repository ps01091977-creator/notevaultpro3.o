import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap, School, Trophy, FolderKanban, GitBranch,
  Layers, BookOpen, CheckCircle2, Plus, ChevronRight,
  ArrowLeft, Trash2, Search, X, Building2
} from 'lucide-react';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { smartFilter } from '../utils/fuzzySearch';

const materialTypes = ['Syllabus', 'PYQs', 'Notes', 'Quantum', 'Video Lectures'];

const CATEGORIES = [
  { id: 'school', label: 'School (Class 1–12)', desc: 'CBSE, ICSE, State Boards, NIOS, IB & IGCSE', icon: School },
  { id: 'college', label: 'College & University', desc: 'Engineering, IT, Science, Commerce, Arts, Medical, Law & more', icon: GraduationCap },
  { id: 'competitive', label: 'Competitive Exams', desc: 'JEE, NEET, CUET, GATE, CAT, UPSC, SSC & Banking', icon: Trophy },
];

const Courses = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [coursesList, setCoursesList] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // URL params
  const selectedCategoryParam = searchParams.get('category') || null;
  const selectedStream = searchParams.get('stream') || null;
  const selectedCourseName = searchParams.get('course') || null;
  const selectedCourse = coursesList.find((c) => c.name === selectedCourseName) || null;
  const selectedCategory = selectedCategoryParam || selectedCourse?.category || null;
  const selectedYear = searchParams.get('year') || null;
  const selectedMaterial = searchParams.get('material') || null;
  const selectedBranch = searchParams.get('branch') || null;
  const selectedSemester = searchParams.get('semester') ? Number(searchParams.get('semester')) : null;
  const subjectId = searchParams.get('subjectId') || null;
  const subjectName = searchParams.get('subjectName') || null;
  const selectedSubject = subjectId && subjectName ? { _id: subjectId, name: subjectName } : null;

  const isSchool = selectedCategory === 'school';

  // Subjects state
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [isCreatingSubject, setIsCreatingSubject] = useState(false);

  // Admin: Add new Board / Course modal state
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [newCourseForm, setNewCourseForm] = useState({
    name: '',
    category: 'college',
    stream: '',
    levelLabel: 'Semester',
    durationYears: 3,
    maxSemesters: 6,
    branchesText: 'General'
  });
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  const fetchCourses = async () => {
    try {
      setLoadingCourses(true);
      const { data } = await api.get('/courses');
      setCoursesList(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Streams within the selected category
  const availableStreams = useMemo(() => {
    if (!selectedCategory) return [];
    const filtered = coursesList.filter((c) => (c.category || 'college') === selectedCategory);
    return Array.from(new Set(filtered.map((c) => c.stream || 'General'))).sort();
  }, [coursesList, selectedCategory]);

  // Filtered courses/boards for current step (fuzzy + related matching)
  const { results: filteredCourses, showingRelated: showingRelatedCourses } = useMemo(() => {
    let list = coursesList;
    if (selectedCategory) {
      list = list.filter((c) => (c.category || 'college') === selectedCategory);
    }
    if (selectedStream && !isSchool) {
      list = list.filter((c) => (c.stream || 'General') === selectedStream);
    }
    if (!searchQuery.trim()) return { results: list, showingRelated: false };
    return smartFilter(list, searchQuery, (c) => [c.name, c.stream || '', c.description || '', ...(c.branches || [])]);
  }, [coursesList, selectedCategory, selectedStream, isSchool, searchQuery]);

  // School classes (1-12) or College years
  const schoolClasses = useMemo(() => {
    if (!selectedCourse || !isSchool) return [];
    return Array.from({ length: selectedCourse.maxSemesters || 12 }, (_, i) => i + 1);
  }, [selectedCourse, isSchool]);

  const courseYears = useMemo(() => {
    if (!selectedCourse || isSchool) return [];
    return Array.from({ length: selectedCourse.durationYears || 1 }, (_, i) => {
      const num = i + 1;
      const suffix = num === 1 ? 'st' : num === 2 ? 'nd' : num === 3 ? 'rd' : 'th';
      return `${num}${suffix} Year`;
    });
  }, [selectedCourse, isSchool]);

  const courseBranches = useMemo(() => {
    const raw = selectedCourse?.branches || ['General'];
    if (isSchool && selectedSemester && selectedSemester <= 10) {
      return ['General (Class 1-10)'];
    }
    if (isSchool && selectedSemester && selectedSemester >= 11) {
      return raw.filter((b) => !b.includes('1-10'));
    }
    return raw;
  }, [selectedCourse, isSchool, selectedSemester]);

  const courseSemesters = useMemo(() => {
    if (!selectedCourse || isSchool) return [];
    return Array.from({ length: selectedCourse.maxSemesters || 1 }, (_, i) => i + 1);
  }, [selectedCourse, isSchool]);

  // Adaptive step calculation:
  // School:  Category → Board → Class → Stream (11-12) → Material → Subject
  // College: Category → Field → Course (B.Tech) → Branch (CSE) → Semester (1..8) → Material → Subject
  const currentStep = useMemo(() => {
    if (!selectedCategory) return 'category';
    if (!isSchool && selectedCategory === 'college' && !selectedStream && !selectedCourse) return 'stream';
    if (!selectedCourse) return 'course';
    if (isSchool) {
      if (!selectedSemester) return 'class';
      if (selectedSemester >= 11 && !selectedBranch) return 'branch';
      if (!selectedMaterial) return 'material';
      return 'subject';
    }
    if (!selectedBranch) return 'branch';
    if (!selectedSemester) return 'semester';
    if (!selectedMaterial) return 'material';
    return 'subject';
  }, [selectedCategory, isSchool, selectedStream, selectedCourse, selectedBranch, selectedSemester, selectedMaterial]);

  const steps = useMemo(() => {
    if (isSchool) {
      return [
        { id: 'category', label: 'Category', icon: School },
        { id: 'course', label: 'Board', icon: Building2 },
        { id: 'class', label: 'Class', icon: Layers },
        ...(selectedSemester >= 11 ? [{ id: 'branch', label: 'Stream', icon: GitBranch }] : []),
        { id: 'material', label: 'Material', icon: FolderKanban },
        { id: 'subject', label: 'Subject', icon: BookOpen }
      ];
    }
    return [
      { id: 'category', label: 'Category', icon: GraduationCap },
      { id: 'stream', label: 'Field', icon: Building2 },
      { id: 'course', label: 'Course', icon: GraduationCap },
      { id: 'branch', label: 'Branch / Spec', icon: GitBranch },
      { id: 'semester', label: selectedCourse?.levelLabel || 'Level', icon: Layers },
      { id: 'material', label: 'Material', icon: FolderKanban },
      { id: 'subject', label: 'Subject', icon: BookOpen }
    ];
  }, [isSchool, selectedSemester, selectedCourse]);

  const currentStepIndex = Math.max(0, steps.findIndex((s) => s.id === currentStep));

  const effectiveBranch = selectedBranch || (isSchool && selectedSemester <= 10 ? 'General (Class 1-10)' : 'General');

  useEffect(() => {
    const fetchSubjects = async () => {
      if (!selectedCourse || !selectedSemester || currentStep !== 'subject') {
        setSubjects([]);
        return;
      }
      try {
        setLoadingSubjects(true);
        const { data } = await api.get(
          `/subjects?course=${encodeURIComponent(selectedCourse.name)}&semester=${selectedSemester}&department=${encodeURIComponent(effectiveBranch)}`
        );
        setSubjects(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingSubjects(false);
      }
    };
    fetchSubjects();
  }, [selectedCourse, selectedSemester, effectiveBranch, currentStep]);

  const breadcrumbs = useMemo(() => {
    const items = [];
    if (selectedCategory) {
      items.push(selectedCategory === 'school' ? 'School' : selectedCategory === 'college' ? 'College' : 'Competitive');
    }
    if (selectedCourse) items.push(selectedCourse.name);
    if (isSchool && selectedSemester) items.push(`Class ${selectedSemester}`);
    if (selectedBranch) items.push(selectedBranch);
    if (!isSchool && selectedSemester) items.push(`${selectedCourse?.levelLabel || 'Sem'} ${selectedSemester}`);
    if (selectedMaterial) items.push(selectedMaterial);
    if (selectedSubject) items.push(selectedSubject.name);
    return items;
  }, [selectedCategory, selectedStream, selectedCourse, selectedYear, selectedBranch, selectedSemester, selectedMaterial, selectedSubject, isSchool]);

  const openResults = (subj = selectedSubject) => {
    if (!selectedCourse || !selectedSemester || !subj) return;
    const params = new URLSearchParams({
      course: selectedCourse.name,
      year: isSchool ? `Class ${selectedSemester}` : (selectedYear || `Year ${Math.ceil(selectedSemester / 2)}`),
      material: selectedMaterial || 'Notes',
      branch: effectiveBranch,
      semester: String(selectedSemester),
      subjectId: subj._id,
      subjectName: subj.name
    });
    navigate(`/courses/results?${params.toString()}`);
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim() || !selectedCourse || !selectedSemester) return;
    try {
      setIsCreatingSubject(true);
      const { data } = await api.post('/subjects', {
        name: newSubjectName.trim(),
        course: selectedCourse.name,
        department: effectiveBranch,
        semester: selectedSemester,
        color: '#2563eb',
        emoji: '📘'
      });
      setSubjects((prev) => [data, ...prev]);
      setNewSubjectName('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreatingSubject(false);
    }
  };

  const handleDeleteSubject = async (e, id) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this subject?')) {
      try {
        await api.delete(`/subjects/${id}`);
        setSubjects(subjects.filter((s) => s._id !== id));
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!newCourseForm.name.trim()) return;
    try {
      setIsCreatingCourse(true);
      const branches = newCourseForm.branchesText
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);
      await api.post('/courses', {
        name: newCourseForm.name.trim(),
        category: newCourseForm.category,
        stream: newCourseForm.stream.trim() || (newCourseForm.category === 'school' ? 'School Boards' : 'General'),
        levelLabel: newCourseForm.levelLabel,
        durationYears: Number(newCourseForm.durationYears),
        maxSemesters: Number(newCourseForm.maxSemesters),
        branches: branches.length > 0 ? branches : ['General']
      });
      await fetchCourses();
      setIsAddCourseOpen(false);
      setNewCourseForm({
        name: '',
        category: 'college',
        stream: '',
        levelLabel: 'Semester',
        durationYears: 3,
        maxSemesters: 6,
        branchesText: 'General'
      });
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add board/course.');
    } finally {
      setIsCreatingCourse(false);
    }
  };

  const updateParams = (obj) => {
    setSearchQuery('');
    setSearchParams(obj);
  };

  return (
    <div className="w-full flex flex-col gap-6 max-w-6xl mx-auto pb-12">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-dark-text tracking-tight">
            Courses & Boards
          </h1>
          <p className="text-dark-muted mt-0.5 text-xs sm:text-base">
            School (Class 1–12), college streams & competitive exams.
          </p>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => setIsAddCourseOpen(true)}
            className="btn-primary text-xs sm:text-sm py-2 px-3.5 inline-flex items-center gap-1.5 w-fit shrink-0"
          >
            <Plus size={15} /> Add Board / Course
          </button>
        )}
      </div>

      {/* Stepper: Compact Progress Bar on Mobile, Full Steps on Desktop */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-3.5 sm:p-5 shadow-sm">
        {/* Mobile formal progress bar */}
        <div className="md:hidden space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-dark-text">
              {steps[currentStepIndex]?.label}
            </span>
            <span className="text-dark-muted font-medium">
              Step {currentStepIndex + 1} of {steps.length}
            </span>
          </div>
          <div className="h-1.5 w-full bg-dark-bg rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${steps.length > 0 ? ((currentStepIndex + 1) / steps.length) * 100 : 0}%` }}
            ></div>
          </div>
        </div>

        {/* Desktop full stepper */}
        <div className="hidden md:flex items-center justify-between relative">
          <div className="absolute left-0 top-5 w-full h-0.5 bg-dark-border"></div>
          <div
            className="absolute left-0 top-5 h-0.5 bg-primary transition-all duration-300"
            style={{ width: `${steps.length > 1 ? (currentStepIndex / (steps.length - 1)) * 100 : 0}%` }}
          ></div>

          <div className="flex justify-between w-full relative z-10">
            {steps.map((step, idx) => {
              const isActive = idx === currentStepIndex;
              const isCompleted = idx < currentStepIndex;
              return (
                <div key={step.id} className="flex flex-col items-center gap-1.5 min-w-[68px] shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm transition-colors border
                    ${isActive ? 'bg-primary border-primary text-white' :
                      isCompleted ? 'bg-dark-card border-primary text-primary' : 'bg-dark-bg border-dark-border text-dark-muted'}`}
                  >
                    {isCompleted ? <CheckCircle2 size={18} /> : <step.icon size={17} />}
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${isActive ? 'text-primary font-semibold' : isCompleted ? 'text-dark-text' : 'text-dark-muted'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Breadcrumbs — Clean single-line scrollable on mobile */}
      {breadcrumbs.length > 0 && (
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto hide-scrollbar whitespace-nowrap py-0.5 -mt-2">
          <button
            onClick={() => updateParams({})}
            className="text-dark-muted hover:text-primary font-medium shrink-0"
          >
            All
          </button>
          {breadcrumbs.map((item, idx) => (
            <React.Fragment key={`${item}-${idx}`}>
              <span className="text-dark-muted/60 shrink-0">/</span>
              <span className={`shrink-0 ${idx === breadcrumbs.length - 1 ? 'text-primary font-semibold' : 'text-dark-muted font-medium'}`}>
                {item}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main Selection Panel */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-4 sm:p-7 min-h-[300px] sm:min-h-[360px] flex flex-col shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-dark-border">
          <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
            <h2 className="text-base sm:text-xl font-semibold text-dark-text">
              {currentStep === 'category' && 'Choose Education Level'}
              {currentStep === 'stream' && 'Choose Your Field / Stream'}
              {currentStep === 'course' && (isSchool ? 'Choose Your School Board' : 'Choose Your Course / Exam')}
              {currentStep === 'class' && `Choose Class (${selectedCourse?.name})`}
              {currentStep === 'year' && `Choose Year (${selectedCourse?.name})`}
              {currentStep === 'branch' && (isSchool ? `Choose Stream (Class ${selectedSemester})` : 'Choose Branch / Specialization')}
              {currentStep === 'semester' && `Choose ${selectedCourse?.levelLabel || 'Semester'}`}
              {currentStep === 'material' && 'Choose Material Type'}
              {currentStep === 'subject' && 'Choose Subject'}
            </h2>
            {currentStepIndex > 0 && (
              <button onClick={() => navigate(-1)} className="sm:hidden btn-secondary text-xs py-1.5 px-2.5 inline-flex items-center gap-1 shrink-0">
                <ArrowLeft size={14} /> Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {(currentStep === 'course' || currentStep === 'stream') && (
              <div className="relative flex-1 sm:flex-none">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="input-field pl-8 py-2 w-full sm:w-56 text-sm"
                />
              </div>
            )}
            {currentStepIndex > 0 && (
              <button onClick={() => navigate(-1)} className="hidden sm:inline-flex btn-secondary text-sm py-1.5 px-3 items-center gap-1.5">
                <ArrowLeft size={15} /> Back
              </button>
            )}
          </div>
        </div>

        <div className="flex-1">
          {/* Step: Category */}
          {currentStep === 'category' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateParams({ category: cat.id })}
                  className="p-6 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 text-left transition-colors flex flex-col gap-3"
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <cat.icon size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-dark-text">{cat.label}</h3>
                    <p className="text-sm text-dark-muted mt-1 leading-relaxed">{cat.desc}</p>
                  </div>
                  <span className="mt-auto pt-2 text-sm font-medium text-primary inline-flex items-center gap-1">
                    Explore <ChevronRight size={15} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Step: Stream / Field (College) */}
          {currentStep === 'stream' && (
            loadingCourses ? (
              <div className="flex justify-center items-center h-40 text-sm text-dark-muted">Loading fields...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {smartFilter(availableStreams, searchQuery, (s) => [s]).results.map((stream) => {
                    const count = coursesList.filter((c) => c.category === selectedCategory && c.stream === stream).length;
                    return (
                      <button
                        key={stream}
                        onClick={() => updateParams({ category: selectedCategory, stream })}
                        className="p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 text-left transition-colors flex flex-col gap-2"
                      >
                        <div className="w-10 h-10 rounded-lg bg-dark-card border border-dark-border flex items-center justify-center text-primary">
                          <Building2 size={20} />
                        </div>
                        <span className="font-semibold text-base text-dark-text">{stream}</span>
                        <span className="text-xs text-dark-muted">{count} {count === 1 ? 'program' : 'programs'}</span>
                      </button>
                    );
                  })}
              </div>
            )
          )}

          {/* Step: Course / Board */}
          {currentStep === 'course' && (
            loadingCourses ? (
              <div className="flex justify-center items-center h-40 text-sm text-dark-muted">Loading...</div>
            ) : (
              <div className="space-y-4">
                {showingRelatedCourses && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30 rounded-lg px-3 py-2">
                    No exact match for "{searchQuery}" — showing closest related results.
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredCourses.map((course) => (
                  <button
                    key={course._id}
                    onClick={() => {
                      const next = { category: course.category || 'college', course: course.name };
                      if (course.stream && !isSchool) next.stream = course.stream;
                      updateParams(next);
                    }}
                    className="p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 text-left flex flex-col gap-2 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-dark-card border border-dark-border flex items-center justify-center text-primary">
                      {isSchool ? <School size={20} /> : <GraduationCap size={20} />}
                    </div>
                    <span className="font-semibold text-base text-dark-text">{course.name}</span>
                    {course.description ? (
                      <span className="text-xs text-dark-muted line-clamp-2">{course.description}</span>
                    ) : (
                      <span className="text-xs text-dark-muted">{course.branches?.length || 1} specializations</span>
                    )}
                  </button>
                ))}
                {filteredCourses.length === 0 && (
                  <div className="col-span-full py-12 text-center text-sm text-dark-muted">
                    No matching boards or courses found.
                  </div>
                )}
                </div>
              </div>
            )
          )}

          {/* Step: Class (School 1-12) */}
          {currentStep === 'class' && selectedCourse && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {schoolClasses.map((cls) => (
                <button
                  key={cls}
                  onClick={() => {
                    const next = {
                      category: 'school',
                      course: selectedCourse.name,
                      semester: String(cls)
                    };
                    if (cls <= 10) next.branch = 'General (Class 1-10)';
                    updateParams(next);
                  }}
                  className="p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-2 transition-colors"
                >
                  <span className="text-xs uppercase font-medium text-dark-muted">Class</span>
                  <span className="text-2xl font-bold text-dark-text">{cls}</span>
                  {cls >= 11 && <span className="text-[11px] text-primary font-medium">Choose Stream</span>}
                </button>
              ))}
            </div>
          )}

          {/* Step: Year (College / Competitive) */}
          {currentStep === 'year' && selectedCourse && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {courseYears.map((year) => (
                <button
                  key={year}
                  onClick={() => {
                    const next = {
                      category: selectedCategory,
                      course: selectedCourse.name,
                      year
                    };
                    if (selectedStream) next.stream = selectedStream;
                    updateParams(next);
                  }}
                  className="p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-2 transition-colors"
                >
                  <Layers size={22} className="text-primary" />
                  <span className="font-semibold text-base text-dark-text">{year}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step: Branch / Stream */}
          {currentStep === 'branch' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {courseBranches.map((branch) => (
                <button
                  key={branch}
                  onClick={() => {
                    const next = {
                      category: selectedCategory,
                      course: selectedCourse.name,
                      branch
                    };
                    if (selectedStream && !isSchool) next.stream = selectedStream;
                    if (selectedYear && !isSchool) next.year = selectedYear;
                    if (isSchool && selectedSemester) next.semester = String(selectedSemester);
                    updateParams(next);
                  }}
                  className="p-4 sm:p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-2 text-center transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-dark-card border border-dark-border flex items-center justify-center text-primary">
                    <GitBranch size={19} />
                  </div>
                  <span className="font-semibold text-sm text-dark-text">{branch}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step: Semester / Level (College / Competitive) */}
          {currentStep === 'semester' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {courseSemesters.map((sem) => (
                <button
                  key={sem}
                  onClick={() => {
                    const next = {
                      category: selectedCategory,
                      course: selectedCourse.name,
                      branch: selectedBranch,
                      semester: String(sem)
                    };
                    if (selectedYear) next.year = selectedYear;
                    if (selectedStream) next.stream = selectedStream;
                    updateParams(next);
                  }}
                  className="p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-1.5 transition-colors"
                >
                  <span className="text-xs uppercase font-medium text-dark-muted">{selectedCourse?.levelLabel || 'Semester'}</span>
                  <span className="text-2xl font-bold text-dark-text">{sem}</span>
                  {(selectedCourse?.levelLabel || 'Semester') === 'Semester' && (
                    <span className="text-[11px] text-dark-muted">
                      Year {Math.ceil(sem / 2)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Step: Material */}
          {currentStep === 'material' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {materialTypes.map((material) => (
                <button
                  key={material}
                  onClick={() => {
                    const next = {
                      category: selectedCategory,
                      course: selectedCourse.name,
                      branch: effectiveBranch,
                      semester: String(selectedSemester),
                      material
                    };
                    if (selectedStream && !isSchool) next.stream = selectedStream;
                    if (selectedYear && !isSchool) next.year = selectedYear;
                    updateParams(next);
                  }}
                  className="p-4 sm:p-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-2.5 transition-colors"
                >
                  <div className="w-11 h-11 rounded-lg bg-dark-card border border-dark-border flex items-center justify-center text-primary">
                    <FolderKanban size={22} />
                  </div>
                  <span className="font-semibold text-sm text-dark-text text-center">{material}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step: Subject */}
          {currentStep === 'subject' && (
            <div className="flex flex-col gap-6 h-full">
              {loadingSubjects ? (
                <div className="flex justify-center items-center h-40 text-sm text-dark-muted">Loading subjects...</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {subjects.map((subject) => (
                    <div
                      key={subject._id}
                      onClick={() => openResults(subject)}
                      className="p-5 rounded-xl border border-dark-border bg-dark-bg hover:border-primary hover:bg-primary/5 cursor-pointer transition-colors flex items-center gap-3.5 group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-dark-card border border-dark-border flex items-center justify-center text-lg shrink-0">
                        {subject.emoji || '📘'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-base text-dark-text group-hover:text-primary transition-colors block truncate">
                          {subject.name}
                        </span>
                        <span className="text-xs text-dark-muted">Open {selectedMaterial || 'Notes'}</span>
                      </div>
                      {user?.role === 'admin' && (
                        <button
                          onClick={(e) => handleDeleteSubject(e, subject._id)}
                          className="p-1.5 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                  {subjects.length === 0 && (
                    <div className="col-span-full py-10 px-4 text-center bg-dark-bg border border-dark-border border-dashed rounded-xl space-y-3">
                      <Search size={28} className="text-dark-muted mx-auto opacity-50" />
                      <div>
                        <h3 className="text-base font-semibold text-dark-text">No subjects found yet</h3>
                        <p className="text-xs sm:text-sm text-dark-muted mt-1">
                          {user?.role === 'admin'
                            ? 'Use the form below to add the first subject.'
                            : 'Content for this selection is coming soon.'}
                        </p>
                      </div>
                      {user?.role !== 'admin' && (
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button onClick={() => navigate(-1)} className="btn-secondary text-xs py-2 px-4">
                            Go Back
                          </button>
                          <button onClick={() => navigate('/search')} className="btn-primary text-xs py-2 px-4">
                            Search Notes
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {user?.role === 'admin' && (
                <div className="mt-auto pt-5 border-t border-dark-border">
                  <form onSubmit={handleCreateSubject} className="flex flex-col sm:flex-row gap-3">
                    <input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      className="input-field flex-1 max-w-sm"
                      placeholder="New subject name (e.g. Physics, Mathematics)..."
                      required
                    />
                    <button type="submit" disabled={isCreatingSubject} className="btn-primary text-sm inline-flex items-center justify-center gap-2">
                      <Plus size={16} />
                      {isCreatingSubject ? 'Adding...' : 'Add Subject'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin: Add New Board / Course Modal */}
      {isAddCourseOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-[150] flex items-center justify-center px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dark-text">Add Board / Course / Exam</h3>
              <button onClick={() => setIsAddCourseOpen(false)} className="p-1 text-dark-muted hover:text-dark-text">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Category</label>
                  <select
                    className="input-field"
                    value={newCourseForm.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setNewCourseForm((p) => ({
                        ...p,
                        category: cat,
                        levelLabel: cat === 'school' ? 'Class' : cat === 'competitive' ? 'Stage' : 'Semester',
                        durationYears: cat === 'school' ? 12 : 3,
                        maxSemesters: cat === 'school' ? 12 : 6,
                        stream: cat === 'school' ? 'School Boards' : ''
                      }));
                    }}
                  >
                    <option value="school">School Board</option>
                    <option value="college">College / University</option>
                    <option value="competitive">Competitive Exam</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Name</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Odisha Board or B.Sc Data Science"
                    required
                    value={newCourseForm.name}
                    onChange={(e) => setNewCourseForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Field / Stream</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Science, Commerce, School Boards"
                    value={newCourseForm.stream}
                    onChange={(e) => setNewCourseForm((p) => ({ ...p, stream: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Level Label</label>
                  <select
                    className="input-field"
                    value={newCourseForm.levelLabel}
                    onChange={(e) => setNewCourseForm((p) => ({ ...p, levelLabel: e.target.value }))}
                  >
                    <option value="Class">Class</option>
                    <option value="Semester">Semester</option>
                    <option value="Year">Year</option>
                    <option value="Stage">Stage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Duration (Years)</label>
                  <input
                    type="number" min="1" max="12" className="input-field"
                    value={newCourseForm.durationYears}
                    onChange={(e) => setNewCourseForm((p) => ({ ...p, durationYears: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Total Classes / Sems</label>
                  <input
                    type="number" min="1" max="12" className="input-field"
                    value={newCourseForm.maxSemesters}
                    onChange={(e) => setNewCourseForm((p) => ({ ...p, maxSemesters: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-text mb-1">Branches / Streams (comma separated)</label>
                <input
                  className="input-field"
                  placeholder="General, Science (PCM), Commerce, Arts"
                  value={newCourseForm.branchesText}
                  onChange={(e) => setNewCourseForm((p) => ({ ...p, branchesText: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsAddCourseOpen(false)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={isCreatingCourse} className="btn-primary text-sm">
                  {isCreatingCourse ? 'Saving...' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Courses;
