import React from 'react';
import { CalendarDays, MessageCircle, Shield, User, Users, X } from 'lucide-react';
import { t } from '../i18n';
import { useApp } from '../store/AppContext';
import { navigate } from '../utils/router';
import { BrandMark } from './Shared';

interface ShellProps {
  activePath: string;
  children: React.ReactNode;
}

function getActiveNav(path: string): string {
  if (path.startsWith('/komunitas') || path.startsWith('/iuran')) return 'komunitas';
  if (path.startsWith('/chat')) return 'chat';
  if (path.startsWith('/pemain') || path.startsWith('/klasemen')) return 'pemain';
  if (
    path.startsWith('/saya') ||
    path.startsWith('/admin') ||
    path.startsWith('/masuk') ||
    path.startsWith('/bantuan') ||
    path.startsWith('/notifikasi')
  ) {
    return 'saya';
  }
  return 'mabar';
}

export const Shell: React.FC<ShellProps> = ({ activePath, children }) => {
  const { state, toasts, dismissToast } = useApp();
  const activeNav = getActiveNav(activePath);
  const lang = state.language;
  const unreadChat = state.chats.reduce((acc, c) => acc + c.unread, 0);

  const navItems = [
    { key: 'mabar', href: '/', label: t(lang, 'navMabar'), icon: CalendarDays },
    { key: 'komunitas', href: '/komunitas', label: t(lang, 'navKomunitas'), icon: Shield },
    { key: 'chat', href: '/chat', label: t(lang, 'navPesan'), icon: MessageCircle, badge: unreadChat },
    { key: 'pemain', href: '/pemain', label: t(lang, 'navPemain'), icon: Users },
    { key: 'saya', href: '/saya', label: t(lang, 'navSaya'), icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb] text-[#131b2c] dark:bg-[#070a10] dark:text-[#f2f5fa]">
      {/* Desktop & Mobile Top Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-40 h-12 md:h-16 border-b border-[#dde4ee] dark:border-[#1f2b3e] bg-white/90 dark:bg-[#0b111c]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            aria-label="B-SCORE beranda"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-display italic font-extrabold text-2xl tracking-tight leading-none text-[#0e172a] dark:text-white">
              B-SCORE
            </span>
          </a>

          {/* Zone 2: 5 clean single-line text nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <a
                  key={item.key}
                  href={`#${item.href}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-1.5 py-5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#0e172a] dark:text-white'
                      : 'text-[#526077] hover:text-[#131b2c] dark:text-[#94a3b8] dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="font-mono text-[11px] font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                      ({item.badge})
                    </span>
                  ) : null}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#198744] dark:bg-[#d4ff33]" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <a
              href="#/skor-instan"
              onClick={(e) => {
                e.preventDefault();
                navigate('/skor-instan');
              }}
              className="inline-flex items-center justify-center h-9 md:h-10 px-4 md:px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              {t(lang, 'ctaScore')}
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 pt-5 pb-20 md:py-8">
        {children}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#dde4ee] dark:border-[#1f2b3e] bg-white/60 dark:bg-[#0b111c]/60">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-6 text-xs text-[#526077] dark:text-[#94a3b8]">
          <span>B-SCORE · Platform komunitas badminton dan padel</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Admin CMS
            </button>
            <button type="button" onClick={() => navigate('/bantuan')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Pusat Bantuan
            </button>
            <button type="button" onClick={() => navigate('/klasemen')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Klasemen
            </button>
            <button type="button" onClick={() => navigate('/tayang')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Layar Tayang
            </button>
            <button type="button" onClick={() => navigate('/siaran')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Siaran OBS
            </button>
            <button type="button" onClick={() => navigate('/analisis')} className="hover:text-[#131b2c] dark:hover:text-white whitespace-nowrap">
              Analisis Reli
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px + 48px top = 104px, <= 15% of mobile viewport) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-[#dde4ee] dark:border-[#1f2b3e] bg-white/95 dark:bg-[#0b111c]/95 backdrop-blur-md grid grid-cols-5"
        aria-label="Navigasi bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.key;
          return (
            <a
              key={item.key}
              href={`#${item.href}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.href);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#198744] dark:text-[#d4ff33]'
                  : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="truncate max-w-full px-1">{item.label}</span>
              {item.badge ? (
                <span className="absolute top-1.5 right-4 font-mono text-[9px] font-bold text-[#198744] dark:text-[#d4ff33]">
                  {item.badge}
                </span>
              ) : null}
            </a>
          );
        })}
      </nav>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-18 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm"
          role="status"
          aria-live="polite"
        >
          {toasts.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#1f2b3e] bg-[#0e172a] text-white px-4 py-3 text-sm"
            >
              <span>{item.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Tutup notifikasi"
                className="text-white/60 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
