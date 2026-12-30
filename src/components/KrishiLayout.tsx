import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  Sparkles,
  Sprout,
  Store,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type { KrishiNotificationRecord, KrishiRoute, Language } from '../types/krishi';
import { t } from '../data/krishiTranslations';

interface KrishiLayoutProps {
  lang: Language;
  onToggleLang: () => void;
  route: KrishiRoute;
  onNavigate: (route: KrishiRoute) => void;
  farmerName: string;
  notifications: KrishiNotificationRecord[];
  onNotificationAction: (id: string, status: 'completed' | 'dismissed') => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: KrishiRoute; ne: string; en: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', ne: 'गृह (ड्यासबोर्ड)', en: 'Home', icon: LayoutDashboard },
  { id: 'voice', ne: 'बोलेर सोध्नुहोस्', en: 'Live AI Call', icon: PhoneCall },
  { id: 'crops', ne: 'मेरा बालीहरू', en: 'My Crops', icon: Sprout },
  { id: 'activities', ne: 'मल र कामकाज', en: 'Farm Logs', icon: ClipboardList },
  { id: 'advisor', ne: 'एआई र फोटो जाँच', en: 'AI & Photo Check', icon: Sparkles },
  { id: 'weather', ne: 'मौसम जानकारी', en: 'Weather', icon: CloudSun },
  { id: 'market', ne: 'बजार भाउ', en: 'Market Prices', icon: Store },
  { id: 'expert', ne: 'विशेषज्ञ परामर्श', en: 'Experts', icon: Users },
  { id: 'analytics', ne: 'प्रगति रिपोर्ट', en: 'Reports', icon: BarChart3 },
  { id: 'profile', ne: 'मेरो प्रोफाइल', en: 'Profile', icon: UserCircle2 },
];

