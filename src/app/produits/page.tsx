'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { exportProduits } from '@/lib/api';
import { Produit, Categorie } from '@/types';
import { Table, Button, Input, Select, Modal, Card, Badge, EmptyState, Pagination, ConfirmDialog } from '@/components/ui';
import { formatMontant, stockColor, cn } from '@/lib/utils';
import { Plus, Search, Edit3, Trash2, Package, AlertTriangle, ArrowUpDown } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import Image from 'next/image';
import { useAuthStore } from '@/store/auth.store';
import { canCreateOrUpdateProduit, canDeleteProduit } from '@/lib/permissions';
import { ExportButton } from '@/components/ui/ExportButton';

export default function ProduitsPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const canEdit = canCreateOrUpdateProduit(user?.role);
  const canDelete = canDeleteProduit(user?.role);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categorieId, setCategorieId] = useState('');
  const [stockBas, setStockBas] = useState(false);
  const [modal, setModal] = useState<{ open: boolean; produit?: Produit }>({ open: false });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [stockModal, setStockModal] = useState<{ open: boolean; produit?: Produit }>({ open: false });

  const { data, isLoading } = useQuery({
    queryKey: ['produits', page, search, categorieId, stockBas],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (categorieId) params.set('categorieId', categorieId);
      if (stockBas) params.set('stockBas', 'true');
      return (await api.get(`/produits?${params}`)).data;
    },
  });

  const { data: categories = [] } = useQuery<Categorie[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/produits/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['produits'] }); toast.success('Produit supprimé'); setDeleteId(null); },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const produits: Produit[] = data?.data || [];
  const meta = data?.meta;

  const handleExport = async (format: 'excel' | 'csv') => {
    const blob = await exportProduits(format);
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `produits.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success(`Export ${format.toUpperCase()} généré`);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Produits</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} produits enregistrés</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton onExport={handleExport} />
          {canEdit && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>
              Nouveau produit
            </Button>
          )}
        </div>
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-48">
            <Input
              placeholder="Rechercher (nom, ref, code-barres)..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={categorieId}
            onChange={(e) => { setCategorieId(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'Toutes les catégories' },
              ...categories.map((c) => ({ value: c.id, label: c.nom })),
            ]}
            className="w-48"
          />
          <button
            onClick={() => { setStockBas(!stockBas); setPage(1); }}
            className={cn('btn btn-sm', stockBas ? 'bg-red-50 text-red-600 border border-red-200' : 'btn-secondary')}
          >
            <AlertTriangle className="h-4 w-4" />
            Stock bas
          </button>
        </div>
      </Card>

      {/* Table */}
      <Table
        headers={['Produit', 'Référence', 'Prix vente', 'Stock', 'Seuil', 'Catégorie', 'Actions']}
        loading={isLoading}
      >
        {produits.length === 0 && !isLoading ? (
          <tr>
            <td colSpan={7}>
              <EmptyState
                icon={<Package className="h-12 w-12" />}
                title="Aucun produit"
                description="Commencez par ajouter votre premier produit"
                action={canEdit ? <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Ajouter</Button> : undefined}
              />
            </td>
          </tr>
        ) : (
          produits.map((p) => (
            <tr key={p.id} className="table-row-hover">
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  {p.image ? (
                    <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0">
                      <Image src={p.image} alt={p.nom} fill className="object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-400">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{p.nom}</p>
                    {p.description && <p className="text-xs text-gray-400 truncate max-w-[180px]">{p.description}</p>}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3.5">
                <code className="text-xs bg-gray-50 text-gray-600 px-2 py-0.5 rounded">{p.reference || '—'}</code>
              </td>
              <td className="px-4 py-3.5">
                <span className="font-semibold text-gray-900">{formatMontant(p.prixVente)}</span>
              </td>
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <span className={cn('font-bold text-sm', stockColor(p.stockActuel, p.stockMinimum))}>
                    {Number(p.stockActuel).toFixed(0)}
                  </span>
                  <span className="text-xs text-gray-400">{p.unite}</span>
                  {p.stockActuel <= p.stockMinimum && (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  )}
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">
                {Number(p.stockMinimum).toFixed(0)} {p.unite}
              </td>
              <td className="px-4 py-3.5">
                {p.categorie ? (
                  <Badge label={p.categorie.nom} className="bg-brand-50 text-brand-700" />
                ) : <span className="text-gray-300">—</span>}
              </td>
              <td className="px-4 py-3.5">
                <div className="flex gap-1">
                  {canEdit && (
                    <button
                      onClick={() => setStockModal({ open: true, produit: p })}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-brand-600 transition-colors"
                      title="Ajuster le stock"
                    >
                      <ArrowUpDown className="h-4 w-4" />
                    </button>
                  )}
                  {canEdit && (
                    <button
                      onClick={() => setModal({ open: true, produit: p })}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => setDeleteId(p.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  {!canEdit && !canDelete && <span className="text-gray-300">—</span>}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}

      {/* Modal ajout/édition */}
      {canEdit && (
        <ProduitModal
          open={modal.open}
          produit={modal.produit}
          categories={categories}
          onClose={() => setModal({ open: false })}
          onSuccess={() => { qc.invalidateQueries({ queryKey: ['produits'] }); setModal({ open: false }); }}
        />
      )}

      {/* Modal stock */}
      {canEdit && stockModal.open && stockModal.produit && (
        <StockModal
          produit={stockModal.produit}
          onClose={() => setStockModal({ open: false })}
          onSuccess={() => { qc.invalidateQueries({ queryKey: ['produits'] }); setStockModal({ open: false }); }}
        />
      )}

      {/* Confirm delete */}
      {canDelete && (
        <ConfirmDialog
          open={!!deleteId}
          onClose={() => setDeleteId(null)}
          onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
          loading={deleteMutation.isPending}
          title="Supprimer le produit"
          description="Cette action est irréversible. Le produit sera désactivé."
        />
      )}
    </div>
  );
}

// ── Modal Produit ────────────────────────────────────────────
function ProduitModal({ open, produit, categories, onClose, onSuccess }: {
  open: boolean; produit?: Produit; categories: Categorie[];
  onClose: () => void; onSuccess: () => void;
}) {
  const isEdit = !!produit;
  const [form, setForm] = useState({
    nom: '',
    reference: '',
    categorieId: '',
    prixVente: '',
    prixAchat: '',
    tva: '18',
    unite: 'pièce',
    stockActuel: '0',
    stockMinimum: '0',
    description: '',
  });
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens or produit changes
  useEffect(() => {
    if (open) {
      setForm({
        nom: produit?.nom || '',
        reference: produit?.reference || '',
        categorieId: produit?.categorieId || '',
        prixVente: String(produit?.prixVente || ''),
        prixAchat: String(produit?.prixAchat || ''),
        tva: String(produit?.tva || '18'),
        unite: produit?.unite || 'pièce',
        stockActuel: String(produit?.stockActuel || '0'),
        stockMinimum: String(produit?.stockMinimum || '0'),
        description: produit?.description || '',
      });
    }
  }, [open, produit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        prixVente: Number(form.prixVente),
        prixAchat: form.prixAchat ? Number(form.prixAchat) : undefined,
        tva: Number(form.tva),
        stockActuel: Number(form.stockActuel),
        stockMinimum: Number(form.stockMinimum),
        categorieId: form.categorieId || undefined,
      };
      if (isEdit) {
        await api.put(`/produits/${produit!.id}`, payload);
        toast.success('Produit mis à jour');
      } else {
        await api.post('/produits', payload);
        toast.success('Produit créé');
      }
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Modifier le produit' : 'Nouveau produit'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Nom du produit *" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required className="col-span-2" />
          <Input label="Référence" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <Select
            label="Catégorie"
            value={form.categorieId}
            onChange={(e) => setForm({ ...form, categorieId: e.target.value })}
            options={[{ value: '', label: 'Sans catégorie' }, ...categories.map((c) => ({ value: c.id, label: c.nom }))]}
          />
          <Input label="Prix de vente (FCFA) *" type="number" value={form.prixVente} onChange={(e) => setForm({ ...form, prixVente: e.target.value })} required />
          <Input label="Prix d'achat (FCFA)" type="number" value={form.prixAchat} onChange={(e) => setForm({ ...form, prixAchat: e.target.value })} />
          <Input label="TVA (%)" type="number" value={form.tva} onChange={(e) => setForm({ ...form, tva: e.target.value })} />
          <Input label="Unité" value={form.unite} onChange={(e) => setForm({ ...form, unite: e.target.value })} placeholder="pièce, kg, litre..." />
          {!isEdit && <Input label="Stock initial" type="number" value={form.stockActuel} onChange={(e) => setForm({ ...form, stockActuel: e.target.value })} />}
          <Input label="Stock minimum" type="number" value={form.stockMinimum} onChange={(e) => setForm({ ...form, stockMinimum: e.target.value })} />
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">{isEdit ? 'Mettre à jour' : 'Créer le produit'}</Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Modal Stock ───────────────────────────────────────────────
function StockModal({ produit, onClose, onSuccess }: { produit: Produit; onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ quantite: '', type: 'ENTREE', motif: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/produits/${produit.id}/stock`, { quantite: Number(form.quantite), type: form.type, motif: form.motif });
      toast.success('Stock mis à jour');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Stock: ${produit.nom}`} size="sm">
      <div className="mb-4 rounded-xl bg-gray-50 p-3">
        <p className="text-xs text-gray-500">Stock actuel</p>
        <p className={cn('text-2xl font-bold font-display', stockColor(produit.stockActuel, produit.stockMinimum))}>
          {Number(produit.stockActuel).toFixed(0)} {produit.unite}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Select
          label="Type de mouvement"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          options={[
            { value: 'ENTREE', label: '📥 Entrée (approvisionnement)' },
            { value: 'SORTIE', label: '📤 Sortie (perte, utilisation)' },
            { value: 'AJUSTEMENT', label: '⚖️ Ajustement inventaire' },
            { value: 'RETOUR', label: '↩️ Retour fournisseur' },
          ]}
        />
        <Input label="Quantité" type="number" min="0.001" step="0.001" value={form.quantite} onChange={(e) => setForm({ ...form, quantite: e.target.value })} required />
        <Input label="Motif (optionnel)" value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value })} placeholder="Approvisionnement, inventaire..." />
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">Valider</Button>
        </div>
      </form>
    </Modal>
  );
}
