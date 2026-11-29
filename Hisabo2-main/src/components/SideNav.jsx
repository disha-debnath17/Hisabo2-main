import React from 'react';
import { Home, BookOpen, Mic, Clock, ShoppingBasket, MessageCircle, Store, LogOut, Settings, TrendingUp, FileText, ShieldCheck, QrCode } from 'lucide-react';

const SCREEN_GROUPS = {
  home: ['home'],
  khata: [
    'khata', 'customer_khata', 'empty_khata', 'customer_account', 'new_customer_account',
    'add_entry', 'payment_receipt', 'add_customer', 'offline_retry'
  ],
  memory: [
    'memory', 'shop_memory', 'listening', 'review_understanding', 'review_promise',
    'edit_promise', 'ai_review_centre', 'memory_saved'
  ],
  promises: [
    'promises', 'promise_tracker', 'promise_details', 'reminder_preview',
    'change_promise', 'more_promises'
  ],
  recovery: ['recovery'],
  statements: ['statements'],
  promiseIq: ['promise_iq'],
  upiSync: ['upi_sync'],
  tasks: ['tasks', 'shop_tasks', 'add_task', 'daily_closing'],
  ask: ['ask_hisaab']
};

export default function SideNav({
  currentScreen = 'home',
  lang = 'en',
  translations = {},
  onNavigate,
  user = null,
  shopName = '',
  onLogout,
  onOpenSettings
}) {
  const t = translations?.[lang] || translations?.en || {};

  const navItems = [
    { id: 'home', label: t.navHome || 'Home', icon: Home, target: 'home' },
    { id: 'khata', label: t.navKhata || 'Customers', icon: BookOpen, target: 'customer_khata' },
    { id: 'memory', label: t.navMemory || 'Voice entry', icon: Mic, target: 'shop_memory' },
    { id: 'promises', label: t.navPromises || 'Promises', icon: Clock, target: 'promise_tracker' },
    { id: 'recovery', label: t.navRecovery || 'Recovery', icon: TrendingUp, target: 'recovery' },
    { id: 'statements', label: t.navStatements || 'Statements', icon: FileText, target: 'statements' },
    { id: 'promiseIq', label: t.navPromiseIq || 'Promise IQ', icon: ShieldCheck, target: 'promise_iq' },
    { id: 'upiSync', label: t.navUpiSync || 'UPI Sync', icon: QrCode, target: 'upi_sync' },
    { id: 'tasks', label: t.navTasks || 'Sales', icon: ShoppingBasket, target: 'shop_tasks' },
    { id: 'ask', label: t.askHisaabTitle || 'Ask Hisaab', icon: MessageCircle, target: 'ask_hisaab' }
  ];

  const activeGroup = Object.entries(SCREEN_GROUPS)
    .find(([, screens]) => screens.includes(currentScreen))?.[0] || '';

  const initials = String(user?.name || '?')
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon"><Store size={17} /></span>
        <span>{t.appName || 'Hisaab Kitaab'}</span>
      </div>

      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeGroup === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`side-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate && onNavigate(item.target)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={isActive ? 2.1 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="sidebar-avatar">{initials}</span>
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{user?.name || 'Account'}</div>
            <div className="sidebar-user-shop">{shopName || user?.shopName || ''}</div>
          </div>
        </div>
        <div className="flex gap-2">
          {onOpenSettings && (
            <button type="button" className="btn-secondary" style={{ flex: 1, padding: '7px 10px', fontSize: 13 }} onClick={onOpenSettings}>
              <Settings size={14} />
              <span>{t.settings || 'Settings'}</span>
            </button>
          )}
          {onLogout && (
            <button type="button" className="icon-btn" onClick={onLogout} aria-label={t.accountSignOut || 'Sign out'} title={t.accountSignOut || 'Sign out'}>
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}