export const KrishiLayout: React.FC<KrishiLayoutProps> = ({
  lang,
  onToggleLang,
  route,
  onNavigate,
  farmerName,
  notifications,
  onNotificationAction,
  onSignOut,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => n.status === 'unread');
  const activeItem = NAV_ITEMS.find((n) => n.id === route) ?? NAV_ITEMS[0];

  const handleNav = (id: KrishiRoute) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#1d2820] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#e0e5dc] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#e8ece4] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1b6b44] text-white flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold leading-tight text-[#1d2820]">
              {t(lang, 'कृषि (KRISHI)', 'KRISHI (कृषि)')}
            </div>
            <div className="text-[11px] text-[#4f5e53] truncate">
              {t(lang, 'बाली प्रगति निगरानी', 'Crop Progress Monitor')}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const isVoice = item.id === 'voice';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-medium transition-colors text-left ${
                  active
                    ? isVoice
                      ? 'bg-[#1b6b44] text-white font-bold shadow-sm'
                      : 'bg-[#e6f3ec] text-[#145234] font-bold'
                    : isVoice
                      ? 'bg-[#edf7f1] text-[#145234] font-bold border border-[#b7dac5] hover:bg-[#dff1e6]'
                      : 'text-[#4f5e53] hover:bg-[#f2f5f0] hover:text-[#1d2820]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{t(lang, item.ne, item.en)}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#e8ece4] space-y-2">
          <div className="px-3 py-2 rounded-xl bg-[#f6f8f4] text-xs">
            <div className="text-[#4f5e53] text-[10px]">{t(lang, 'किसान खाता', 'Signed in')}</div>
            <div className="font-semibold text-[#1d2820] truncate">{farmerName}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#4f5e53] hover:bg-[#fdeeee] hover:text-[#b91c1c] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t(lang, 'साइन आउट', 'Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/35"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-white h-full flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-[#e8ece4] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1b6b44] text-white flex items-center justify-center">
                  <Sprout className="w-5 h-5" />
                </div>
                <span className="font-bold text-base">KRISHI (कृषि)</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-[#f2f5f0]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-left ${
                      active ? 'bg-[#e6f3ec] text-[#145234] font-semibold' : 'text-[#4f5e53] hover:bg-[#f2f5f0]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{t(lang, item.ne, item.en)}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#e8ece4]">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#b91c1c] bg-[#fdeeee]"
              >
                <LogOut className="w-4 h-4" />
                <span>{t(lang, 'साइन आउट', 'Sign Out')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e0e5dc] px-4 lg:px-7 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#dce3d8] bg-white hover:bg-[#f2f5f0]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#1d2820] truncate">
                {t(lang, activeItem.ne, activeItem.en)}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {route !== 'voice' && (
              <button
                type="button"
                onClick={() => handleNav('voice')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#1b6b44] hover:bg-[#145234] text-white text-xs font-bold shadow-sm transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                <span className="hidden sm:inline">{t(lang, 'बोलेर सोध्नुहोस्', 'Call AI')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-[#dce3d8] bg-white hover:bg-[#f2f5f0] text-xs font-bold"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ne' ? 'EN' : 'ने'}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="min-h-[38px] min-w-[38px] rounded-xl border border-[#dce3d8] bg-white hover:bg-[#f2f5f0] inline-flex items-center justify-center relative"
                aria-label={t(lang, 'सूचनाहरू', 'Notifications')}
              >
                <Bell className="w-4 h-4 text-[#1d2820]" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#b91c1c] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifs.length > 9 ? '9+' : unreadNotifs.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-12 w-[calc(100vw-2rem)] sm:w-96 bg-white border border-[#dce3d8] rounded-2xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#e8ece4] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1d2820]">
                      {t(lang, 'सूचना र सम्झना', 'Notifications & Reminders')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="p-1 rounded-lg hover:bg-[#f2f5f0]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#eef1eb]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#4f5e53]">
                        {t(lang, 'अहिले कुनै सूचना छैन।', 'No notifications right now.')}
                      </div>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 space-y-2 ${n.status === 'unread' ? 'bg-[#f8fbf9]' : 'bg-white opacity-70'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#1d2820]">{n.title}</div>
                              {n.body && <p className="text-[11px] text-[#4f5e53] mt-0.5 leading-relaxed">{n.body}</p>}
                              {n.dueDate && (
                                <div className="text-[10px] font-mono text-[#1b6b44] mt-1">{n.dueDate}</div>
                              )}
                            </div>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                                n.priority === 'high'
                                  ? 'bg-[#fdeeee] text-[#b91c1c]'
                                  : n.priority === 'medium'
                                    ? 'bg-[#fef6e7] text-[#b45309]'
                                    : 'bg-[#e6f3ec] text-[#145234]'
                              }`}
                            >
                              {n.type}
                            </span>
                          </div>
                          {n.status === 'unread' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => onNotificationAction(n.id, 'completed')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e6f3ec] text-[#145234] text-[11px] font-semibold hover:bg-[#d2ebd9]"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{t(lang, 'सम्पन्न', 'Done')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onNotificationAction(n.id, 'dismissed')}
                                className="px-2.5 py-1 rounded-lg border border-[#dce3d8] text-[#4f5e53] text-[11px] font-medium hover:bg-[#f2f5f0]"
                              >
                                {t(lang, 'हटाउनुहोस्', 'Dismiss')}
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main key={route} className="animate-sk-page flex-1 px-4 lg:px-7 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Nav (5 farmer-friendly thumb targets with prominent Call AI button) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#e0e5dc] px-1.5 pt-1.5 pb-safe grid grid-cols-5 items-end">
          {[
            { id: 'dashboard' as KrishiRoute, ne: 'गृह', en: 'Home', icon: LayoutDashboard },
            { id: 'crops' as KrishiRoute, ne: 'बाली', en: 'Crops', icon: Sprout },
            { id: 'voice' as KrishiRoute, ne: 'कल', en: 'Call AI', icon: PhoneCall },
            { id: 'activities' as KrishiRoute, ne: 'कामकाज', en: 'Logs', icon: ClipboardList },
            { id: 'weather' as KrishiRoute, ne: 'मौसम', en: 'Weather', icon: CloudSun },
          ].map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const isCenterCall = item.id === 'voice';
            if (isCenterCall) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className="flex flex-col items-center justify-center -mt-5 pb-1"
                  aria-label={t(lang, 'बोलेर सोध्नुहोस्', 'Live AI Voice Call')}
                >
                  <span
                    className={`w-13 h-13 rounded-full flex items-center justify-center shadow-lg border-4 border-white transition-transform active:scale-95 ${
                      active ? 'bg-[#145234]' : 'bg-[#1b6b44]'
                    } text-white`}
                  >
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="text-[11px] font-bold text-[#145234] mt-0.5">
                    {t(lang, item.ne, item.en)}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[11px] font-bold ${
                  active ? 'text-[#1b6b44]' : 'text-[#4f5e53]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{t(lang, item.ne, item.en)}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
