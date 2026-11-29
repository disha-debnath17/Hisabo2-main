import React from 'react';
import { Home, BookOpen, Mic, Clock, ShoppingBasket } from 'lucide-react';

export default function BottomNav({
  currentScreen,
  active,
  activeTab,
  currentTab,
  onNavigate,
  onChange,
  onTabChange,
  lang = 'en',
  translations = {}
}) {
  const t = translations?.[lang] || translations?.en || {};

  // বর্তমান স্ক্রিন শনাক্ত করা (সব ধরনের প্রপস হ্যান্ডল করবে)
  const effectiveScreen = currentScreen || activeTab || currentTab || active || 'home';

  const navItems = [
    { id: 'home', label: t.navHome || 'Home', icon: Home, target: 'home' },
    { id: 'khata', label: t.navKhata || 'Khata', icon: BookOpen, target: 'customer_khata' },
    { id: 'memory', label: t.navMemory || 'Memory', icon: Mic, target: 'shop_memory' },
    { id: 'promises', label: t.navPromises || 'Promises', icon: Clock, target: 'promise_tracker' },
    { id: 'tasks', label: t.navTasks || 'Sales', icon: ShoppingBasket, target: 'shop_tasks' },
  ];

  const getActiveTab = () => {
    if (effectiveScreen === 'home') return 'home';

    if ([
      'khata',
      'customer_khata', 
      'empty_khata', 
      'customer_account', 
      'new_customer_account', 
      'add_entry', 
      'payment_receipt', 
      'add_customer', 
      'offline_retry'
    ].includes(effectiveScreen)) {
      return 'khata';
    }

    if ([
      'memory',
      'shop_memory', 
      'listening', 
      'review_understanding', 
      'review_promise', 
      'edit_promise', 
      'ai_review_centre', 
      'memory_saved'
    ].includes(effectiveScreen)) {
      return 'memory';
    }

    if ([
      'promises',
      'promise_tracker', 
      'promise_details', 
      'reminder_preview', 
      'change_promise', 
      'more_promises'
    ].includes(effectiveScreen)) {
      return 'promises';
    }

    if ([
      'tasks',
      'shop_tasks', 
      'add_task', 
      'daily_closing'
    ].includes(effectiveScreen)) {
      return 'tasks';
    }

    return '';
  };

  const currentActiveTab = getActiveTab();

  const handleNavClick = (target, id) => {
    if (onNavigate) onNavigate(target);
    if (onChange) onChange(id);
    if (onTabChange) onTabChange(id);
  };

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentActiveTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item.target, item.id)}
            className={`bottom-nav-item ${isActive ? 'active' : ''}`}
            aria-label={item.label}
          >
            <div className="nav-icon-wrapper">
              <Icon size={20} strokeWidth={isActive ? 2.3 : 1.8} />
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}