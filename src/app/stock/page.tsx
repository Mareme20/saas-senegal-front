'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Produit, MouvementStock } from '@/types';
import { Table, Card, Badge, EmptyState } from '@/components/ui';
import { formatDate, stockColor, cn } from '@/lib/utils';
import { AlertTriangle, TrendingUp, TrendingDown, RotateCcw, Sliders } from 'lucide-react';

const MOUVEMENT_ICONS: Record<string, { icon: any; color: string; label: string }> = {
  ENTREE: { icon: TrendingUp, color: 'text-emerald-500 bg-emerald-50', label: 'Entrée' },
  SORTIE: { icon: TrendingDown, color: 'text-red-500 bg-red-50', label: 'Sortie' },
  AJUSTEMENT: { icon: Sliders, color: 'text-blue-500 bg-blue-50', label: 'Ajustement' },
  RETOUR: { icon: RotateCcw, color: 'text-orange-500 bg-orange-50', label: 'Retour' },
};

export default function StockPage() {
  const { data: alertes = [], isLoading: loadingAlertes } = useQuery<Produit[]>({
    queryKey: ['stock-alertes'],
    queryFn: async () => (await api.get('/produits/alertes')).data.data,
    refetchInterval: 60000,
  });

  const { data: mouvementsData, isLoading: loadingMvt } = useQuery({
    queryKey: ['stock-mouvements'],
    queryFn: async () => (await api.get('/stock/mouvements')).data,
  });

  const mouvements: MouvementStock[] = mouvementsData?.data || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-display">Gestion du stock</h1>
        <p className="text-sm text-gray-500">Surveillance des niveaux et historique des mouvements</p>
      </div>

      {/* Alertes */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-semibold text-gray-800">
            Alertes stock bas
            {alertes.length > 0 && (
              <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                {alertes.length}
              </span>
            )}
          </h2>
        </div>

        {loadingAlertes ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card p-4">
                <div className="h-4 skeleton rounded w-3/4 mb-2" />
                <div className="h-6 skeleton rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : alertes.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-emerald-600 font-medium">✅ Tous les stocks sont à niveau</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {alertes.map((p) => (
              <Card key={p.id} className="p-4 border-l-4 border-l-amber-400">
                <p className="font-medium text-sm text-gray-800 truncate">{p.nom}</p>
                {p.reference && <p className="text-xs text-gray-400 mb-2">{p.reference}</p>}
                <div className="flex items-end justify-between">
                  <div>
                    <span className={cn('text-2xl font-bold font-display', stockColor(p.stockActuel, p.stockMinimum))}>
                      {Number(p.stockActuel).toFixed(0)}
                    </span>
                    <span className="text-xs text-gray-400 ml-1">{p.unite}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Min requis</p>
                    <p className="text-sm font-semibold text-gray-600">{Number(p.stockMinimum).toFixed(0)}</p>
                  </div>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.min(100, (p.stockActuel / Math.max(p.stockMinimum, 1)) * 100)}%` }}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Historique mouvements */}
      <div>
        <h2 className="text-base font-semibold text-gray-800 mb-3">Historique des mouvements</h2>
        <Table headers={['Date', 'Produit', 'Type', 'Quantité', 'Avant', 'Après', 'Motif']} loading={loadingMvt}>
          {mouvements.length === 0 && !loadingMvt ? (
            <tr><td colSpan={7}>
              <EmptyState icon={<Sliders className="h-12 w-12" />} title="Aucun mouvement"
                description="Les entrées/sorties de stock apparaîtront ici" />
            </td></tr>
          ) : (
            mouvements.map((m) => {
              const cfg = MOUVEMENT_ICONS[m.type];
              const Icon = cfg.icon;
              return (
                <tr key={m.id} className="table-row-hover">
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(m.createdAt, 'dd/MM HH:mm')}</td>
                  <td className="px-4 py-3 text-sm font-medium">{(m as any).produit?.nom || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', cfg.color)}>
                      <Icon className="h-3 w-3" />
                      {cfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-sm">
                    {['ENTREE', 'RETOUR'].includes(m.type) ? '+' : '-'}{Number(m.quantite).toFixed(0)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">{Number(m.quantiteAvant).toFixed(0)}</td>
                  <td className="px-4 py-3 text-sm font-semibold">{Number(m.quantiteApres).toFixed(0)}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{m.motif || m.reference || '—'}</td>
                </tr>
              );
            })
          )}
        </Table>
      </div>
    </div>
  );
}
