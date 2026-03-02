'use client';
import { Bell, Search, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth.store';
import { toast } from '@/components/ui/Toaster';
import { cn } from '@/lib/utils';

export default function Header({ title }: { title: string }) {
  const { accessToken } = useAuthStore();
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; msg: string }>>([]);

  useEffect(() => {
    if (!accessToken) return;
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';
    const socket: Socket = io(wsUrl, { auth: { token: accessToken }, transports: ['websocket'] });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('nouvelle_vente', (data: any) => {
      const msg = `Nouvelle vente: ${data.numero} — ${Number(data.montant).toLocaleString('fr-SN')} FCFA`;
      toast.success(msg);
      setNotifications((n) => [{ id: data.factureId, msg }, ...n].slice(0, 5));
    });

    socket.on('paiement_recu', (data: any) => {
      toast.success(`Paiement reçu: ${Number(data.montant).toLocaleString('fr-SN')} FCFA via ${data.methode}`);
    });

    socket.on('alerte_stock', (data: any) => {
      toast.error(`Stock bas: ${data.produitNom} (${data.stockActuel} restants)`);
    });

    return () => { socket.disconnect(); };
  }, [accessToken]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-100 bg-white/90 backdrop-blur-sm px-6">
      <h1 className="text-base font-semibold text-gray-900">{title}</h1>

      <div className="flex items-center gap-3">
        {/* Statut WebSocket */}
        <div className={cn(
          'flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium',
          connected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
        )}>
          <span className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400')} />
          {connected ? 'En direct' : 'Déconnecté'}
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
          <Bell className="h-5 w-5" />
          {notifications.length > 0 && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
          )}
        </button>
      </div>
    </header>
  );
}
