'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn, initiales, ROLE_LABELS } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { canAccessRoute } from '@/lib/permissions';
import {
  LayoutDashboard, Package, FileText, Users,
  BarChart3, Settings, LogOut, AlertTriangle, BookOpen,
  Truck, ChevronLeft, ChevronRight, Zap, Folder,
} from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
  { href: '/produits', icon: Package, label: 'Produits' },
  { href: '/categories', icon: Folder, label: 'Catégories' },
  { href: '/stock', icon: AlertTriangle, label: 'Stock' },
  { href: '/factures', icon: FileText, label: 'Factures' },
  { href: '/clients', icon: Users, label: 'Clients' },
  { href: '/paiements', icon: Zap, label: 'Paiements' },
  { href: '/fournisseurs', icon: Truck, label: 'Fournisseurs' },
  { href: '/comptabilite', icon: BookOpen, label: 'Comptabilité' },
  { href: '/analytiques', icon: BarChart3, label: 'Analytiques' },
];

const BOTTOM_NAV = [
  { href: '/equipe', icon: Users, label: 'Équipe' },
  { href: '/parametres', icon: Settings, label: 'Paramètres' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, entreprise, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const role = user?.role;
  const mainNav = NAV.filter((item) => canAccessRoute(item.href, role));
  const bottomNav = BOTTOM_NAV.filter((item) => canAccessRoute(item.href, role));
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')
    .replace(/\/api\/v1\/?$/, '')
    .replace(/\/$/, '');
  const logoUrl = entreprise?.logo
    ? (entreprise.logo.startsWith('http')
        ? entreprise.logo
        : `${apiBase}${entreprise.logo.startsWith('/') ? entreprise.logo : `/${entreprise.logo}`}`)
    : null;

  const handleLogout = async () => {
    await logout();
    router.push('/auth/connexion');
  };

  return (
    <aside className={cn(
      'relative flex flex-col h-screen bg-white border-r border-gray-100 transition-all duration-300',
      collapsed ? 'w-[68px]' : 'w-64'
    )}>
      {/* Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors"
      >
        {collapsed ? <ChevronRight className="h-3 w-3 text-gray-500" /> : <ChevronLeft className="h-3 w-3 text-gray-500" />}
      </button>

      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-brand shadow-inner-brand overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo entreprise" className="h-full w-full object-cover" />
          ) : (
            <span className="text-base font-bold text-white font-display">S</span>
          )}
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-bold text-gray-900 truncate font-display">
              {entreprise?.nom || 'SaaS PME SN'}
            </p>
            <p className="text-xs text-brand-500 font-medium capitalize">{entreprise?.plan || 'STARTER'}</p>
          </div>
        )}
      </div>

      {/* Navigation principale */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {mainNav.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link key={href} href={href}>
              <div className={cn('sidebar-item', active && 'sidebar-item-active', collapsed && 'justify-center px-0')}>
                <Icon className={cn('h-5 w-5 flex-shrink-0', active ? 'text-white' : 'text-gray-500')} />
                {!collapsed && <span>{label}</span>}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom nav */}
      <div className="border-t border-gray-100 px-2 py-2 space-y-0.5">
        {bottomNav.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href}>
              <div className={cn('sidebar-item', active && 'sidebar-item-active', collapsed && 'justify-center px-0')}>
                <Icon className={cn('h-5 w-5 flex-shrink-0', active ? 'text-white' : 'text-gray-500')} />
                {!collapsed && <span>{label}</span>}
              </div>
            </Link>
          );
        })}

        {/* User */}
        <div className={cn('flex items-center gap-2 px-2 py-2 mt-1', collapsed && 'justify-center px-0')}>
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-500 text-white text-xs font-bold">
            {user ? initiales(user.prenom, user.nom) : '?'}
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-semibold text-gray-800 truncate">{user?.prenom} {user?.nom}</p>
              <p className="text-xs text-gray-400">{user ? ROLE_LABELS[user.role] : ''}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={handleLogout} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500 transition-colors">
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
