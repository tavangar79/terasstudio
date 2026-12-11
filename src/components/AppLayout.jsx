// The frame around every panel page: sidebar menu (desktop) or top bar + slide-out menu (mobile).
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import {
  CalendarDays,
  DoorOpen,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  ReceiptText,
  ScanLine,
  Settings,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { faNum } from '@/utils';

// Menu items. `roles` = who can see it.
const MENU = [
  { group: 'مدیریت', to: '/', label: 'داشبورد', icon: LayoutDashboard, roles: ['admin'] },
  { group: 'مدیریت', to: '/receipts', label: 'رسیدها', icon: ReceiptText, roles: ['admin'], badge: 'pending' },
  { group: 'مدیریت', to: '/reservations', label: 'رزروها', icon: ListChecks, roles: ['admin'] },
  { group: 'درب ورودی', to: '/door/scan', label: 'اسکن QR', icon: ScanLine, roles: ['admin', 'door'] },
  { group: 'درب ورودی', to: '/door/tonight', label: 'ورودی امشب', icon: DoorOpen, roles: ['admin', 'door'] },
  { group: 'تنظیمات', to: '/nights', label: 'شب‌ها', icon: CalendarDays, roles: ['admin'] },
  { group: 'تنظیمات', to: '/settings', label: 'تنظیمات ربات', icon: Settings, roles: ['admin'] },
  { group: 'تنظیمات', to: '/users', label: 'کاربران', icon: Users, roles: ['admin'] },
];

function Logo() {
  return (
    <div className="flex items-center gap-3 px-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-lg font-bold text-sidebar-primary-foreground" aria-hidden="true">
        t
      </span>
      <div className="leading-tight">
        <div dir="ltr" className="text-base font-bold tracking-tight text-white">
          terasstudio
        </div>
        <div className="text-xs text-sidebar-foreground">رزرو شب یلدا</div>
      </div>
    </div>
  );
}

function Nav({ items, pending, onNavigate }) {
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="منوی اصلی">
      {groups.map((group) => (
        <div key={group}>
          <div className="mb-2 px-3 text-xs font-medium text-slate-400">{group}</div>
          <ul className="space-y-1">
            {items
              .filter((i) => i.group === group)
              .map(({ to, label, icon: Icon, badge }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150',
                        'focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
                        isActive
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      )
                    }
                  >
                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    {badge === 'pending' && pending > 0 && (
                      <span className="tabular flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-bold text-slate-900">
                        {faNum(pending)}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBox({ user, logout }) {
  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="mb-2 flex items-center gap-3 px-2">
        <span className="flex size-9 items-center justify-center rounded-full bg-sidebar-accent text-sm font-bold text-white uppercase">
          {user.username[0]}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-medium text-white">{user.username}</div>
          <div className="text-xs text-sidebar-foreground">{user.role === 'admin' ? 'مدیر' : 'درب ورودی'}</div>
        </div>
      </div>
      <Button
        variant="ghost"
        onClick={logout}
        className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
      >
        <LogOut aria-hidden="true" />
        خروج
      </Button>
    </div>
  );
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const items = MENU.filter((m) => m.roles.includes(user.role));

  // Number of receipts waiting for the admin (badge in the menu)
  useEffect(() => {
    if (user.role !== 'admin') return;
    const load = () =>
      api
        .get('/api/reservations?status=PENDING_APPROVAL')
        .then((list) => setPending(list.length))
        .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [user.role, location.pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="border-b border-sidebar-border py-5">
        <Logo />
      </div>
      <Nav items={items} pending={pending} onNavigate={() => setOpen(false)} />
      <UserBox user={user} logout={logout} />
    </div>
  );

  return (
    <div className="min-h-svh lg:ps-64">
      {/* Desktop sidebar (on the right, because the page is RTL) */}
      <aside className="fixed inset-y-0 start-0 hidden w-64 lg:block">{sidebar}</aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-sidebar px-3 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white hover:bg-sidebar-accent hover:text-white" aria-label="باز کردن منو">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 border-0 p-0">
            <SheetTitle className="sr-only">منو</SheetTitle>
            {sidebar}
          </SheetContent>
        </Sheet>
        <div dir="ltr" className="font-bold text-white">
          terasstudio
        </div>
        <span className="size-10" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
