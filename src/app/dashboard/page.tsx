'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { DashboardKpis, VenteParJour, TopProduit } from '@/types';
import { StatCard, Card, Badge } from '@/components/ui';
import { formatMontant, formatDate, METHODE_ICONS, METHODE_LABELS, STATUT_FACTURE_COLORS, STATUT_FACTURE_LABELS } from '@/lib/utils';
import {
  TrendingUp, ShoppingCart, Clock, AlertTriangle,
  BarChart3, Package, FileText, ArrowRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import Link from 'next/link';

const PIE_COLORS = ['#1a6b3a', '#3da370', '#6abf92', '#a4d9ba', '#f4c842', '#e8b81a', '#c45a2a'];

export default function DashboardPage() {
  const { data: kpis, isLoading } = useQuery<DashboardKpis>({
    queryKey: ['dashboard-kpis'],
    queryFn: async () => (await api.get('/dashboard/kpis')).data.data,
    refetchInterval: 30000,
  });

  const { data: ventes = [] } = useQuery<VenteParJour[]>({
    queryKey: ['dashboard-ventes'],
    queryFn: async () => (await api.get('/dashboard/ventes?jours=30')).data.data,
  });

  const { data: topProduits = [] } = useQuery<TopProduit[]>({
    queryKey: ['dashboard-top-produits'],
    queryFn: async () => (await api.get('/dashboard/top-produits')).data.data,
  });

  const ventesData = ventes.map((v) => ({
    date: format(new Date(v.date), 'dd/MM', { locale: fr }),
    montant: Number(v.montant),
    nb: Number(v.nb_factures),
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900">Tableau de bord</h1>
          <p className="text-sm text-gray-500 mt-0.5">{formatDate(new Date(), 'EEEE d MMMM yyyy')}</p>
        </div>
        <Link href="/factures/nouvelle">
          <button className="btn-primary btn">
            <FileText className="h-4 w-4" />
            Nouvelle facture
          </button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Ventes aujourd'hui"
          value={formatMontant(kpis?.ventesJour.montant || 0, true)}
          icon={<TrendingUp className="h-5 w-5" />}
          color="brand"
          loading={isLoading}
        />
        <StatCard
          label="Ventes ce mois"
          value={formatMontant(kpis?.ventesMois.montant || 0, true)}
          icon={<BarChart3 className="h-5 w-5" />}
          color="brand"
          loading={isLoading}
        />
        <StatCard
          label="En attente"
          value={formatMontant(kpis?.facturesEnAttente.montant || 0, true)}
          icon={<Clock className="h-5 w-5" />}
          color="gold"
          loading={isLoading}
        />
        <StatCard
          label="Alertes stock"
          value={String(kpis?.stockAlertes || 0)}
          icon={<AlertTriangle className="h-5 w-5" />}
          color={kpis && kpis.stockAlertes > 0 ? 'red' : 'brand'}
          loading={isLoading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Ventes 30j */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Évolution des ventes (30 jours)</h3>
            <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">FCFA</span>
          </div>
          {ventesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={ventesData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="gradBrand" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1a6b3a" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#1a6b3a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => v >= 1000 ? `${v / 1000}K` : v} />
                <Tooltip
                  formatter={(v) => [formatMontant(Number(v)), 'Ventes']}
                  contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="montant" stroke="#1a6b3a" strokeWidth={2}
                  fill="url(#gradBrand)" dot={false} activeDot={{ r: 4, fill: '#1a6b3a' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-300 text-sm">
              Aucune donnée de vente
            </div>
          )}
        </Card>

        {/* Répartition paiements */}
        <Card className="p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Modes de paiement</h3>
          {kpis?.parMethode && kpis.parMethode.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={kpis.parMethode} dataKey="montant" nameKey="methode" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2}>
                    {kpis.parMethode.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => formatMontant(v)} contentStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {kpis.parMethode.slice(0, 4).map((m, i) => (
                  <div key={m.methode} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-gray-600">{METHODE_ICONS[m.methode]} {METHODE_LABELS[m.methode]}</span>
                    </div>
                    <span className="font-semibold text-gray-800">{formatMontant(m.montant, true)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-300 text-sm">
              Aucun paiement
            </div>
          )}
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top produits */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Top produits</h3>
            <Link href="/produits" className="text-xs text-brand-500 flex items-center gap-1 hover:underline">
              Voir tout <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {topProduits.length > 0 ? (
            <div className="space-y-3">
              {topProduits.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    i === 0 ? 'bg-gold-400 text-white' : i === 1 ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-500'
                  }`}>{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.nom}</p>
                    <p className="text-xs text-gray-400">Qté: {Number(p.quantite_vendue).toFixed(0)}</p>
                  </div>
                  <span className="text-sm font-semibold text-brand-600">{formatMontant(Number(p.chiffre_affaires), true)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-300 text-sm py-8">Aucune vente enregistrée</div>
          )}
        </Card>

        {/* Derniers paiements */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Derniers paiements</h3>
            <Link href="/paiements" className="text-xs text-brand-500 flex items-center gap-1 hover:underline">
              Voir tout <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {kpis?.derniersPaiements && kpis.derniersPaiements.length > 0 ? (
            <div className="space-y-2">
              {kpis.derniersPaiements.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-50 text-base">
                    {METHODE_ICONS[p.methode]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">
                      {(p as any).facture?.client?.nom || (p as any).facture?.numero || '—'}
                    </p>
                    <p className="text-xs text-gray-400">{formatDate(p.createdAt)}</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-600">+{formatMontant(p.montant, true)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-300 text-sm py-8">Aucun paiement</div>
          )}
        </Card>
      </div>
    </div>
  );
}
