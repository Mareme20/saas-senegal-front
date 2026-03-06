'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { exportFactures, signerFacture, transformerFacture } from '@/lib/api';
import { Facture, Client, Produit, StatutFacture, TypeFacture, LigneFacture } from '@/types';
import { Table, Button, Input, Select, Modal, Card, Badge, EmptyState, Pagination } from '@/components/ui';
import {
  formatMontant, formatDate, STATUT_FACTURE_LABELS, STATUT_FACTURE_COLORS,
  TYPE_FACTURE_LABELS, cn
} from '@/lib/utils';
import { Plus, Search, Eye, Download, Send, Trash2, FileText, X, MessageSquare, PenTool, Repeat } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { canSendFactureNotification } from '@/lib/permissions';
import { ExportButton } from '@/components/ui/ExportButton';
import { SignatureModal } from '@/components/ui/SignatureModal';

const clientFullName = (client?: { prenom?: string; nom?: string }) =>
  [client?.prenom?.trim(), client?.nom?.trim()].filter(Boolean).join(' ') || 'Non défini';

export default function FacturesPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const canNotify = canSendFactureNotification(user?.role);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statut, setStatut] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['factures', page, statut],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statut) params.set('statut', statut);
      return (await api.get(`/factures?${params}`)).data;
    },
  });

  const factures: Facture[] = data?.data || [];
  const meta = data?.meta;

  const handleExport = async (format: 'excel' | 'csv') => {
    const blob = await exportFactures(format);
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `factures.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success(`Export ${format.toUpperCase()} généré`);
  };

  const sendWhatsApp = async (factureId: string) => {
    try {
      await api.post(`/notif/facture/${factureId}/envoyer-whatsapp`);
      toast.success('Message WhatsApp envoyé');
    } catch { toast.error('Erreur envoi WhatsApp'); }
  };

  const sendSms = async (factureId: string) => {
    try {
      await api.post(`/notif/facture/${factureId}/envoyer-sms`);
      toast.success('SMS envoyé');
    } catch { toast.error('Erreur envoi SMS'); }
  };

  const downloadPdf = async (factureId: string, numero: string) => {
    try {
      const response = await api.get(`/pdf/factures/${factureId}`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${numero}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      toast.error('Impossible de télécharger le PDF');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Facturation</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} documents</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton onExport={handleExport} />
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Nouvelle facture
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-48">
            <Input placeholder="N° facture, client..." value={search}
              onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
          </div>
          <Select
            value={statut}
            onChange={(e) => { setStatut(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'Tous les statuts' },
              { value: 'BROUILLON', label: 'Brouillon' },
              { value: 'ENVOYEE', label: 'Envoyée' },
              { value: 'PARTIELLEMENT_PAYEE', label: 'Partiellement payée' },
              { value: 'PAYEE', label: 'Payée' },
              { value: 'EN_RETARD', label: 'En retard' },
              { value: 'ANNULEE', label: 'Annulée' },
            ]}
            className="w-48"
          />
        </div>
      </Card>

      {/* Table */}
      <Table
        headers={['N° Document', 'Client', 'Date', 'Montant', 'Payé', 'Statut', 'Actions']}
        loading={isLoading}
      >
        {factures.length === 0 && !isLoading ? (
          <tr><td colSpan={7}>
            <EmptyState
              icon={<FileText className="h-12 w-12" />}
              title="Aucune facture"
              description="Créez votre première facture ou devis"
              action={<Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>Créer</Button>}
            />
          </td></tr>
        ) : (
          factures.map((f) => (
            <tr key={f.id} className="table-row-hover cursor-pointer" onClick={() => setDetailId(f.id)}>
              <td className="px-4 py-3.5">
                <div>
                  <span className="font-mono text-sm font-semibold text-brand-700">{f.numero}</span>
                  <span className="ml-2 text-xs text-gray-400">{TYPE_FACTURE_LABELS[f.type]}</span>
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-700">
                {f.client ? clientFullName(f.client) : <span className="text-gray-300">—</span>}
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">{formatDate(f.dateEmission)}</td>
              <td className="px-4 py-3.5 font-semibold text-sm">{formatMontant(f.montantTotal)}</td>
              <td className="px-4 py-3.5 text-sm">
                <span className={cn(Number(f.montantPaye) >= Number(f.montantTotal) ? 'text-emerald-600' : 'text-amber-600')}>
                  {formatMontant(f.montantPaye)}
                </span>
              </td>
              <td className="px-4 py-3.5">
                <Badge label={STATUT_FACTURE_LABELS[f.statut]} className={STATUT_FACTURE_COLORS[f.statut]} dot />
              </td>
              <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                <div className="flex gap-1">
                  <button onClick={() => downloadPdf(f.id, f.numero)}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-brand-600 transition-colors" title="Télécharger PDF">
                    <Download className="h-4 w-4" />
                  </button>
                  {canNotify && f.client?.telephone && (
                    <>
                      <button onClick={() => sendWhatsApp(f.id)}
                        className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600 transition-colors" title="Envoyer WhatsApp">
                        <MessageSquare className="h-4 w-4" />
                      </button>
                      <button onClick={() => sendSms(f.id)}
                        className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors" title="Envoyer SMS">
                        <Send className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}

      {/* Modal création */}
      <FactureCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => { qc.invalidateQueries({ queryKey: ['factures'] }); setCreateOpen(false); }}
      />

      {/* Modal détail */}
      {detailId && (
        <FactureDetailModal
          factureId={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}

// ── Modal création facture ─────────────────────────────────────
interface LigneForm {
  produitId: string;
  designation: string;
  quantite: string;
  prixUnitaire: string;
  tva: string;
}

function FactureCreateModal({ open, onClose, onSuccess }: {
  open: boolean; onClose: () => void; onSuccess: () => void;
}) {
  const [form, setForm] = useState({ type: 'FACTURE', clientId: '', notes: '', conditionsPaiement: '' });
  const [lignes, setLignes] = useState<LigneForm[]>([
    { produitId: '', designation: '', quantite: '1', prixUnitaire: '', tva: '18' }
  ]);
  const [loading, setLoading] = useState(false);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['clients-simple'],
    queryFn: async () => (await api.get('/clients?limit=100')).data.data,
    enabled: open,
  });

  const { data: produits = [] } = useQuery<Produit[]>({
    queryKey: ['produits-simple'],
    queryFn: async () => (await api.get('/produits?limit=100')).data.data,
    enabled: open,
  });

  const addLigne = () => setLignes([...lignes, { produitId: '', designation: '', quantite: '1', prixUnitaire: '', tva: '18' }]);
  const removeLigne = (i: number) => setLignes(lignes.filter((_, idx) => idx !== i));

  const updateLigne = (i: number, field: keyof LigneForm, val: string) => {
    const updated = [...lignes];
    updated[i] = { ...updated[i], [field]: val };
    // Si on sélectionne un produit, auto-remplir
    if (field === 'produitId' && val) {
      const p = (produits as Produit[]).find((p) => p.id === val);
      if (p) {
        updated[i].designation = p.nom;
        updated[i].prixUnitaire = String(p.prixVente);
        updated[i].tva = String(p.tva);
      }
    }
    setLignes(updated);
  };

  const calcTotal = () => {
    return lignes.reduce((acc, l) => {
      const ht = Number(l.quantite) * Number(l.prixUnitaire);
      return acc + ht * (1 + Number(l.tva) / 100);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalidLignes = lignes.filter((l) => !l.designation || !l.prixUnitaire || !l.quantite);
    if (invalidLignes.length) { toast.error('Remplissez toutes les lignes'); return; }
    setLoading(true);
    try {
      await api.post('/factures', {
        type: form.type,
        clientId: form.clientId || undefined,
        notes: form.notes || undefined,
        conditionsPaiement: form.conditionsPaiement || undefined,
        lignes: lignes.map((l) => ({
          produitId: l.produitId || undefined,
          designation: l.designation,
          quantite: Number(l.quantite),
          prixUnitaire: Number(l.prixUnitaire),
          tva: Number(l.tva),
        })),
      });
      toast.success('Facture créée avec succès');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle facture" size="xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Infos générales */}
        <div className="grid grid-cols-3 gap-4">
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
            options={[
              { value: 'FACTURE', label: 'Facture' },
              { value: 'DEVIS', label: 'Devis' },
              { value: 'AVOIR', label: 'Avoir' },
              { value: 'BON_COMMANDE', label: 'Bon de commande' },
            ]} />
          <Select label="Client" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}
            options={[{ value: '', label: 'Sans client' }, ...(clients as Client[]).map((c) => ({ value: c.id, label: c.nom }))]}
            className="col-span-2" />
        </div>

        {/* Lignes */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">Lignes de facturation</label>
            <Button type="button" variant="ghost" size="sm" icon={<Plus className="h-3 w-3" />} onClick={addLigne}>
              Ajouter ligne
            </Button>
          </div>
          <div className="space-y-2">
            {lignes.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end rounded-xl bg-gray-50 p-3">
                <div className="col-span-3">
                  <Select
                    label={i === 0 ? 'Produit' : ''}
                    value={l.produitId}
                    onChange={(e) => updateLigne(i, 'produitId', e.target.value)}
                    options={[{ value: '', label: 'Saisie libre' }, ...(produits as Produit[]).map((p) => ({ value: p.id, label: p.nom }))]}
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    label={i === 0 ? 'Désignation' : ''}
                    value={l.designation}
                    onChange={(e) => updateLigne(i, 'designation', e.target.value)}
                    placeholder="Description..."
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Input label={i === 0 ? 'Quantité' : ''} type="number" step="0.001" value={l.quantite}
                    onChange={(e) => updateLigne(i, 'quantite', e.target.value)} required />
                </div>
                <div className="col-span-2">
                  <Input label={i === 0 ? 'P.U. FCFA' : ''} type="number" value={l.prixUnitaire}
                    onChange={(e) => updateLigne(i, 'prixUnitaire', e.target.value)} placeholder="0" required />
                </div>
                <div className="col-span-1">
                  <Input label={i === 0 ? 'TVA%' : ''} type="number" value={l.tva}
                    onChange={(e) => updateLigne(i, 'tva', e.target.value)} />
                </div>
                <div className="col-span-1 flex justify-end pb-0.5">
                  <button type="button" onClick={() => removeLigne(i)} disabled={lignes.length === 1}
                    className="p-1.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-500 transition-colors disabled:opacity-30">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Totaux */}
          <div className="mt-3 flex justify-end">
            <div className="bg-brand-500 rounded-xl p-4 text-white min-w-48">
              <p className="text-xs text-white/70">Total TTC</p>
              <p className="text-2xl font-bold font-display">{formatMontant(calcTotal())}</p>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="grid grid-cols-2 gap-4">
          <Input label="Conditions de paiement" value={form.conditionsPaiement}
            onChange={(e) => setForm({ ...form, conditionsPaiement: e.target.value })}
            placeholder="À 30 jours, paiement Wave..." />
          <Input label="Notes" value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Notes internes..." />
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">Créer la facture</Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Modal détail facture ──────────────────────────────────────
function FactureDetailModal({ factureId, onClose }: { factureId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const { data: facture, isLoading } = useQuery<Facture>({
    queryKey: ['facture', factureId],
    queryFn: async () => (await api.get(`/factures/${factureId}`)).data.data,
  });

  const changerStatut = async (statut: StatutFacture) => {
    try {
      await api.patch(`/factures/${factureId}/statut`, { statut });
      qc.invalidateQueries({ queryKey: ['facture', factureId] });
      qc.invalidateQueries({ queryKey: ['factures'] });
      toast.success('Statut mis à jour');
    } catch { toast.error('Erreur'); }
  };

  const handleSign = async (signature: string) => {
    await signerFacture(factureId, signature);
    qc.invalidateQueries({ queryKey: ['facture', factureId] });
    qc.invalidateQueries({ queryKey: ['factures'] });
    toast.success('Document signé');
  };

  const handleTransform = async (type: 'FACTURE' | 'BON_COMMANDE') => {
    setActionLoading(true);
    try {
      await transformerFacture(factureId, type);
      qc.invalidateQueries({ queryKey: ['facture', factureId] });
      qc.invalidateQueries({ queryKey: ['factures'] });
      toast.success(type === 'FACTURE' ? 'Devis transformé en facture' : 'Devis transformé en bon de commande');
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur transformation');
    } finally {
      setActionLoading(false);
    }
  };

  if (!facture) return null;
  const resteAPayer = Number(facture.montantTotal) - Number(facture.montantPaye);

  return (
    <Modal open onClose={onClose} title={`Facture ${facture?.numero || ''}`} size="xl">
      {isLoading ? (
        <div className="flex justify-center py-8"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" /></div>
      ) : facture && (
        <div className="space-y-5">
          {/* En-tête */}
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Client: <span className="font-semibold text-gray-900">{clientFullName(facture.client)}</span></p>
              <p className="text-sm text-gray-500">Date: {formatDate(facture.dateEmission)}</p>
              {facture.dateEcheance && <p className="text-sm text-gray-500">Échéance: {formatDate(facture.dateEcheance)}</p>}
            </div>
            <Badge label={STATUT_FACTURE_LABELS[facture.statut]} className={STATUT_FACTURE_COLORS[facture.statut]} dot />
          </div>

          {/* Lignes */}
          <Table headers={['Désignation', 'Qté', 'P.U. HT', 'TVA', 'Total TTC']}>
            {(facture.lignes || []).map((l) => (
              <tr key={l.id} className="table-row-hover">
                <td className="px-4 py-2.5 text-sm font-medium">{l.designation}</td>
                <td className="px-4 py-2.5 text-sm text-gray-600">{Number(l.quantite)}</td>
                <td className="px-4 py-2.5 text-sm">{formatMontant(l.prixUnitaire)}</td>
                <td className="px-4 py-2.5 text-sm text-gray-500">{Number(l.tva)}%</td>
                <td className="px-4 py-2.5 text-sm font-semibold">{formatMontant(l.montantTTC)}</td>
              </tr>
            ))}
          </Table>

          {/* Totaux */}
          <div className="flex justify-end">
            <div className="space-y-1 min-w-56">
              <div className="flex justify-between text-sm"><span className="text-gray-500">Sous-total HT</span><span>{formatMontant(facture.sousTotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">TVA</span><span>{formatMontant(facture.montantTva)}</span></div>
              <div className="flex justify-between text-base font-bold border-t pt-1"><span>Total TTC</span><span className="text-brand-600">{formatMontant(facture.montantTotal)}</span></div>
              {Number(facture.montantPaye) > 0 && (
                <>
                  <div className="flex justify-between text-sm text-emerald-600"><span>Payé</span><span>{formatMontant(facture.montantPaye)}</span></div>
                  {resteAPayer > 0 && <div className="flex justify-between text-sm text-red-500 font-semibold"><span>Reste à payer</span><span>{formatMontant(resteAPayer)}</span></div>}
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            {facture.type === 'DEVIS' && (
              <>
                <Button size="sm" loading={actionLoading} icon={<Repeat className="h-4 w-4" />} onClick={() => handleTransform('FACTURE')}>
                  Transformer en facture
                </Button>
                <Button size="sm" loading={actionLoading} variant="secondary" onClick={() => handleTransform('BON_COMMANDE')}>
                  En bon de commande
                </Button>
              </>
            )}
            {facture.statut === 'BROUILLON' && (
              <Button size="sm" onClick={() => changerStatut('ENVOYEE')} icon={<Send className="h-4 w-4" />}>Marquer envoyée</Button>
            )}
            {['ENVOYEE', 'PARTIELLEMENT_PAYEE'].includes(facture.statut) && (
              <Button size="sm" onClick={() => changerStatut('PAYEE')}>Marquer payée ✓</Button>
            )}
            {facture.statut !== 'ANNULEE' && (
              <Button size="sm" variant="secondary" onClick={() => changerStatut('ANNULEE')}>Annuler</Button>
            )}
            <Button size="sm" variant="secondary" icon={<PenTool className="h-4 w-4" />} onClick={() => setSignatureOpen(true)}>
              Signer
            </Button>
            <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" />}
              onClick={async () => {
                try {
                  const response = await api.get(`/pdf/factures/${facture.id}`, { responseType: 'blob' });
                  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
                  const link = document.createElement('a');
                  link.href = blobUrl;
                  link.download = `${facture.numero}.pdf`;
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  window.URL.revokeObjectURL(blobUrl);
                } catch {
                  toast.error('Impossible de télécharger le PDF');
                }
              }}>
              PDF
            </Button>
          </div>
          <SignatureModal isOpen={signatureOpen} onClose={() => setSignatureOpen(false)} onSign={handleSign} />
        </div>
      )}
    </Modal>
  );
}
