import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, User, Settings, LogOut, Menu, X, Home, MessageCircle, Plus, Moon, Sun, ShoppingCart, Tractor, Leaf, Briefcase, Globe, Layout } from 'lucide-react';
// -----------------------------------------------------------
// 💡 NEW: Import useTranslation for internationalization
import { useTranslation } from 'react-i18next'; 
// -----------------------------------------------------------

// 💡 NEW: Import the useAuth hook to access user state globally
import { useAuth } from '../../context/AuthContext'; 

// --- MOCK DATA (Only keeping notifications) ---
// 💡 NOTE: The text here should also be wrapped in t() if it were dynamic (e.g., loaded from API).
// For static mock data, we will wrap it here for now. If you fetch this from the backend, 
// you'll need to translate the API response text *before* displaying it.
const mockNotifications = [
  { id: 1, text: 'Your produce "Organic Tomatoes" was approved!', read: false },
  { id: 2, text: 'John commented on your listing.', read: true },
  { id: 3, text: 'You have a new buyer inquiry.', read: false },
];
// ---------------------------------------------

// 💡 Props adjusted: We only need isDark and toggleTheme now, as auth is via context.
const Header = ({ isDark, toggleTheme }) => { 
  const location = useLocation();
  const navigate = useNavigate();
  
  // -----------------------------------------------------------
  // 💡 NEW: Get the translation function (t) and i18n instance
  const { t, i18n } = useTranslation(); 
  // -----------------------------------------------------------

  // 💡 FIX 1: Use the Context state for user and auth status
  const { user, isAuthenticated, logout, demoLogin } = useAuth();
  
  const [notifications, setNotifications] = useState(mockNotifications);
  const [searchQuery, setSearchQuery] = useState('');

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);

  const profileDropdownRef = useRef(null);
  const notificationsDropdownRef = useRef(null);
  const languageDropdownRef = useRef(null);

  const useClickOutsideLogic = (ref, handler) => {
    const listener = useCallback((event) => {
      if (!ref.current || ref.current.contains(event.target)) {
        return;
      }
      handler(event);
    }, [ref, handler]);
    
    useEffect(() => {
      document.addEventListener('mousedown', listener);
      document.addEventListener('touchstart', listener);
      return () => {
        document.removeEventListener('mousedown', listener);
        document.removeEventListener('touchstart', listener);
      };
    }, [listener]);
  };
  
  useClickOutsideLogic(profileDropdownRef, () => setIsProfileOpen(false));
  useClickOutsideLogic(notificationsDropdownRef, () => setIsNotificationsOpen(false));
  useClickOutsideLogic(languageDropdownRef, () => setIsLanguageOpen(false));

  // Theme initialization is now handled via prop from App.jsx
  
  const getUnreadNotificationCount = () => notifications.filter(n => !n.read).length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setIsMenuOpen(false);
    }
  };

  // -----------------------------------------------------------
  // 💡 NEW: Function to change language on click
  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };
  // -----------------------------------------------------------

  // 💡 FIX 2: Use the context logout function
  const handleLogout = () => {
    logout(); 
    setIsProfileOpen(false);
    navigate('/');
  };

  const handleProtectedNavigation = (e) => {
    if (!isAuthenticated) {
      e.preventDefault();
      navigate('/login');
    }
    setIsMenuOpen(false);
  };

  const markNotificationAsRead = (id) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  // 💡 FIX 3: Dynamic dashboard based on 'user?.role' from context
  const getDashboardInfo = () => {
    // All authenticated users go to main dashboard
    return { name: t('Dashboard'), href: '/dashboard', icon: Briefcase };
  };

  const dashboardInfo = isAuthenticated 
    ? getDashboardInfo() 
    : { name: t('Dashboard'), href: '/login', icon: User };

  const clientDashboardInfo = { name: t('Client'), href: '/client-dashboard', icon: Layout };

  const navItems = [
    { name: t('Home'), href: '/', icon: Home, isProtected: false },
    { name: t('Marketplace'), href: '/marketplace', icon: Briefcase, isProtected: false },
    { name: dashboardInfo.name, href: dashboardInfo.href, icon: dashboardInfo.icon, isProtected: true },
    { name: clientDashboardInfo.name, href: clientDashboardInfo.href, icon: clientDashboardInfo.icon, isProtected: true }
  ];

  const unreadCount = getUnreadNotificationCount();
  
  // Custom Hook to prevent body scrolling when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : 'auto';
    return () => {
        document.body.style.overflow = 'auto'; // Cleanup
    };
  }, [isMenuOpen]);

  // Inline component for the link buttons to simplify the JSX
  const DropdownItem = ({ to, onClick, icon: Icon, children, isLogout = false }) => (
      <Link 
          to={to} 
          onClick={() => {
            onClick(); // Execute passed-in click handler
            setIsProfileOpen(false); // Close dropdown on navigation
          }} 
          className={`flex items-center gap-3 px-4 py-3 transition-colors ${
              isLogout 
              ? 'text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20' 
              : 'text-gray-700 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-gray-800'
          }`}
      >
          <Icon className="w-4 h-4" />
          <span>{children}</span>
      </Link>
  );


  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 transition-colors duration-500`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 lg:h-20">
          
          {/* Group 1: Logo and Desktop Nav Links */}
          <div className="flex items-center space-x-8">

            {/* Left: Logo */}
            <motion.div whileHover={{ scale: 1.02 }} className="flex items-center gap-3 flex-shrink-0">
              <Link to="/" className="flex items-center gap-3">
                {/* Logo Icon - Now Indigo for tech feel */}
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <Briefcase className="w-6 h-6 text-white"/>
                </div>
                <div className="hidden sm:block">
                  {/* Brand Name */}
                  <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter transition-colors duration-500">{t('BidBuddy')}</span>
                  <div className="text-[10px] text-indigo-500 dark:text-indigo-400 -mt-1 font-black uppercase tracking-[0.2em] transition-colors duration-500">{t('AI-Powered Workspace')}</div>
                </div>
              </Link>
            </motion.div>

            {/* Center: Desktop Navigation (Pill-shaped, Indigo Active Match) */}
            <div className="hidden lg:flex items-center space-x-1 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
              {navItems.map((item, index) => {
                const isActive = location.pathname === item.href;
                const linkProps = (item.isProtected && !isAuthenticated)
                  ? { to: '/login', onClick: handleProtectedNavigation }
                  : { to: item.href };

                return (
                  <Link
                    key={index}
                    {...linkProps}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all duration-300 font-bold text-xs uppercase tracking-widest
                      ${isActive
                        ? 'text-white bg-indigo-600 shadow-lg shadow-indigo-500/40'
                        : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Group 2: Actions - Search, Notifications, Profile/Auth */}
          <div className="flex items-center gap-3">

            {/* Search Bar (Desktop) */}
            <div className="hidden md:block relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('Search projects...')}
                  className="w-64 pl-9 pr-3 py-2.5 text-xs font-bold bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-all duration-200"
                />
              </form>
            </div>
            
            {/* ----------------------------------------------------------- */}
            {/* Premium Language Dropdown (Desktop) */}
            <div className="relative" ref={languageDropdownRef}>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsLanguageOpen(!isLanguageOpen)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all text-slate-700 dark:text-slate-300 hover:border-indigo-500"
                >
                    <Globe className="w-4 h-4 text-indigo-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{i18n.language.toUpperCase()}</span>
                </motion.button>

                {isLanguageOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden py-2 max-h-[400px] overflow-y-auto z-[60]"
                    >
                        {[
                            { id: 'en', label: 'English' },
                            { id: 'kn', label: 'ಕನ್ನಡ' },
                            { id: 'hi', label: 'हिंदी' },
                            { id: 'ta', label: 'தமிழ்' },
                            { id: 'te', label: 'తెలుగు' },
                            { id: 'mr', label: 'मराठी' },
                            { id: 'bn', label: 'বাংলা' },
                            { id: 'ml', label: 'മലയാളം' },
                            { id: 'gu', label: 'ગુજરાતી' }
                        ].map((lang) => (
                            <button
                                key={lang.id}
                                onClick={() => {
                                    changeLanguage(lang.id);
                                    setIsLanguageOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2 text-xs font-bold transition-colors ${
                                    i18n.language === lang.id 
                                    ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20' 
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                {lang.label}
                            </button>
                        ))}
                    </motion.div>
                )}
            </div>
            {/* ----------------------------------------------------------- */}

            {/* Theme Toggle */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              title={t(`Switch to ${isDark ? 'light' : 'dark'} mode`)}
              className="p-2.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-amber-400 transition-colors rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hidden md:block"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </motion.button>

            {/* Conditional rendering based on authentication state (using context) */}
            {isAuthenticated ? (
              <>
                {/* Notifications */}
                <div className="relative dropdown" ref={notificationsDropdownRef}>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                    className="relative p-2 text-gray-600 dark:text-gray-400 hover:text-green-700 dark:hover:text-amber-400 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold"
                      >
                        {unreadCount}
                      </motion.span>
                    )}
                  </motion.button>
                  {isNotificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white dark:bg-gray-900 rounded-xl border border-green-200 dark:border-gray-700 shadow-xl"
                    >
                      {notifications.length > 0 ? (
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {notifications.map(notification => (
                            <div
                              key={notification.id}
                              onClick={() => markNotificationAsRead(notification.id)}
                              className={`p-4 transition-colors ${!notification.read ? 'bg-lime-50 dark:bg-gray-800' : 'bg-white dark:bg-gray-900'} hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer`}
                            >
                              <p className={`text-sm ${!notification.read ? 'font-medium text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                                {/* 💡 WRAPPED TEXT: Notification content */}
                                {t(notification.text)} 
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-gray-400">
                          <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                          {/* 💡 WRAPPED TEXT: No notifications yet */}
                          <p>{t('No notifications yet')}</p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>

                {/* Profile Avatar */}
                <div className="relative dropdown" ref={profileDropdownRef}>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-black text-xs">
                      {user?.name?.charAt(0) || 'U'} 
                    </div>
                  </motion.button>
                  {isProfileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
                    >
                      <div className="p-5 bg-slate-50 dark:bg-slate-800/50">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-black text-lg">
                            {user?.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{user?.name}</p>
                            <p className="text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">{t(user?.role)}</p>
                          </div>
                        </div>
                      </div>
                      <div className="py-2">
                        <DropdownItem to="/profile" onClick={() => {}} icon={User}>{t('Workspace Profile')}</DropdownItem>
                        <DropdownItem to="/settings" onClick={() => {}} icon={Settings}>{t('Preferences')}</DropdownItem>
                        <hr className="my-2 border-slate-100 dark:border-slate-800" />
                        <DropdownItem to="#" onClick={handleLogout} icon={LogOut} isLogout={true}>{t('Terminate Session')}</DropdownItem>
                      </div>
                    </motion.div>
                  )}
                </div>
              </>
            ) : (
              /* Auth Buttons (Renders if isAuthenticated is false) */
              <div className="hidden lg:flex items-center gap-4">
                <button onClick={() => navigate('/login')} className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors font-bold text-sm">
                  {t('LOGIN')}
                </button>
                <button 
                  onClick={demoLogin} 
                  className="bg-slate-800 text-white px-5 py-2.5 rounded-xl hover:bg-slate-700 transition-all font-black text-[10px] border border-slate-700 uppercase tracking-widest"
                >
                  {t('DEMO ACCOUNT')}
                </button>
                <button onClick={() => navigate('/signup')} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-all font-black text-sm shadow-lg shadow-indigo-500/30 uppercase tracking-widest">
                  {t('JOIN NOW')}
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 text-gray-600 dark:text-gray-400 hover:text-green-700 dark:hover:text-lime-400 transition-colors rounded-full hover:bg-green-100 dark:hover:bg-gray-700"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="lg:hidden border-t border-gray-200 dark:border-gray-700 py-4 overflow-y-auto max-h-[calc(100vh-64px)]">
            {/* Mobile Search */}
            <div className="mb-4">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  // 💡 WRAPPED TEXT: Search produce...
                  placeholder={t('Search projects...')}
                  className="w-full pl-12 pr-4 py-3 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:border-green-600 focus:outline-none"
                />
              </form>
            </div>
            
            {/* ----------------------------------------------------------- */}
            {/* 💡 NEW UI ELEMENT: Language Switcher Buttons (Mobile View) */}
            {/* Mobile Language Selection */}
            <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700 mb-4 overflow-x-auto">
                <div className="flex gap-2 pb-2">
                    {[
                        { id: 'en', label: 'EN' },
                        { id: 'kn', label: 'KN' },
                        { id: 'hi', label: 'HI' },
                        { id: 'ta', label: 'TA' },
                        { id: 'te', label: 'TE' },
                        { id: 'mr', label: 'MR' },
                        { id: 'bn', label: 'BN' },
                        { id: 'ml', label: 'ML' },
                        { id: 'gu', label: 'GU' }
                    ].map((lang) => (
                        <button
                            key={lang.id}
                            onClick={() => changeLanguage(lang.id)}
                            className={`flex-shrink-0 px-3 py-1 rounded-lg text-[10px] font-black tracking-widest transition-all ${
                                i18n.language === lang.id 
                                ? 'bg-indigo-600 text-white' 
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}
                        >
                            {lang.label}
                        </button>
                    ))}
                </div>
            </div>
            {/* ----------------------------------------------------------- */}

            {/* Mobile Navigation */}
            <div className="space-y-2">
              {navItems.map((item, index) => {
                const isActive = location.pathname === item.href;
                const linkProps = (item.isProtected && !isAuthenticated)
                  ? { to: '/login', onClick: handleProtectedNavigation }
                  : { to: item.href, onClick: () => setIsMenuOpen(false) };

                return (
                  <Link
                    key={index}
                    {...linkProps}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium
                      ${isActive
                        ? 'text-white bg-green-700'
                        : 'text-gray-700 dark:text-gray-300 hover:text-green-700 dark:hover:text-green-400 hover:bg-green-100 dark:hover:bg-gray-800'
                      }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {/* Name is already translated from navItems array */}
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>

            {/* Mobile Auth */}
            {!isAuthenticated && (
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-4 space-y-2">
                <button onClick={() => {navigate('/login'); setIsMenuOpen(false);}} className="w-full block text-center py-3 text-gray-700 dark:text-gray-300 hover:text-green-700 dark:hover:text-green-300 transition-colors font-medium rounded-lg">
                  {t('Login')}
                </button>
                <button onClick={() => {demoLogin(); setIsMenuOpen(false);}} className="w-full block text-center bg-slate-800 text-white py-3 border border-slate-700 rounded-lg font-black uppercase tracking-widest text-xs hover:bg-slate-700 transition-colors">
                  {t('DEMO ACCOUNT')}
                </button>
                <button onClick={() => {navigate('/signup'); setIsMenuOpen(false);}} className="w-full block text-center bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition-colors">
                  {t('Join BidBuddy')}
                </button>
              </div>
            )}
            
            {/* If authenticated, show mobile sign out */}
            {isAuthenticated && (
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-4">
                <button onClick={handleLogout} className="w-full flex items-center justify-center gap-3 py-3 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-bold">
                  <LogOut className="w-5 h-5" />
                  {/* 💡 WRAPPED TEXT: Sign Out */}
                  <span>{t('Sign Out')}</span>
                </button>
              </div>
            )}

          </motion.div>
        )}
      </div>
    </motion.header>
  );
};

export default Header;