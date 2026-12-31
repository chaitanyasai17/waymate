import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage, countriesData } from '../context/LanguageContext';
import WayMateLogo from './WayMateLogo';
import { Bell, LogOut, Menu, X, Search, ChevronRight, Globe } from 'lucide-react';

export default function Navbar() {
  const { user, logout, notifications, markNotificationsAsRead } = useAuth();
  const { activeCountry, changeCountryAndLanguage, t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [miniOrigin, setMiniOrigin] = useState('');
  const [miniDestination, setMiniDestination] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setShowNotifications(false);
        setShowProfileMenu(false);
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setShowProfileMenu(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const handleMiniSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (miniOrigin) params.append('origin', miniOrigin);
    if (miniDestination) params.append('destination', miniDestination);
    setShowSearchDropdown(false);
    setMiniOrigin('');
    setMiniDestination('');
    navigate(`/search?${params.toString()}`);
  };

  const handleCountrySelect = (country) => {
    changeCountryAndLanguage(country);
    setShowLanguageModal(false);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const isActive = (path) => location.pathname === path;

  return (
    <nav
      ref={navRef}
      className="sticky top-0 z-50 bg-[#f6f4ef]/95 backdrop-blur-sm border-b border-[#1b1917]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Left: Logo + quiet navigation */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center focus:outline-none">
              <WayMateLogo size="md" />
            </Link>

            <div className="hidden md:flex items-center gap-6">
              <Link
                to="/search"
                className={`text-[14px] font-medium transition-colors ${
                  isActive('/search')
                    ? 'text-[#1b1917]'
                    : 'text-[#57534e] hover:text-[#1b1917]'
                }`}
              >
                {t('find_a_ride')}
              </Link>
              <a
                href="/#how-it-works"
                className="text-[14px] font-medium text-[#57534e] hover:text-[#1b1917] transition-colors"
              >
                {t('how_it_works')}
              </a>
              <a
                href="/#escrow"
                className="text-[14px] font-medium text-[#57534e] hover:text-[#1b1917] transition-colors"
              >
                Escrow
              </a>
            </div>
          </div>

          {/* Right: Quiet utility controls + single button */}
          <div className="hidden md:flex items-center gap-3">
            {/* Quick Search */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowSearchDropdown(!showSearchDropdown);
                  setShowNotifications(false);
                  setShowProfileMenu(false);
                }}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-[#57534e] hover:text-[#1b1917] hover:bg-[#efece6] press cursor-pointer"
                title={t('find_a_ride')}
                aria-label="Quick search"
              >
                <Search className="h-4 w-4" strokeWidth={1.5} />
              </button>

              {showSearchDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-overlay border border-[#1b1917]/10 p-4 z-50 animate-modal-in">
                  <form onSubmit={handleMiniSearchSubmit} className="space-y-3 text-left">
                    <p className="text-[12px] font-medium text-[#57534e]">Quick search</p>
                    <div>
                      <label className="text-[12px] text-[#78716c] block mb-1">{t('origin')}</label>
                      <input
                        type="text"
                        required
                        placeholder="Mumbai"
                        value={miniOrigin}
                        onChange={(e) => setMiniOrigin(e.target.value)}
                        className="w-full px-3 h-9 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] text-[#78716c] block mb-1">{t('destination')}</label>
                      <input
                        type="text"
                        required
                        placeholder="Pune"
                        value={miniDestination}
                        onChange={(e) => setMiniDestination(e.target.value)}
                        className="w-full px-3 h-9 rounded-lg bg-[#f6f4ef] border border-[#1b1917]/10 focus:bg-white focus:border-[#164e3b] text-[14px] text-[#1b1917]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full h-9 bg-[#164e3b] hover:bg-[#113d2e] text-white font-medium rounded-lg text-[14px] press cursor-pointer"
                    >
                      Search rides
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Language */}
            <button
              onClick={() => setShowLanguageModal(true)}
              className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-[#57534e] hover:text-[#1b1917] hover:bg-[#efece6] press cursor-pointer"
              title="Choose country and language"
            >
              <Globe className="h-4 w-4" strokeWidth={1.5} />
              <span className="font-mono text-[12px]">{activeCountry.code}</span>
            </button>

            {/* Notifications */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => {
                    const next = !showNotifications;
                    setShowNotifications(next);
                    setShowSearchDropdown(false);
                    setShowProfileMenu(false);
                    if (next && unreadCount > 0) {
                      markNotificationsAsRead();
                    }
                  }}
                  className="h-9 w-9 flex items-center justify-center rounded-lg text-[#57534e] hover:text-[#1b1917] hover:bg-[#efece6] press relative cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.5} />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#b42318]" />
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-overlay border border-[#1b1917]/10 py-2 z-50 max-h-96 overflow-y-auto animate-modal-in">
                    <div className="px-4 py-2 border-b border-[#1b1917]/8 flex justify-between items-center">
                      <span className="font-medium text-[#1b1917] text-[14px]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markNotificationsAsRead}
                          className="text-[12px] font-medium text-[#164e3b] hover:underline cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-[13px] text-[#78716c]">No notifications yet</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-4 border-b border-[#1b1917]/6 last:border-b-0 text-left ${
                            !n.is_read ? 'bg-[#eef3f0]/60' : ''
                          }`}
                        >
                          <p className="font-medium text-[13px] text-[#1b1917]">{n.title}</p>
                          <p className="text-[12px] text-[#57534e] mt-1 leading-relaxed">{n.message}</p>
                          <span className="text-[11px] font-mono text-[#78716c] mt-1.5 block">
                            {new Date(n.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            <span className="h-5 w-px bg-[#1b1917]/10 mx-1" aria-hidden="true" />

            {user ? (
              <>
                <Link
                  to="/driver-dashboard"
                  className="h-9 px-4 inline-flex items-center rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white font-medium text-[14px] press"
                >
                  {t('offer_a_ride')}
                </Link>

                <div className="relative">
                  <button
                    onClick={() => {
                      setShowProfileMenu(!showProfileMenu);
                      setShowNotifications(false);
                      setShowSearchDropdown(false);
                    }}
                    className="h-9 px-2.5 rounded-lg border border-[#1b1917]/12 bg-white hover:bg-[#efece6] flex items-center gap-2 text-[13px] font-medium text-[#1b1917] press cursor-pointer"
                  >
                    <span className="h-5 w-5 rounded bg-[#1b1917] text-[#f6f4ef] text-[11px] font-medium flex items-center justify-center">
                      {user.name?.charAt(0)?.toUpperCase()}
                    </span>
                    <span className="max-w-[96px] truncate hidden lg:inline">
                      {user.name?.split(' ')[0]}
                    </span>
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-overlay border border-[#1b1917]/10 py-1.5 z-50 animate-modal-in overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-[#1b1917]/8">
                        <p className="font-medium text-[#1b1917] text-[14px] truncate">{user.name}</p>
                        <p className="text-[12px] text-[#78716c] truncate">{user.email}</p>
                        <p className="text-[11px] font-mono text-[#57534e] mt-1 capitalize">{user.role}</p>
                      </div>

                      {(user.role === 'driver' || user.role === 'admin') && (
                        <Link
                          to="/driver-dashboard"
                          onClick={() => setShowProfileMenu(false)}
                          className="block px-4 py-2 text-[13px] font-medium text-[#1b1917] hover:bg-[#f6f4ef] transition-colors"
                        >
                          {t('driver_dashboard')}
                        </Link>
                      )}

                      {(user.role === 'passenger' || user.role === 'admin') && (
                        <Link
                          to="/passenger-dashboard"
                          onClick={() => setShowProfileMenu(false)}
                          className="block px-4 py-2 text-[13px] font-medium text-[#1b1917] hover:bg-[#f6f4ef] transition-colors"
                        >
                          {t('my_rides')}
                        </Link>
                      )}

                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setShowProfileMenu(false)}
                          className="block px-4 py-2 text-[13px] font-medium text-[#b42318] hover:bg-[#fbf1f1] transition-colors"
                        >
                          {t('admin_panel')}
                        </Link>
                      )}

                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-[13px] font-medium text-[#57534e] hover:bg-[#f6f4ef] hover:text-[#1b1917] transition-colors border-t border-[#1b1917]/8 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>{t('logout')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-2 py-1.5 text-[14px] font-medium text-[#57534e] hover:text-[#1b1917] transition-colors"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/driver-dashboard"
                  className="h-9 px-4 inline-flex items-center rounded-lg bg-[#164e3b] hover:bg-[#113d2e] text-white font-medium text-[14px] press"
                >
                  {t('offer_a_ride')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setShowLanguageModal(true)}
              className="h-9 px-2 inline-flex items-center gap-1 rounded-lg text-[#57534e] font-mono text-[12px]"
              title="Choose country and language"
            >
              <Globe className="h-4 w-4" strokeWidth={1.5} />
              <span>{activeCountry.code}</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="h-9 w-9 flex items-center justify-center rounded-lg text-[#1b1917] hover:bg-[#efece6]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#1b1917]/10 bg-[#f6f4ef] py-3 px-4 space-y-1 animate-fade-in">
          <Link to="/search" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg text-[14px] font-medium text-[#1b1917] hover:bg-[#efece6]">
            {t('find_a_ride')}
          </Link>
          <Link to="/driver-dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg text-[14px] font-medium text-[#1b1917] hover:bg-[#efece6]">
            {t('offer_a_ride')}
          </Link>

          {user && (user.role === 'driver' || user.role === 'admin') && (
            <Link to="/driver-dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg text-[14px] font-medium text-[#57534e] hover:bg-[#efece6]">
              {t('driver_dashboard')}
            </Link>
          )}
          {user && (user.role === 'passenger' || user.role === 'admin') && (
            <Link to="/passenger-dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg text-[14px] font-medium text-[#57534e] hover:bg-[#efece6]">
              {t('my_rides')}
            </Link>
          )}
          {user && user.role === 'admin' && (
            <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg text-[14px] font-medium text-[#b42318] hover:bg-[#fbf1f1]">
              {t('admin_panel')}
            </Link>
          )}

          {user ? (
            <div className="pt-2 mt-2 border-t border-[#1b1917]/10 space-y-1">
              <div className="px-3 py-2">
                <p className="text-[14px] font-medium text-[#1b1917]">{user.name}</p>
                <p className="text-[12px] text-[#78716c]">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full text-left py-2 px-3 rounded-lg text-[14px] font-medium text-[#57534e] hover:bg-[#efece6] flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
                <span>{t('logout')}</span>
              </button>
            </div>
          ) : (
            <div className="pt-3 mt-2 border-t border-[#1b1917]/10 flex gap-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 py-2 text-center rounded-lg border border-[#1b1917]/12 bg-white text-[14px] font-medium text-[#1b1917]">
                {t('login')}
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 py-2 text-center rounded-lg bg-[#164e3b] text-white text-[14px] font-medium">
                {t('signup')}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Language Modal */}
      {showLanguageModal && (
        <div className="fixed inset-0 bg-[#171513]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-overlay border border-[#1b1917]/10 max-h-[82vh] overflow-y-auto animate-modal-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-2xl font-normal text-[#1b1917]">
                Country and language
              </h3>
              <button
                onClick={() => setShowLanguageModal(false)}
                className="h-8 w-8 flex items-center justify-center rounded-lg text-[#57534e] hover:bg-[#efece6] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {countriesData.map((country, idx) => {
                const selected = activeCountry.code === country.code && activeCountry.lang === country.lang;
                return (
                  <button
                    key={idx}
                    onClick={() => handleCountrySelect(country)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                      selected ? 'bg-[#eef3f0] text-[#164e3b]' : 'hover:bg-[#f6f4ef] text-[#1b1917]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-[#78716c] w-6">{country.code}</span>
                      <div>
                        <p className="font-medium text-[13px] leading-tight">{country.name}</p>
                        <p className="text-[12px] text-[#78716c]">{country.label}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#78716c]" strokeWidth={1.5} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
