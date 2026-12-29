import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  PlayCircle, BookOpen, Star, Users, CheckCircle, Globe,
  AtSign, Heart, Map, ChevronRight, Zap, Award,
  TrendingUp, Download, Monitor, MessageSquare, GraduationCap, ArrowRight, Search
} from 'lucide-react';
import { FaInstagram, FaLinkedin, FaYoutube, FaGithub } from 'react-icons/fa';
import api from '../api/axios';
import { useSettingsStore } from '../store/settingsStore';

const IconMap = {
  BookOpen, Monitor, Zap, PlayCircle, Star, Users, CheckCircle, Globe, AtSign, Heart, Map, ChevronRight, Award, TrendingUp, Download, MessageSquare
};

const Home = () => {
  const navigate = useNavigate();
  const { settings } = useSettingsStore();
  const [courses, setCourses] = useState([]);
  const [heroSearch, setHeroSearch] = useState('');
  const [globalStats, setGlobalStats] = useState({
    activeStudents: 0,
    subjectNotes: 0,
    videoLectures: 0,
    averageRating: '4.9/5'
  });

  const [gpaInputs, setGpaInputs] = useState({
    current: 7.0,
    target: 8.5,
    branch: 'Computer Science',
    studyHours: 2
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: coursesData } = await api.get('/courses');
        setCourses(coursesData);

        const { data: statsData } = await api.get('/analytics/global');
        setGlobalStats(statsData);
      } catch (error) {
        console.error('Error fetching data for home:', error);
      }
    };
    fetchData();
  }, []);

  const features = settings?.features?.length > 0 ? settings.features : [
    {
      title: 'Structured PDF Notes',
      desc: 'Handwritten and typed notes aligned with your university syllabus. Easy to read, download, and revise.',
      icon: 'BookOpen',
    },
    {
      title: 'Focused Video Lectures',
      desc: 'Distraction-free lectures organized by subject and unit so you can focus directly on exam topics.',
      icon: 'Monitor',
    },
    {
      title: 'PYQs & Quantum Packs',
      desc: 'Understand the exam pattern with year-wise previous question papers and solved quantum series.',
      icon: 'Zap',
    }
  ];

  const testimonials = settings?.testimonials?.length > 0 ? settings.testimonials : [
    { name: 'Rahul Sharma', role: 'B.Tech CS, 3rd Year', text: 'NoteVault Pro simplified my exam preparation. Having organized notes in one place saved hours of searching.' },
    { name: 'Priya Patel', role: 'B.Pharm, 2nd Year', text: 'The video lectures are clear and to the point. Just what you need to understand concepts and score well.' },
    { name: 'Ankit Kumar', role: 'MBA, Final Year', text: 'The previous year papers section helped me understand the pattern quickly before my semester exams.' }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-16 pb-8">

      {/* ----------------- HERO SECTION ----------------- */}
      <section className="bg-dark-card border border-dark-border rounded-2xl p-5 sm:p-10 lg:p-14 shadow-sm">
        <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
          {/* Left Content */}
          <div className="flex-1 space-y-5 sm:space-y-6 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide">
              <GraduationCap size={14} />
              Academic Resource Platform
            </div>

            <h1 className="text-2xl sm:text-5xl font-bold leading-tight tracking-tight text-dark-text">
              {settings?.heroTitle || 'Master Your Engineering Exams'}
            </h1>

            <p className="text-base sm:text-lg text-dark-muted leading-relaxed">
              {settings?.heroSubtitle || 'One platform for School (Class 1–12, all boards), College (all streams & degrees), and Competitive Exams. Organized notes, video lectures, and PYQs.'}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = heroSearch.trim();
                navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
              }}
              className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="relative flex-1">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-muted" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search CBSE Class 12, B.Tech, BCA, JEE, DBMS..."
                  className="input-field pl-10 py-3"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-3 shrink-0">
                Search
              </button>
            </form>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                onClick={() => navigate('/courses')}
                className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 text-base"
              >
                Explore Courses
                <ArrowRight size={18} />
              </button>
              <button
                onClick={() => navigate('/about')}
                className="btn-secondary inline-flex items-center justify-center gap-2 px-6 py-3 text-base"
              >
                Learn More
              </button>
            </div>

            {/* Trust Summary */}
            <div className="pt-4 flex items-center gap-4 text-sm text-dark-muted border-t border-dark-border">
              <div className="flex items-center text-amber-500">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} fill="currentColor" />)}
              </div>
              <span>
                Trusted by <strong className="text-dark-text">{globalStats.activeStudents}+</strong> students across courses
              </span>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="flex-1 w-full max-w-md hidden lg:block">
            <div className="bg-dark-bg border border-dark-border rounded-xl p-5 space-y-4">
              <div className="rounded-lg overflow-hidden border border-dark-border aspect-video bg-dark-card">
                <img
                  src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80"
                  alt="Students studying with organized notes"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-dark-card border border-dark-border rounded-lg p-3.5">
                  <div className="flex items-center gap-2 text-primary mb-1">
                    <BookOpen size={16} />
                    <span className="text-xs font-semibold">Notes Library</span>
                  </div>
                  <p className="text-lg font-bold text-dark-text">{globalStats.subjectNotes}+</p>
                  <p className="text-xs text-dark-muted">Verified PDFs</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-lg p-3.5">
                  <div className="flex items-center gap-2 text-accent mb-1">
                    <PlayCircle size={16} />
                    <span className="text-xs font-semibold">Lectures</span>
                  </div>
                  <p className="text-lg font-bold text-dark-text">{globalStats.videoLectures}+</p>
                  <p className="text-xs text-dark-muted">Topic Videos</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- BROWSE BY CATEGORY ----------------- */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {[
          { label: 'School (Class 1–12)', desc: 'CBSE, ICSE, State Boards, NIOS, IB & IGCSE', to: '/courses?category=school' },
          { label: 'College & University', desc: 'Engineering, IT, Science, Commerce, Arts, Medical, Law & more', to: '/courses?category=college' },
          { label: 'Competitive Exams', desc: 'JEE, NEET, CUET, GATE, CAT, UPSC, SSC & Banking', to: '/courses?category=competitive' },
        ].map((cat) => (
          <Link
            key={cat.label}
            to={cat.to}
            className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-6 shadow-sm transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <h3 className="font-semibold text-base text-dark-text">{cat.label}</h3>
              <p className="text-xs sm:text-sm text-dark-muted mt-1">{cat.desc}</p>
            </div>
            <ChevronRight size={18} className="text-primary shrink-0" />
          </Link>
        ))}
      </section>

      {/* ----------------- STATS SECTION ----------------- */}
      <section>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {[
            { icon: Users, label: 'Active Students', value: `${globalStats.activeStudents}+` },
            { icon: BookOpen, label: 'Subject Notes', value: `${globalStats.subjectNotes}+` },
            { icon: PlayCircle, label: 'Video Lectures', value: `${globalStats.videoLectures}+` },
            { icon: Award, label: 'Average Rating', value: globalStats.averageRating }
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-dark-card border border-dark-border p-6 rounded-xl text-center shadow-sm"
            >
              <div className="w-11 h-11 mx-auto rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                <stat.icon size={22} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-dark-text mb-1">{stat.value}</h3>
              <p className="text-xs sm:text-sm text-dark-muted font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ----------------- FEATURES SECTION ----------------- */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-primary font-semibold uppercase tracking-wider text-xs">Why Choose NoteVault Pro</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-dark-text">
            Everything you need to prepare effectively
          </h2>
          <p className="text-dark-muted text-sm sm:text-base">
            Replace scattered files and group chats with organized, semester-wise study material.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, i) => {
            const Icon = IconMap[feature.icon] || BookOpen;
            return (
              <div
                key={i}
                className="bg-dark-card border border-dark-border p-6 rounded-xl shadow-sm hover:border-primary/40 transition-colors flex flex-col"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                  <Icon size={24} />
                </div>
                <h3 className="text-lg font-semibold text-dark-text mb-2">{feature.title}</h3>
                <p className="text-dark-muted text-sm leading-relaxed flex-1">{feature.desc}</p>
                <button
                  onClick={() => navigate('/courses')}
                  className="mt-5 inline-flex items-center text-sm font-medium text-primary hover:text-primary-hover transition-colors"
                >
                  Browse Materials <ChevronRight size={16} className="ml-0.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ----------------- HOW IT WORKS ----------------- */}
      <section className="bg-dark-card border border-dark-border rounded-2xl p-8 sm:p-12 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-10 items-center">
          <div className="flex-1 space-y-6">
            <div>
              <p className="text-primary font-semibold uppercase tracking-wider text-xs mb-1">Simple Workflow</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-dark-text">
                How it works
              </h2>
            </div>
            <div className="space-y-5">
              {[
                { step: '1', title: 'Select Your Course & Semester', desc: 'Choose your degree, branch, year, and semester from the course explorer.' },
                { step: '2', title: 'Pick Your Material Type', desc: 'Open syllabus, notes, previous year papers, quantum packs, or video lectures.' },
                { step: '3', title: 'Study & Track Progress', desc: 'Read PDFs online, download for revision, and track your study time on the dashboard.' }
              ].map((item, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center text-sm font-semibold">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-dark-text mb-1">{item.title}</h4>
                    <p className="text-sm text-dark-muted leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 w-full">
            <div className="rounded-xl overflow-hidden border border-dark-border aspect-[4/3] bg-dark-bg">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
                alt="Students collaborating on study materials"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- GPA TARGET PLANNER ----------------- */}
      <section className="bg-dark-card border border-dark-border rounded-2xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-stretch">
          {/* Controls */}
          <div className="flex-1 space-y-6">
            <div>
              <p className="text-primary font-semibold uppercase tracking-wider text-xs mb-1">Study Planning Tool</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-dark-text">
                GPA Target Planner
              </h2>
              <p className="text-dark-muted text-sm mt-1">
                Set your current and target CGPA along with daily study hours for a quick preparation recommendation.
              </p>
            </div>

            <div className="space-y-5 bg-dark-bg border border-dark-border p-5 rounded-xl">
              <div>
                <label className="block text-sm font-medium text-dark-text mb-1.5">Branch</label>
                <select
                  value={gpaInputs.branch}
                  onChange={(e) => setGpaInputs({ ...gpaInputs, branch: e.target.value })}
                  className="input-field"
                >
                  <option value="Computer Science">Computer Science & Engineering</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm font-medium text-dark-text">Current CGPA</span>
                  <span className="text-sm font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                    {gpaInputs.current.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="4.0"
                  max="10.0"
                  step="0.1"
                  value={gpaInputs.current}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setGpaInputs({
                      ...gpaInputs,
                      current: val,
                      target: Math.max(val, gpaInputs.target)
                    });
                  }}
                  className="w-full h-2 bg-dark-border rounded-lg appearance-none cursor-pointer accent-primary"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm font-medium text-dark-text">Target CGPA</span>
                  <span className="text-sm font-semibold text-accent bg-accent/10 px-2.5 py-0.5 rounded-md">
                    {gpaInputs.target.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={gpaInputs.current}
                  max="10.0"
                  step="0.1"
                  value={gpaInputs.target}
                  onChange={(e) => setGpaInputs({ ...gpaInputs, target: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-dark-border rounded-lg appearance-none cursor-pointer accent-accent"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm font-medium text-dark-text">Daily Study Time</span>
                  <span className="text-sm font-semibold text-dark-text bg-dark-card border border-dark-border px-2.5 py-0.5 rounded-md">
                    {gpaInputs.studyHours === 6 ? '6+ Hours' : `${gpaInputs.studyHours} Hours`}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="6"
                  step="1"
                  value={gpaInputs.studyHours}
                  onChange={(e) => setGpaInputs({ ...gpaInputs, studyHours: parseInt(e.target.value, 10) })}
                  className="w-full h-2 bg-dark-border rounded-lg appearance-none cursor-pointer accent-primary"
                />
              </div>
            </div>
          </div>

          {/* Output */}
          <div className="flex-1 flex flex-col justify-between bg-dark-bg border border-dark-border rounded-xl p-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-dark-border pb-3">
                <h4 className="text-base font-semibold text-dark-text flex items-center gap-2">
                  <TrendingUp size={18} className="text-primary" />
                  Recommended Strategy
                </h4>
                <span className="text-xs px-2.5 py-1 rounded-md bg-dark-card border border-dark-border text-dark-muted font-medium">
                  {gpaInputs.branch}
                </span>
              </div>

              <div className="flex items-center gap-5 bg-dark-card border border-dark-border p-4 rounded-xl">
                <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/30 flex flex-col items-center justify-center shrink-0">
                  <span className="text-lg font-bold text-primary">
                    {gpaInputs.target > gpaInputs.current
                      ? `+${((gpaInputs.target - gpaInputs.current) * 10).toFixed(0)}`
                      : '0'}
                  </span>
                  <span className="text-[10px] text-dark-muted font-medium uppercase">Pts</span>
                </div>
                <div>
                  <h5 className="font-semibold text-dark-text text-sm sm:text-base">Grade Distribution Goal</h5>
                  <p className="text-xs sm:text-sm text-dark-muted mt-0.5 leading-relaxed">
                    {gpaInputs.target >= 9.0
                      ? "Aim for at least 4 'O' and 2 'A+' grades this semester."
                      : gpaInputs.target >= 8.0
                      ? "Aim for at least 3 'A+' and 3 'A' grades this semester."
                      : "Maintain a steady 'A' and 'B+' average across all subjects."}
                  </p>
                </div>
              </div>

              <div className="bg-dark-card border border-dark-border rounded-xl p-4 flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <BookOpen size={18} />
                </div>
                <p className="text-sm text-dark-text leading-relaxed">
                  {gpaInputs.studyHours <= 2 ? (
                    <>
                      <strong>Focused Revision Plan:</strong> Prioritize concise video lectures and quick-revision notes to make the most of your daily study hours.
                    </>
                  ) : (
                    <>
                      <strong>Comprehensive Mastery Plan:</strong> Combine detailed handwritten notes with previous year papers and solved quantum packs.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="pt-5 mt-6 border-t border-dark-border">
              <button
                onClick={() => navigate('/courses')}
                className="btn-primary w-full inline-flex items-center justify-center gap-2 py-3"
              >
                Explore Study Materials
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- TESTIMONIALS ----------------- */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-dark-text">What students say</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((test, i) => (
            <div
              key={i}
              className="bg-dark-card border border-dark-border p-6 rounded-xl shadow-sm flex flex-col"
            >
              <div className="flex text-amber-500 mb-4">
                {[1, 2, 3, 4, 5].map(s => <Star key={s} size={15} fill="currentColor" />)}
              </div>
              <p className="text-dark-muted text-sm leading-relaxed flex-1 mb-5">"{test.text}"</p>
              <div className="flex items-center gap-3 pt-4 border-t border-dark-border">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                  {test.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-dark-text">{test.name}</h4>
                  <p className="text-xs text-dark-muted">{test.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ----------------- FOOTER ----------------- */}
      <footer className="mt-12 border-t border-dark-border pt-12 pb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-sm font-bold text-white">
                NV
              </div>
              <span className="text-xl font-bold text-dark-text">
                {settings?.siteName || 'NoteVault Pro'}
              </span>
            </div>
            <p className="text-sm text-dark-muted leading-relaxed">
              Structured notes, lectures, and exam resources built to help university students study smarter.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-sm font-semibold text-dark-text uppercase tracking-wider mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm text-dark-muted">
              <li><Link to="/courses" onClick={() => document.getElementById('main-scroll')?.scrollTo(0, 0)} className="hover:text-primary transition-colors">Courses & Subjects</Link></li>
              <li><Link to="/analytics" onClick={() => document.getElementById('main-scroll')?.scrollTo(0, 0)} className="hover:text-primary transition-colors">Student Analytics</Link></li>
              <li><Link to="/dashboard" onClick={() => document.getElementById('main-scroll')?.scrollTo(0, 0)} className="hover:text-primary transition-colors">My Dashboard</Link></li>
              <li><Link to="/features-services" onClick={() => document.getElementById('main-scroll')?.scrollTo(0, 0)} className="hover:text-primary transition-colors">Features & Services</Link></li>
            </ul>
          </div>

          {/* Courses */}
          <div>
            <h3 className="text-sm font-semibold text-dark-text uppercase tracking-wider mb-4">Top Courses</h3>
            <ul className="space-y-2.5 text-sm text-dark-muted">
              {courses.length > 0 ? courses.slice(0, 4).map((course) => (
                <li key={course._id}>
                  <Link to={`/courses?course=${encodeURIComponent(course.name)}&material=Notes`} onClick={() => document.getElementById('main-scroll')?.scrollTo(0, 0)} className="hover:text-primary transition-colors">
                    {course.name} Notes
                  </Link>
                </li>
              )) : (
                <>
                  <li><Link to="/courses?course=B.Tech&material=Notes" className="hover:text-primary transition-colors">B.Tech Notes</Link></li>
                  <li><Link to="/courses?course=MBA&material=Notes" className="hover:text-primary transition-colors">MBA Notes</Link></li>
                  <li><Link to="/courses?course=MCA&material=Notes" className="hover:text-primary transition-colors">MCA Notes</Link></li>
                  <li><Link to="/courses?course=B.Pharm&material=Notes" className="hover:text-primary transition-colors">B.Pharm Notes</Link></li>
                </>
              )}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h3 className="text-sm font-semibold text-dark-text uppercase tracking-wider mb-4">Connect</h3>
            <a href={`mailto:${settings?.supportEmail || 'support@notevaultpro.com'}`} className="text-sm text-dark-muted hover:text-primary transition-colors block mb-3">
              {settings?.supportEmail || 'support@notevaultpro.com'}
            </a>
            <p className="text-xs text-dark-muted mb-4">
              Developed by <span className="font-medium text-dark-text">{settings?.developerName || 'Priyanshu Shakya'}</span>
            </p>
            <div className="flex items-center gap-2.5">
              <a href={settings?.socialLinks?.instagram || 'https://instagram.com/'} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-9 h-9 rounded-lg border border-dark-border bg-dark-card flex items-center justify-center text-dark-muted hover:text-primary hover:border-primary/40 transition-colors"><FaInstagram size={16} /></a>
              <a href={settings?.socialLinks?.linkedin || 'https://linkedin.com/in/'} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="w-9 h-9 rounded-lg border border-dark-border bg-dark-card flex items-center justify-center text-dark-muted hover:text-primary hover:border-primary/40 transition-colors"><FaLinkedin size={16} /></a>
              <a href={settings?.socialLinks?.youtube || 'https://youtube.com/'} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="w-9 h-9 rounded-lg border border-dark-border bg-dark-card flex items-center justify-center text-dark-muted hover:text-primary hover:border-primary/40 transition-colors"><FaYoutube size={16} /></a>
              <a href={settings?.socialLinks?.github || 'https://github.com/'} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="w-9 h-9 rounded-lg border border-dark-border bg-dark-card flex items-center justify-center text-dark-muted hover:text-primary hover:border-primary/40 transition-colors"><FaGithub size={16} /></a>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-dark-border text-xs text-dark-muted">
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/about" className="hover:text-primary transition-colors">About Us</Link>
            <Link to="/contact" className="hover:text-primary transition-colors">Contact</Link>
            <Link to="/search" className="hover:text-primary transition-colors">Search</Link>
            <Link to="/courses" className="hover:text-primary transition-colors">All Courses</Link>
            <Link to="/admin" className="hover:text-primary transition-colors">Admin</Link>
          </div>
          <p>© {new Date().getFullYear()} {settings?.siteName || 'NoteVault Pro'}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
