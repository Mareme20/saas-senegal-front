'use client';
import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Paiement, Facture } from '@/types';
import { Table, Button, Input, Modal, Badge, EmptyState, Pagination } from '@/components/ui';
import { formatMontant, formatDate, METHODE_LABELS, METHODE_ICONS, cn } from '@/lib/utils';
import { Plus, Zap, CreditCard, Search, Check } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';

export default function PaiementsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [waveModal, setWaveModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['paiements', page],
    queryFn: async () => (await api.get(`/paiements?page=${page}&limit=20`)).data,
  });

  const paiements: Paiement[] = data?.data || [];
  const meta = data?.meta;

  const statsBadge: Record<string, string> = {
    EN_ATTENTE: 'bg-amber-50 text-amber-700',
    CONFIRME: 'bg-emerald-50 text-emerald-700',
    ECHOUE: 'bg-red-50 text-red-700',
    REMBOURSE: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Paiements</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} transactions enregistrées</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={<Zap className="h-4 w-4" />} onClick={() => setWaveModal(true)}>
            Lien Wave
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal(true)}>
            Enregistrer
          </Button>
        </div>
      </div>

      <Table headers={['Date', 'Montant', 'Méthode', 'Facture', 'Statut']} loading={isLoading}>
        {paiements.length === 0 && !isLoading ? (
          <tr><td colSpan={5}>
            <EmptyState icon={<CreditCard className="h-12 w-12" />} title="Aucun paiement" description="Les paiements apparaîtront ici" />
          </td></tr>
        ) : (
          paiements.map((p) => (
            <tr key={p.id} className="table-row-hover">
              <td className="px-4 py-3.5 text-sm text-gray-600">{formatDate(p.createdAt, 'dd/MM/yyyy HH:mm')}</td>
              <td className="px-4 py-3.5 font-bold text-emerald-600">+{formatMontant(p.montant)}</td>
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-2 text-sm">
                  <span>{METHODE_ICONS[p.methode]}</span>
                  <span>{METHODE_LABELS[p.methode]}</span>
                </div>
              </td>
              <td className="px-4 py-3.5">
                {(p as any).facture?.numero ? (
                   <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2 py-1 rounded-md">{(p as any).facture.numero}</span>
                ) : <span className="text-gray-300">—</span>}
              </td>
              <td className="px-4 py-3.5">
                <Badge label={p.statut} className={statsBadge[p.statut]} dot />
              </td>
            </tr>
          ))
        )}
      </Table>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}

      {modal && <PaiementModal onClose={() => setModal(false)} onSuccess={() => { qc.invalidateQueries({ queryKey: ['paiements'] }); setModal(false); }} />}
      {waveModal && <WaveLinkModal onClose={() => setWaveModal(false)} />}
    </div>
  );
}

// ── Composant de Recherche de Facture (Réutilisable) ──────────
function FactureSearchSelect({ value, onChange, label }: { value: string, onChange: (id: string) => void, label: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const { data: factures = [] } = useQuery<Facture[]>({
    queryKey: ['factures-impayees-search'],
    queryFn: async () => {
        const res = await api.get('/factures'); 
        return res.data.data || res.data || [];
    },
  });

  const filtered = useMemo(() => 
    factures.filter(f => f.numero.toLowerCase().includes(search.toLowerCase())),
    [factures, search]
  );

  const selected = factures.find(f => f.id === value);

  return (
    <div className="space-y-1.5 relative">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div 
        onClick={() => setOpen(!open)}
        className="w-full h-11 border rounded-lg bg-white flex items-center justify-between px-3 cursor-pointer hover:border-brand-500 transition-colors"
      >
        <span className={cn("text-sm", !selected && "text-gray-400")}>
          {selected ? `${selected.numero} (${formatMontant(selected.montantTotal)})` : "Choisir une facture..."}
        </span>
        <Search className="h-4 w-4 text-gray-400" />
      </div>

      {open && (
        <div className="absolute z-[100] w-full mt-1 bg-white border rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="p-2 border-b">
            <Input 
                placeholder="N° de facture..." 
                value={search} 
                onChange={(e) => setSearch(e.target.value)} 
                className="h-9 text-xs" 
                autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            <div 
              onClick={() => { onChange(''); setOpen(false); }}
              className="p-2 text-xs text-gray-500 hover:bg-gray-50 rounded-lg cursor-pointer"
            >
              Sans facture associée
            </div>
            {filtered.map(f => (
              <div 
                key={f.id} 
                onClick={() => { onChange(f.id); setOpen(false); }}
                className="flex items-center justify-between p-2.5 text-sm hover:bg-brand-50 rounded-lg cursor-pointer transition-colors"
              >
                <div className="flex flex-col">
                    <span className="font-bold text-gray-900">{f.numero}</span>
                    <span className="text-xs text-gray-500">{formatMontant(f.montantTotal)}</span>
                </div>
                {value === f.id && <Check className="h-4 w-4 text-brand-600" />}
              </div>
            ))}
            {filtered.length === 0 && <p className="p-4 text-center text-xs text-gray-400">Aucune facture trouvée</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Modal paiement manuel ─────────────────────────────────────
function PaiementModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ montant: '', methode: 'ESPECES', factureId: '', telephone: '', notes: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/paiements', { ...form, montant: Number(form.montant), factureId: form.factureId || undefined });
      toast.success('Paiement enregistré');
      onSuccess();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open onClose={onClose} title="Enregistrer un paiement" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Montant (FCFA) *" type="number" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} required />
        <FactureSearchSelect label="Lier à une facture" value={form.factureId} onChange={(id) => setForm({...form, factureId: id})} />
        <div className="flex gap-3 pt-4">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">Valider</Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Modal lien Wave ───────────────────────────────────────────
function WaveLinkModal({ onClose }: { onClose: () => void }) {
  const [factureId, setFactureId] = useState('');
  const [result, setResult] = useState<{ waveUrl: string; montant: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const genererLien = async () => {
    if (!factureId) return toast.error('Choisissez une facture');
    setLoading(true);
    try {
      const { data } = await api.post('/mobile-money/wave/initier', { factureId });
      setResult(data.data);
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur Wave'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open onClose={onClose} title="🌊 Paiement Wave" size="sm">
      {!result ? (
        <div className="space-y-6">
          <FactureSearchSelect label="Facture à payer" value={factureId} onChange={setFactureId} />
          <Button loading={loading} onClick={genererLien} className="w-full h-12" icon={<Zap className="h-4 w-4" />}>
            Générer le lien de paiement
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-4 animate-fade-up">
          <div className="rounded-2xl bg-brand-50 p-6 border border-brand-100">
            <p className="text-xs font-bold text-brand-600 uppercase tracking-widest mb-1">Montant à régler</p>
            <p className="text-4xl font-black text-brand-900">{formatMontant(result.montant)}</p>
          </div>
          <a href={result.waveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-full h-12 flex items-center justify-center gap-2">
            <Zap className="h-5 w-5 fill-current" /> Ouvrir Wave Sénégal
          </a>
          <Button variant="secondary" onClick={() => { navigator.clipboard.writeText(result.waveUrl); toast.success('Lien copié !'); }} className="w-full text-xs">
            Copier l'URL de paiement
          </Button>
        </div>
      )}
    </Modal>
  );
}
