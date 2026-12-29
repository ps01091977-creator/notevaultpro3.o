import React, { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Home,
  GraduationCap,
  Sparkles,
  Info,
  Phone,
  LogOut,
  Menu,
  X,
  Bell,
  Sun,
  Moon,
  Inbox,
  ShoppingBag,
  Search,
  ShieldCheck
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import GlobalSearch from '../GlobalSearch';
import api from '../../api/axios';

const MainLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const { fetchSettings } = useSettingsStore();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);

  const [theme, setTheme] = useState(localStorage.getItem('nv-theme') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('nv-theme', theme);
  }, [theme]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (user) {
      const fetchNotifications = async () => {
        try {
          const { data } = await api.get('/notifications');
          setNotifications(data);
        } catch (error) {
          console.error('Error fetching notifications:', error);
        }
      };
      fetchNotifications();
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.readBy.includes(user?._id)).length;

  const handleNotificationClick = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications && unreadCount > 0) {
      try {
        const unreadIds = notifications.filter(n => !n.readBy.includes(user?._id)).map(n => n._id);
        await api.put('/notifications/read', { notificationIds: unreadIds });
        setNotifications(notifications.map(n => ({
          ...n,
          readBy: [...n.readBy, user._id]
        })));
      } catch (e) {
        console.error('Failed to mark notifications as read');
      }
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Courses', path: '/courses', icon: GraduationCap },
    { name: 'Features & Services', path: '/features-services', icon: Sparkles },
    { name: 'About', path: '/about', icon: Info },
    { name: 'Contact', path: '/contact', icon: Phone },
  ];

  if (user) {
    navItems.splice(1, 0, { name: 'My Dashboard', path: '/dashboard', icon: LayoutDashboard });
    navItems.splice(3, 0, { name: 'My Library & Purchases', path: '/purchases', icon: ShoppingBag });
  }

  if (user?.role === 'admin') {
    navItems.push({ name: 'Admin Panel', path: '/admin', icon: ShieldCheck });
    navItems.push({ name: 'Enquiries', path: '/admin/contact', icon: Inbox });
  }

  return (
    <div className="flex h-screen bg-dark-bg overflow-hidden relative">
      {/* Sidebar Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-[110]"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed top-0 left-0 h-full w-[272px] bg-dark-card border-r border-dark-border flex flex-col z-[120] shadow-xl"
            >
              <div className="h-16 flex items-center justify-between px-5 border-b border-dark-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-sm text-white">
                    NV
                  </div>
                  <span className="text-lg font-bold text-dark-text tracking-tight">
                    NoteVault Pro
                  </span>
                </div>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg hover:bg-dark-cardHover text-dark-muted hover:text-dark-text transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setIsSidebarOpen(false)}
                    className={({ isActive }) => `
                      flex items-center px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors
                      ${isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-dark-muted hover:text-dark-text hover:bg-dark-cardHover'}
                    `}
                  >
                    <item.icon size={19} className="mr-3" />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="p-3 border-t border-dark-border">
                {user ? (
                  <button
                    onClick={handleLogout}
                    className="flex items-center w-full px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut size={19} className="mr-3" />
                    <span>Logout</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={() => { setIsSidebarOpen(false); navigate('/login'); }}
                      className="btn-primary w-full text-sm"
                    >
                      Login / Sign Up
                    </button>
                    <button
                      onClick={() => { setIsSidebarOpen(false); navigate('/admin'); }}
                      className="btn-secondary w-full text-sm inline-flex items-center justify-center gap-2"
                    >
                      <ShieldCheck size={16} className="text-primary" />
                      Admin Login
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden w-full">
        {/* Top Navbar */}
        <header className="h-14 sm:h-16 bg-dark-card border-b border-dark-border flex items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-6 z-[100] sticky top-0">
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open menu"
              className="p-2 -ml-1 rounded-lg hover:bg-dark-cardHover text-dark-muted hover:text-dark-text transition-colors"
            >
              <Menu size={21} />
            </button>
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-xs sm:text-sm text-white shrink-0">
                NV
              </div>
              <span className="text-base sm:text-lg font-bold text-dark-text tracking-tight whitespace-nowrap sm:hidden lg:block">
                NoteVault Pro
              </span>
            </div>
          </div>

          <GlobalSearch />

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => navigate('/search')}
              aria-label="Search"
              className="p-2 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-cardHover transition-colors sm:hidden"
            >
              <Search size={19} />
            </button>
            <nav className="hidden md:flex items-center gap-1 mr-1">
              {[
                { label: 'Courses', to: '/courses' },
                { label: 'About', to: '/about' },
                { label: 'Contact', to: '/contact' },
              ].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-primary bg-primary/10'
                        : 'text-dark-muted hover:text-dark-text hover:bg-dark-cardHover'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {!user && (
                <div className="flex items-center gap-2 ml-3 pl-4 border-l border-dark-border">
                  <button
                    onClick={() => navigate('/admin')}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-dark-muted hover:text-primary hover:bg-dark-cardHover inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ShieldCheck size={15} />
                    Admin
                  </button>
                  <button
                    onClick={() => navigate('/login')}
                    className="btn-primary text-sm py-2 px-4"
                  >
                    Login
                  </button>
                </div>
              )}
              {user?.role === 'admin' && (
                <button
                  onClick={() => navigate('/admin')}
                  className="ml-2 px-3 py-2 rounded-lg text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 inline-flex items-center gap-1.5 transition-colors"
                >
                  <ShieldCheck size={15} />
                  Admin Panel
                </button>
              )}
            </nav>

            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-cardHover transition-colors"
            >
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            {user && (
              <>
                <div className="relative" ref={notificationRef}>
                  <button
                    onClick={handleNotificationClick}
                    aria-label="Notifications"
                    className="relative p-2 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-cardHover transition-colors"
                  >
                    <Bell size={19} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border border-dark-card"></span>
                    )}
                  </button>

                  <AnimatePresence>
                    {showNotifications && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-80 sm:w-96 bg-dark-card border border-dark-border rounded-xl shadow-lg overflow-hidden z-50"
                      >
                        <div className="px-4 py-3 border-b border-dark-border flex justify-between items-center bg-dark-bg">
                          <h3 className="font-semibold text-sm text-dark-text">Notifications</h3>
                          <span className="text-xs font-medium px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                            {unreadCount} New
                          </span>
                        </div>
                        <div className="max-h-[360px] overflow-y-auto">
                          {notifications.length > 0 ? (
                            notifications.map(notification => {
                              const isUnread = !notification.readBy.includes(user._id);
                              return (
                                <div
                                  key={notification._id}
                                  onClick={() => {
                                    setShowNotifications(false);
                                    if (notification.link) navigate(notification.link);
                                  }}
                                  className={`p-4 border-b border-dark-border hover:bg-dark-cardHover transition-colors cursor-pointer flex gap-3 ${isUnread ? 'bg-primary/5' : ''}`}
                                >
                                  <div className="mt-1.5">
                                    <div className={`w-2 h-2 rounded-full ${isUnread ? 'bg-primary' : 'bg-transparent'}`}></div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className={`text-sm mb-0.5 ${isUnread ? 'font-semibold text-dark-text' : 'font-medium text-dark-text'}`}>
                                      {notification.title}
                                    </p>
                                    <p className="text-xs text-dark-muted mb-1.5 leading-relaxed">
                                      {notification.message}
                                    </p>
                                    <p className="text-[11px] text-dark-muted">
                                      {new Date(notification.createdAt).toLocaleDateString()} at {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="p-8 text-center text-dark-muted">
                              <Bell className="mx-auto mb-2 opacity-30" size={28} />
                              <p className="text-sm font-medium">No notifications yet</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-2.5 pl-2 border-l border-dark-border">
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-semibold text-dark-text leading-tight">{user.name}</p>
                    <p className="text-xs text-dark-muted">{user.role === 'admin' ? 'Administrator' : 'Student'}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-sm text-primary">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main id="main-scroll" className="flex-1 overflow-y-auto px-3.5 py-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
