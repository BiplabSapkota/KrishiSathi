import React, { useState } from 'react';
import {
  Camera,
  CloudRain,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  PhoneCall,
  ShieldCheck,
  Sprout,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import type { Language, PageRoute, UserRole } from '../types/smartKrishi';
import { t } from '../data/translations';

interface LayoutProps {
  lang: Language;
  onToggleLang: () => void;
  role: UserRole;
  onToggleRole: (next: UserRole) => void;
  route: PageRoute;
  onNavigate: (route: PageRoute) => void;
  farmerName?: string;
  children: React.ReactNode;
}

interface NavItem {
  id: PageRoute;
  labelNe: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  expertOnly?: boolean;
}

const FARMER_NAV: NavItem[] = [
  { id: 'dashboard', labelNe: 'ड्यासबोर्ड', labelEn: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', labelNe: 'कृषि सहायक', labelEn: 'AI Assistant', icon: MessageSquareText },
  { id: 'voice', labelNe: 'भ्वाइस हेल्पलाइन', labelEn: 'Voice Helpline', icon: PhoneCall },
  { id: 'farm', labelNe: 'मेरो खेत', labelEn: 'My Farm', icon: Sprout },
  { id: 'crop-health', labelNe: 'बाली स्वास्थ्य', labelEn: 'Crop Health', icon: Camera },
  { id: 'weather', labelNe: 'मौसम', labelEn: 'Weather', icon: CloudRain },
  { id: 'market', labelNe: 'बजार मूल्य', labelEn: 'Market', icon: Store },
  { id: 'mentorship', labelNe: 'विशेषज्ञ सल्लाह', labelEn: 'Mentorship', icon: UserCheck },
];

const EXPERT_NAV: NavItem[] = [
  { id: 'expert', labelNe: 'विशेषज्ञ ड्यासबोर्ड', labelEn: 'Expert Portal', icon: ShieldCheck, expertOnly: true },
  { id: 'assistant', labelNe: 'कृषि सहायक', labelEn: 'AI Assistant', icon: MessageSquareText },
  { id: 'weather', labelNe: 'मौसम', labelEn: 'Weather', icon: CloudRain },
  { id: 'market', labelNe: 'बजार मूल्य', labelEn: 'Market', icon: Store },
];

const MOBILE_TABS: NavItem[] = [
  { id: 'dashboard', labelNe: 'गृह', labelEn: 'Home', icon: LayoutDashboard },
  { id: 'voice', labelNe: 'बोल्नुहोस्', labelEn: 'Talk', icon: PhoneCall },
  { id: 'weather', labelNe: 'मौसम', labelEn: 'Weather', icon: CloudRain },
  { id: 'market', labelNe: 'बजार', labelEn: 'Market', icon: Store },
  { id: 'crop-health', labelNe: 'फोटो जाँच', labelEn: 'Photo', icon: Camera },
];

export const Layout: React.FC<LayoutProps> = ({
  lang,
  onToggleLang,
  role,
  onToggleRole,
  route,
  onNavigate,
  farmerName,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = role === 'expert' ? EXPERT_NAV : FARMER_NAV;
  const currentItem = [...FARMER_NAV, ...EXPERT_NAV].find((item) => item.id === route);
  const pageTitle = currentItem
    ? t(lang, currentItem.labelNe, currentItem.labelEn)
    : t(lang, 'स्मार्ट कृषि', 'Smart Krishi');

  const handleNav = (id: PageRoute) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#f7f7f4] text-[#1f2a22]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#e2e5df] bg-white sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#e2e5df]">
          <button
            type="button"
            onClick={() => handleNav(role === 'expert' ? 'expert' : 'dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
              <rect width="28" height="28" rx="8" fill="#1b6b44" />
              <path
                d="M14 21V11M14 13C14 9.5 17 7 20.5 7C20.5 10.5 18 13 14 13ZM14 15.5C14 12.5 11.2 10 7.5 10C7.5 13.5 10.2 15.5 14 15.5Z"
                stroke="#ffffff"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            <span className="font-bold text-lg tracking-tight text-[#1f2a22] whitespace-nowrap">
              {t(lang, 'स्मार्ट कृषि', 'Smart Krishi')}
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#e6f2ec] text-[#145234]'
                    : 'text-[#526055] hover:bg-[#edf2ec] hover:text-[#1f2a22]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(lang, item.labelNe, item.labelEn)}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#e2e5df] space-y-3">
          <div className="text-xs text-[#526055] leading-snug">
            {t(lang, 'भूमिका (स्थानीय डेमो मोड)', 'Role (Local Demo Mode)')}
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#f0f2ed] rounded-lg">
            <button
              type="button"
              onClick={() => {
                onToggleRole('farmer');
                handleNav('dashboard');
              }}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                role === 'farmer'
                  ? 'bg-white text-[#1f2a22] shadow-sm'
                  : 'text-[#526055] hover:text-[#1f2a22]'
              }`}
            >
              {t(lang, 'किसान', 'Farmer')}
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleRole('expert');
                handleNav('expert');
              }}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                role === 'expert'
                  ? 'bg-white text-[#1d4e6f] shadow-sm'
                  : 'text-[#526055] hover:text-[#1f2a22]'
              }`}
            >
              {t(lang, 'विशेषज्ञ', 'Expert')}
            </button>
          </div>
          {farmerName && role === 'farmer' && (
            <div className="text-xs text-[#526055] truncate pt-1">
              {farmerName}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (compact on mobile <= 52px to stay well under 15% cap) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-[60px] bg-white/95 backdrop-blur-sm border-b border-[#e2e5df] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t(lang, 'मेनु खोल्नुहोस्', 'Open menu')}
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-lg text-[#1f2a22] hover:bg-[#edf2ec]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base lg:text-lg font-semibold text-[#1f2a22] truncate whitespace-nowrap">
              {pageTitle}
            </h1>
            {role === 'expert' && (
              <span className="hidden sm:inline text-xs font-medium text-[#1d4e6f] whitespace-nowrap">
                · {t(lang, 'समीक्षक दृश्य', 'Reviewer View')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#e2e5df] bg-[#f7f7f4] hover:bg-[#edf2ec] text-xs font-semibold text-[#1f2a22] transition-colors whitespace-nowrap shrink-0"
              aria-label={t(lang, 'भाषा परिवर्तन गर्नुहोस्', 'Switch language')}
            >
              {lang === 'ne' ? 'ने / EN' : 'EN / ने'}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 lg:px-8 py-5 lg:py-7 pb-24 lg:pb-10">
          <div key={route} className="animate-sk-page">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (5 big thumb targets, compact height < 15% cap) */}
      {role === 'farmer' && (
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#e2e5df] pb-safe"
          aria-label="Mobile quick navigation"
        >
          <div className="grid grid-cols-5 h-15 items-center">
            {MOBILE_TABS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[48px] gap-0.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active ? 'text-[#1b6b44]' : 'text-[#526055]'
                  }`}
                >
                  <Icon className={`w-5 h-5 transition-transform ${active ? 'scale-110' : ''}`} />
                  <span>{t(lang, item.labelNe, item.labelEn)}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label={t(lang, 'मेनु बन्द गर्नुहोस्', 'Close menu')}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <div className="relative w-72 max-w-[82vw] bg-white h-full shadow-xl flex flex-col">
            <div className="px-5 py-4 border-b border-[#e2e5df] flex items-center justify-between">
              <span className="font-bold text-lg text-[#1f2a22]">
                {t(lang, 'स्मार्ट कृषि', 'Smart Krishi')}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#526055] hover:bg-[#edf2ec]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#e6f2ec] text-[#145234]'
                        : 'text-[#526055] hover:bg-[#edf2ec]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{t(lang, item.labelNe, item.labelEn)}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#e2e5df] space-y-2">
              <div className="text-xs text-[#526055]">
                {t(lang, 'भूमिका (स्थानीय डेमो मोड)', 'Role (Local Demo Mode)')}
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f0f2ed] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    onToggleRole('farmer');
                    handleNav('dashboard');
                  }}
                  className={`py-2 text-xs font-medium rounded-md ${
                    role === 'farmer' ? 'bg-white text-[#1f2a22] shadow-sm' : 'text-[#526055]'
                  }`}
                >
                  {t(lang, 'किसान', 'Farmer')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleRole('expert');
                    handleNav('expert');
                  }}
                  className={`py-2 text-xs font-medium rounded-md ${
                    role === 'expert' ? 'bg-white text-[#1d4e6f] shadow-sm' : 'text-[#526055]'
                  }`}
                >
                  {t(lang, 'विशेषज्ञ', 'Expert')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
