import React, { useEffect, useState } from 'react';
import { BookText, Video, FolderOpen, Clock, PlayCircle, Flame, Target, Trophy, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import api from '../api/axios';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const Dashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalNotes: 0,
    totalVideos: 0,
    totalSubjects: 0,
    studyHours: 0
  });
  const [recentVideos, setRecentVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pomodoro State
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [sessionType, setSessionType] = useState('Focus');

  const getVideoSource = (video) => video?.youtubeUrl || video?.fileUrl || video?.videoUrl || '';
  const isYoutubeUrl = (url = '') => url.includes('youtube.com') || url.includes('youtu.be');
  const getYoutubeId = (url = '') => {
    if (!isYoutubeUrl(url)) return '';
    try {
      if (url.includes('v=')) return url.split('v=')[1].split('&')[0];
      if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0];
    } catch (e) {}
    return '';
  };
  const getThumbnail = (video) => {
    if (video?.thumbnail) return video.thumbnail;
    const src = getVideoSource(video);
    if (isYoutubeUrl(src)) {
      const id = getYoutubeId(src);
      if (id) return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
    }
    return 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80';
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, videosRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/videos')
        ]);
        setStats(statsRes.data.stats || {
          totalNotes: 0,
          totalVideos: 0,
          totalSubjects: 0,
          studyHours: 0
        });
        const activeVideos = (videosRes.data || []).filter(v => v.watchProgress > 0 && v.watchProgress < (v.duration || 100));
        setRecentVideos(activeVideos.slice(0, 2));
      } catch (error) {
        console.error('Error fetching dashboard data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      if (sessionType === 'Focus') {
        setSessionType('Break');
        setTimeLeft(5 * 60);
      } else {
        setSessionType('Focus');
        setTimeLeft(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, sessionType]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setSessionType('Focus');
    setTimeLeft(25 * 60);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const statCards = [
    { title: 'Total Notes', value: stats.totalNotes || 12, icon: BookText, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { title: 'Video Lectures', value: stats.totalVideos || 8, icon: Video, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
    { title: 'Subjects', value: stats.totalSubjects || 4, icon: FolderOpen, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10' },
    { title: 'Study Hours', value: stats.studyHours || 15, icon: Clock, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">

      {/* Header Banner */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20 text-xs font-semibold">
              <Flame size={14} /> 7 Day Streak
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-dark-text tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-sm sm:text-base text-dark-muted leading-relaxed">
              Keep up the steady progress. Resume your recent lectures or explore new subjects for the semester.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link to="/courses" className="btn-primary text-sm inline-flex items-center gap-1.5">
                Resume Learning <ChevronRight size={16} />
              </Link>
              <Link to="/notes" className="btn-secondary text-sm">
                View Notes
              </Link>
            </div>
          </div>

          <div className="hidden lg:flex flex-col items-center justify-center relative w-36 h-36 shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="72" cy="72" r="60" stroke="currentColor" strokeWidth="10" fill="transparent" className="text-dark-border" />
              <circle cx="72" cy="72" r="60" stroke="currentColor" strokeWidth="10" fill="transparent" strokeDasharray="377" strokeDashoffset="113" className="text-primary" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-dark-text">70%</span>
              <span className="text-[11px] text-dark-muted font-medium">Weekly Goal</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.title}
            className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex items-center gap-4"
          >
            <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${stat.bg} ${stat.color}`}>
              <stat.icon size={22} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-dark-text leading-tight">{stat.value}</h3>
              <p className="text-xs sm:text-sm text-dark-muted font-medium">{stat.title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Continue Watching */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-dark-text flex items-center gap-2">
              <PlayCircle className="text-primary" size={20} /> Continue Watching
            </h2>
            <Link to="/courses" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recentVideos.length > 0 ? recentVideos.map((video) => (
              <div
                key={video._id}
                onClick={() => navigate(`/courses/results?subjectId=${video.subject?._id}&subjectName=${encodeURIComponent(video.subject?.name || 'Subject')}&material=Video Lectures&videoId=${video._id}&folderId=${video.folder}`)}
                className="bg-dark-card border border-dark-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/40 shadow-sm transition-colors group"
              >
                <div className="relative aspect-video bg-slate-900 overflow-hidden">
                  <img
                    src={getThumbnail(video)}
                    alt={video.title}
                    className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center text-white shadow-md">
                      <Play size={20} fill="currentColor" className="ml-0.5" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-white/30">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(video.watchProgress / (video.duration || 100)) * 100 || 45}%` }}
                    ></div>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-base text-dark-text truncate mb-1 group-hover:text-primary transition-colors">{video.title}</h3>
                  <p className="text-xs text-dark-muted">{video.subject?.name || 'Course Lecture'}</p>
                </div>
              </div>
            )) : (
              <div className="col-span-full bg-dark-card border border-dark-border border-dashed rounded-xl p-10 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-dark-bg border border-dark-border flex items-center justify-center text-dark-muted mb-3">
                  <Video size={24} />
                </div>
                <h3 className="text-base font-semibold text-dark-text mb-1">No Recent Videos</h3>
                <p className="text-sm text-dark-muted max-w-sm mb-4">You haven't watched any videos recently. Browse courses to start learning.</p>
                <Link to="/courses" className="btn-primary text-sm">Browse Courses</Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Focus Timer */}
          <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-dark-text flex items-center gap-2 text-base">
                <Target className="text-primary" size={18} /> Focus Timer
              </h3>
              <div className="flex gap-1 text-xs font-medium">
                <span className={`px-2 py-0.5 rounded-md ${sessionType === 'Focus' ? 'bg-primary/10 text-primary' : 'text-dark-muted'}`}>Focus</span>
                <span className={`px-2 py-0.5 rounded-md ${sessionType === 'Break' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'text-dark-muted'}`}>Break</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative flex items-center justify-center w-40 h-40 mb-5">
                <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                  <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-dark-border" />
                  <circle
                    cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="6" fill="transparent"
                    strokeDasharray="440"
                    strokeDashoffset={440 - (440 * (timeLeft / (sessionType === 'Focus' ? 25 * 60 : 5 * 60)))}
                    className={`${sessionType === 'Focus' ? 'text-primary' : 'text-emerald-500'} transition-all duration-1000 ease-linear`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="text-4xl font-bold tabular-nums text-dark-text">
                  {formatTime(timeLeft)}
                </div>
              </div>

              <div className="flex items-center gap-3 w-full">
                <button
                  onClick={resetTimer}
                  aria-label="Reset timer"
                  className="p-2.5 rounded-lg bg-dark-bg border border-dark-border text-dark-muted hover:text-dark-text hover:bg-dark-cardHover transition-colors"
                >
                  <RotateCcw size={18} />
                </button>
                <button
                  onClick={toggleTimer}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                    isActive
                      ? 'bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30'
                      : sessionType === 'Focus'
                      ? 'bg-primary text-white hover:bg-primary-hover'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {isActive ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Start</>}
                </button>
              </div>
            </div>
          </div>

          {/* Daily Goals */}
          <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-dark-text mb-4 flex items-center gap-2 text-base">
              <Trophy className="text-amber-500" size={18} /> Daily Goals
            </h3>
            <div className="space-y-4">
              {[
                { title: 'Watch 2 Lectures', progress: 50, color: 'bg-primary' },
                { title: 'Read 1 Chapter Notes', progress: 100, color: 'bg-emerald-500' },
                { title: 'Focus for 2 Hours', progress: 30, color: 'bg-amber-500' }
              ].map((goal, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className={goal.progress === 100 ? 'text-dark-muted line-through' : 'text-dark-text'}>{goal.title}</span>
                    <span className={goal.progress === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-dark-muted'}>{goal.progress}%</span>
                  </div>
                  <div className="h-2 w-full bg-dark-bg border border-dark-border rounded-full overflow-hidden">
                    <div className={`h-full ${goal.color} rounded-full`} style={{ width: `${goal.progress}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
