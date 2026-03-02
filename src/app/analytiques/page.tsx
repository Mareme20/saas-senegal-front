'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { VenteParJour, TopProduit } from '@/types';
import { Card } from '@/components/ui';
import { formatMontant } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function AnalytiquesPage() {
  const { data: ventes30 = [] } = useQuery<VenteParJour[]>({
    queryKey: ['ventes-30'],
    queryFn: async () => (await api.get('/dashboard/ventes?jours=30')).data.data,
  });

  const { data: ventes90 = [] } = useQuery<VenteParJour[]>({
    queryKey: ['ventes-90'],
    queryFn: async () => (await api.get('/dashboard/ventes?jours=90')).data.data,
  });

  const { data: topProduits = [] } = useQuery<TopProduit[]>({
    queryKey: ['top-produits-10'],
    queryFn: async () => (await api.get('/dashboard/top-produits')).data.data,
  });

  const data30 = ventes30.map((v) => ({
    date: format(new Date(v.date), 'dd/MM', { locale: fr }),
    Ventes: Number(v.montant),
    Factures: Number(v.nb_factures),
  }));

  const topData = (topProduits as TopProduit[]).map((p) => ({
    nom: p.nom.length > 18 ? p.nom.slice(0, 16) + '…' : p.nom,
    CA: Number(p.chiffre_affaires),
    Qté: Number(p.quantite_vendue),
  }));

  const totalMois = ventes30.reduce((s, v) => s + Number(v.montant), 0);
  const totalFact = ventes30.reduce((s, v) => s + Number(v.nb_factures), 0);
  const panierMoyen = totalFact > 0 ? totalMois / totalFact : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-display">Analytiques</h1>
        <p className="text-sm text-gray-500">Performance commerciale des 30 derniers jours</p>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-gray-500 font-medium mb-1">Chiffre d'affaires (30j)</p>
          <p className="text-3xl font-bold font-display text-brand-600">{formatMontant(totalMois, true)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-gray-500 font-medium mb-1">Factures émises (30j)</p>
          <p className="text-3xl font-bold font-display text-gray-900">{totalFact}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-gray-500 font-medium mb-1">Panier moyen</p>
          <p className="text-3xl font-bold font-display text-gold-500">{formatMontant(panierMoyen, true)}</p>
        </Card>
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Ventes par jour */}
        <Card className="p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Ventes journalières (30 jours)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data30} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false}
                interval={Math.floor(data30.length / 8)} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false}
                tickFormatter={(v) => v >= 1000 ? `${v / 1000}K` : v} />
              <Tooltip formatter={(v: any) => [formatMontant(v), 'Ventes']}
                contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
              <Bar dataKey="Ventes" fill="#1a6b3a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Top produits */}
        <Card className="p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Top produits par CA</h3>
          {topData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topData} layout="vertical" margin={{ top: 4, right: 60, bottom: 0, left: 10 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => v >= 1000 ? `${v / 1000}K` : v} />
                <YAxis type="category" dataKey="nom" tick={{ fontSize: 11, fill: '#374151' }} tickLine={false} axisLine={false} width={120} />
                <Tooltip formatter={(v: any) => [formatMontant(v), 'CA']} contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
                <Bar dataKey="CA" fill="#f4c842" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-300 text-sm">Aucune vente</div>
          )}
        </Card>
      </div>

      {/* Tendance 90j */}
      <Card className="p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Tendance — 90 jours</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={ventes90.map((v) => ({
            date: format(new Date(v.date), 'dd/MM', { locale: fr }),
            montant: Number(v.montant),
          }))} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false}
              interval={Math.floor(ventes90.length / 10)} />
            <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false}
              tickFormatter={(v) => v >= 1000 ? `${v / 1000}K` : v} />
            <Tooltip formatter={(v: any) => [formatMontant(v), 'CA']} contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
            <Line type="monotone" dataKey="montant" stroke="#1a6b3a" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
