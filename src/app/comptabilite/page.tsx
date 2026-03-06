'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api, { exportGrandLivre } from '@/lib/api';
import { EcritureComptable, Balance, CompteResultat } from '@/types';
import { Table, Card, Input, Select } from '@/components/ui';
import { formatMontant, formatDate, cn } from '@/lib/utils';
import { BookOpen, Scale, TrendingUp, TrendingDown } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { canViewComptabilite } from '@/lib/permissions';
import { ExportButton } from '@/components/ui/ExportButton';
import { toast } from '@/components/ui/Toaster';

type ActiveTab = 'grand-livre' | 'balance' | 'compte-resultat';

export default function ComptabilitePage() {
  const { user } = useAuthStore();
  const canView = canViewComptabilite(user?.role);
  const [tab, setTab] = useState<ActiveTab>('grand-livre');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [exercice, setExercice] = useState(String(new Date().getFullYear()));

  const { data: grandLivre, isLoading: loadingGL } = useQuery({
    queryKey: ['grand-livre', dateDebut, dateFin],
    queryFn: async () => {
      const p = new URLSearchParams({ limit: '100' });
      if (dateDebut) p.set('dateDebut', dateDebut);
      if (dateFin) p.set('dateFin', dateFin);
      return (await api.get(`/comptabilite/grand-livre?${p}`)).data.data;
    },
    enabled: canView && tab === 'grand-livre',
  });

  const { data: balance, isLoading: loadingBal } = useQuery<Balance[]>({
    queryKey: ['balance', dateDebut, dateFin],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (dateDebut) p.set('dateDebut', dateDebut);
      if (dateFin) p.set('dateFin', dateFin);
      return (await api.get(`/comptabilite/balance?${p}`)).data.data;
    },
    enabled: canView && tab === 'balance',
  });

  const { data: resultat } = useQuery<CompteResultat>({
    queryKey: ['compte-resultat', exercice],
    queryFn: async () => (await api.get(`/comptabilite/compte-resultat?exercice=${exercice}`)).data.data,
    enabled: canView && tab === 'compte-resultat',
  });

  const tabs = [
    { id: 'grand-livre', label: 'Grand livre', icon: BookOpen },
    { id: 'balance', label: 'Balance', icon: Scale },
    { id: 'compte-resultat', label: 'Compte de résultat', icon: TrendingUp },
  ];

  const handleExport = async (format: 'excel' | 'csv') => {
    const blob = await exportGrandLivre(format, Number(exercice));
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `grand-livre-${exercice}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success(`Export ${format.toUpperCase()} généré`);
  };

  if (!canView) {
    return (
      <Card className="p-6">
        <h1 className="text-xl font-bold font-display mb-2">Accès restreint</h1>
        <p className="text-sm text-gray-600">
          Cette section est réservée aux rôles Gérant et Comptable.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Comptabilité SYSCOHADA</h1>
          <p className="text-sm text-gray-500">Plan comptable OHADA — Exercice {exercice}</p>
        </div>
        <ExportButton onExport={handleExport} label="Exporter GL" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id as ActiveTab)}
            className={cn('flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              tab === id ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Filtres */}
      {tab !== 'compte-resultat' && (
        <Card className="p-4">
          <div className="flex gap-3 flex-wrap">
            <div>
              <label className="label text-xs">Du</label>
              <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)}
                className="input w-40 text-sm" />
            </div>
            <div>
              <label className="label text-xs">Au</label>
              <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)}
                className="input w-40 text-sm" />
            </div>
          </div>
        </Card>
      )}

      {/* Grand livre */}
      {tab === 'grand-livre' && (
        <Table headers={['Date', 'Journal', 'Compte', 'Libellé', 'Débit', 'Crédit', 'Solde']} loading={loadingGL}>
          {(grandLivre?.ecritures || []).map((e: EcritureComptable & { solde: number }) => (
            <tr key={e.id} className="table-row-hover">
              <td className="px-4 py-2.5 text-xs text-gray-500">{formatDate(e.date)}</td>
              <td className="px-4 py-2.5">
                <span className="badge bg-gray-100 text-gray-600 text-xs">{e.journal}</span>
              </td>
              <td className="px-4 py-2.5">
                <code className="text-xs text-brand-600 bg-brand-50 px-2 py-0.5 rounded">{e.numeroCompte}</code>
                <p className="text-xs text-gray-400 mt-0.5">{e.libelleCompte}</p>
              </td>
              <td className="px-4 py-2.5 text-sm">{e.libelle}</td>
              <td className="px-4 py-2.5 text-sm font-semibold text-emerald-600">
                {Number(e.debit) > 0 ? formatMontant(e.debit) : '—'}
              </td>
              <td className="px-4 py-2.5 text-sm font-semibold text-red-500">
                {Number(e.credit) > 0 ? formatMontant(e.credit) : '—'}
              </td>
              <td className={cn('px-4 py-2.5 text-sm font-bold', e.solde >= 0 ? 'text-emerald-700' : 'text-red-600')}>
                {formatMontant(Math.abs(e.solde))} {e.solde < 0 ? 'C' : 'D'}
              </td>
            </tr>
          ))}
        </Table>
      )}

      {/* Balance */}
      {tab === 'balance' && (
        <Table headers={['N° Compte', 'Libellé', 'Total Débit', 'Total Crédit', 'Solde']} loading={loadingBal}>
          {(balance || []).map((b) => (
            <tr key={b.compte} className="table-row-hover">
              <td className="px-4 py-3">
                <code className="text-sm font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded">{b.compte}</code>
              </td>
              <td className="px-4 py-3 text-sm font-medium">{b.libelle}</td>
              <td className="px-4 py-3 text-sm text-emerald-600 font-semibold">{formatMontant(Number(b.totalDebit))}</td>
              <td className="px-4 py-3 text-sm text-red-500 font-semibold">{formatMontant(Number(b.totalCredit))}</td>
              <td className={cn('px-4 py-3 text-sm font-bold', Number(b.solde) >= 0 ? 'text-emerald-700' : 'text-red-600')}>
                {formatMontant(Math.abs(Number(b.solde)))}
              </td>
            </tr>
          ))}
        </Table>
      )}

      {/* Compte de résultat */}
      {tab === 'compte-resultat' && (
        <div className="space-y-4">
          <Card className="p-4">
            <Select label="Exercice" value={exercice} onChange={(e) => setExercice(e.target.value)}
              options={[2023, 2024, 2025, 2026].map((y) => ({ value: String(y), label: String(y) }))}
              className="w-32" />
          </Card>

          {resultat && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-6 text-center">
                <TrendingUp className="h-8 w-8 text-emerald-500 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Total Produits (compte 7)</p>
                <p className="text-3xl font-bold font-display text-emerald-600 mt-1">{formatMontant(resultat.produits, true)}</p>
              </Card>
              <Card className="p-6 text-center">
                <TrendingDown className="h-8 w-8 text-red-500 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Total Charges (compte 6)</p>
                <p className="text-3xl font-bold font-display text-red-500 mt-1">{formatMontant(resultat.charges, true)}</p>
              </Card>
              <Card className={cn('p-6 text-center border-2', resultat.resultatNet >= 0 ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50')}>
                <p className="text-sm text-gray-600 font-medium">Résultat Net {resultat.exercice}</p>
                <p className={cn('text-4xl font-bold font-display mt-2', resultat.resultatNet >= 0 ? 'text-emerald-700' : 'text-red-600')}>
                  {resultat.resultatNet >= 0 ? '+' : ''}{formatMontant(resultat.resultatNet, true)}
                </p>
                <p className={cn('text-sm mt-2 font-semibold', resultat.resultatNet >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                  {resultat.resultatNet >= 0 ? '📈 Bénéfice' : '📉 Déficit'}
                </p>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
