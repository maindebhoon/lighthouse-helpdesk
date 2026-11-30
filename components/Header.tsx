'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Check, Shield, User } from 'lucide-react';
import logoMark from '@/src/assets/images/lighthouse_logo_mark_1796025978129.jpg';
import type { ActiveScreen, UserRole } from '@/lib/types';

interface HeaderProps {
  activeScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
}

const NAV_ITEMS: { id: ActiveScreen; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'ask', label: 'Ask' },
  { id: 'documents', label: 'Documents' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'aws', label: 'AWS Stack' },
];

export default function Header({
  activeScreen,
  onNavigate,
  role,
  onRoleChange,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const rolePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mobileOpen) {
      document.body.classList.add('menu-open');
    } else {
      document.body.classList.remove('menu-open');
    }
    return () => {
      document.body.classList.remove('menu-open');
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setRoleMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth > 720) {
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        rolePopoverRef.current &&
        !rolePopoverRef.current.contains(e.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleSelectNav = (id: ActiveScreen) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <>
      <header className="lh-header relative z-30 w-full shrink-0 flex justify-center">
        <div className="w-full max-w-[780px] flex items-center justify-between min-[721px]:justify-center min-[721px]:gap-[clamp(18px,2.8vw,28px)]">
          {/* Zone 1: Circular white logo mark */}
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            aria-label="Lighthouse Home"
            className="lh-logo-btn cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <Image
              src={logoMark}
              alt=""
              width={52}
              height={52}
              priority
              referrerPolicy="no-referrer"
              className="w-[72%] h-[72%] object-contain select-none pointer-events-none"
            />
          </button>

          {/* Zone 2: Desktop white floating nav pill */}
          <nav
            aria-label="Primary navigation"
            className="lh-nav-pill hidden min-[721px]:flex items-center justify-around flex-1 max-w-[490px]"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`lh-nav-link cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 rounded-full ${
                  activeScreen === item.id ? 'active' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Desktop Cognito Role / Sign-In pill */}
          <div ref={rolePopoverRef} className="relative hidden min-[721px]:block">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((prev) => !prev)}
              aria-expanded={roleMenuOpen}
              aria-haspopup="menu"
              className="lh-role-pill cursor-pointer inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              {role === 'admin' ? (
                <Shield className="w-3.5 h-3.5 text-white/80" />
              ) : (
                <User className="w-3.5 h-3.5 text-white/80" />
              )}
              <span>{role === 'admin' ? 'Admin' : 'Employee'}</span>
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-[#18181b] border border-white/15 p-2 shadow-2xl z-50 text-left"
              >
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="text-xs font-medium text-white">Cognito Role Preview</p>
                  <p className="text-[11px] text-[#8e8e8e] mt-0.5">
                    Switch permissions between employee self-service and policy admin.
                  </p>
                </div>

                <div className="mt-1.5 space-y-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onRoleChange('admin');
                      setRoleMenuOpen(false);
                    }}
                    className={`w-full flex items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      role === 'admin'
                        ? 'bg-white text-black'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Admin Role</span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          role === 'admin' ? 'text-black/65' : 'text-[#8e8e8e]'
                        }`}
                      >
                        Upload/delete policies, inspect gaps, view AWS CDK
                      </p>
                    </div>
                    {role === 'admin' && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onRoleChange('employee');
                      setRoleMenuOpen(false);
                    }}
                    className={`w-full flex items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      role === 'employee'
                        ? 'bg-white text-black'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        <span>Employee Role</span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          role === 'employee' ? 'text-black/65' : 'text-[#8e8e8e]'
                        }`}
                      >
                        Ask policies, rate answers, browse docs read-only
                      </p>
                    </div>
                    {role === 'employee' && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile circular burger (<=720px) */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`lh-burger min-[721px]:hidden cursor-pointer ${mobileOpen ? 'open' : ''}`}
          >
            <span className="lh-burger-bar" />
            <span className="lh-burger-bar" />
            <span className="lh-burger-bar" />
          </button>
        </div>
      </header>

      {/* Mobile overlay + white sheet menu */}
      {mobileOpen && (
        <div
          className="lh-mobile-overlay fixed inset-0 z-40 flex flex-col items-center pt-[86px] px-4 min-[721px]:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="lh-mobile-sheet w-full max-w-[360px] flex flex-col items-center">
            {NAV_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                style={{ '--d': `${0.04 + idx * 0.04}s` } as React.CSSProperties}
                className={`lh-mobile-link cursor-pointer ${
                  activeScreen === item.id ? 'active opacity-100' : ''
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="w-full pt-3 mt-2 border-t border-black/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onRoleChange(role === 'admin' ? 'employee' : 'admin');
                  setMobileOpen(false);
                }}
                className="w-full h-11 rounded-full bg-[#28282a] text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                {role === 'admin' ? (
                  <>
                    <Shield className="w-4 h-4" />
                    <span>Role: Admin (Switch to Employee)</span>
                  </>
                ) : (
                  <>
                    <User className="w-4 h-4" />
                    <span>Role: Employee (Switch to Admin)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
