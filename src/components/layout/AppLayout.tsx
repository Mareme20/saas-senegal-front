'use client';
import Sidebar from './Sidebar';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Spinner } from '@/components/ui';
import { canAccessRoute } from '@/lib/permissions';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Tableau de bord',
  '/produits': 'Produits',
  '/stock': 'Gestion du stock',
  '/factures': 'Facturation',
  '/clients': 'Clients',
  '/paiements': 'Paiements',
  '/fournisseurs': 'Fournisseurs',
  '/comptabilite': 'Comptabilité',
  '/analytiques': 'Analytiques',
  '/equipe': 'Mon équipe',
  '/parametres': 'Paramètres',
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/connexion');
      return;
    }
    if (user && !canAccessRoute(pathname, user.role)) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, pathname, router, user]);

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const title = Object.entries(PAGE_TITLES).find(([k]) => pathname.startsWith(k))?.[1] || '';

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-6">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
