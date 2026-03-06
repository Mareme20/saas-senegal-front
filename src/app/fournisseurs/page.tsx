'use client';
import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api, { exportFournisseurs } from '@/lib/api';
import { Fournisseur } from '@/types';
import { Table, Button, Input, Modal, Card, EmptyState, Pagination } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { Plus, Search, Edit3, Truck, Phone, Mail } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import { useAuthStore } from '@/store/auth.store';
import { canManageFournisseurs } from '@/lib/permissions';
import { ExportButton } from '@/components/ui/ExportButton';

export default function FournisseursPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const canManage = canManageFournisseurs(user?.role);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ open: boolean; fournisseur?: Fournisseur }>({ open: false });

  const { data, isLoading } = useQuery({
    queryKey: ['fournisseurs', page, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      return (await api.get(`/fournisseurs?${params}`)).data;
    },
  });

  const fournisseurs: Fournisseur[] = data?.data || [];
  const meta = data?.meta;

  const handleExport = async (format: 'excel' | 'csv') => {
    const blob = await exportFournisseurs(format);
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `fournisseurs.${ext}`;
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
          <h1 className="text-2xl font-bold font-display">Fournisseurs</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} fournisseurs</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton onExport={handleExport} />
          {canManage && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Nouveau fournisseur</Button>}
        </div>
      </div>

      <Card className="p-4">
        <Input placeholder="Rechercher un fournisseur..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} leftIcon={<Search className="h-4 w-4" />} />
      </Card>

      <Table headers={['Fournisseur', 'Contact', 'Ville', 'NINEA', 'Ajouté le', 'Actions']} loading={isLoading}>
        {fournisseurs.length === 0 && !isLoading ? (
          <tr><td colSpan={6}>
            <EmptyState icon={<Truck className="h-12 w-12" />} title="Aucun fournisseur"
              description="Ajoutez vos fournisseurs pour gérer vos approvisionnements"
              action={canManage ? <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Ajouter</Button> : undefined} />
          </td></tr>
        ) : (
          fournisseurs.map((f) => (
            <tr key={f.id} className="table-row-hover">
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 font-bold text-sm">
                    {f.nom.charAt(0).toUpperCase()}
                  </div>
                  <p className="font-medium text-sm">{f.nom}</p>
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm">
                {f.telephone && <div className="flex items-center gap-1 text-gray-600"><Phone className="h-3 w-3" />{f.telephone}</div>}
                {f.email && <div className="flex items-center gap-1 text-gray-400"><Mail className="h-3 w-3" />{f.email}</div>}
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">{f.ville || '—'}</td>
              <td className="px-4 py-3.5">
                {f.ninea ? <code className="text-xs bg-gray-50 text-gray-600 px-2 py-0.5 rounded">{f.ninea}</code> : <span className="text-gray-300">—</span>}
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">{formatDate(f.createdAt)}</td>
              <td className="px-4 py-3.5">
                {canManage ? (
                  <button onClick={() => setModal({ open: true, fournisseur: f })}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                    <Edit3 className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="text-gray-300">—</span>
                )}
              </td>
            </tr>
          ))
        )}
      </Table>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}

      {canManage && (
        <FournisseurModal open={modal.open} fournisseur={modal.fournisseur}
          onClose={() => setModal({ open: false })}
          onSuccess={() => { qc.invalidateQueries({ queryKey: ['fournisseurs'] }); setModal({ open: false }); }} />
      )}
    </div>
  );
}

function FournisseurModal({ open, fournisseur, onClose, onSuccess }: {
  open: boolean; fournisseur?: Fournisseur; onClose: () => void; onSuccess: () => void;
}) {
  const isEdit = !!fournisseur;
  const [form, setForm] = useState({
    nom: '', telephone: '',
    email: '', adresse: '',
    ville: 'Dakar', ninea: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens or fournisseur changes
  useEffect(() => {
    if (open) {
      setForm({
        nom: fournisseur?.nom || '',
        telephone: fournisseur?.telephone || '',
        email: fournisseur?.email || '',
        adresse: fournisseur?.adresse || '',
        ville: fournisseur?.ville || 'Dakar',
        ninea: fournisseur?.ninea || '',
        notes: fournisseur?.notes || '',
      });
    }
  }, [open, fournisseur]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) { await api.put(`/fournisseurs/${fournisseur!.id}`, form); toast.success('Fournisseur mis à jour'); }
      else { await api.post('/fournisseurs', form); toast.success('Fournisseur créé'); }
      onSuccess();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Modifier le fournisseur' : 'Nouveau fournisseur'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Nom *" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required className="col-span-2" />
          <Input label="Téléphone" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Ville" value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} />
          <Input label="NINEA" value={form.ninea} onChange={(e) => setForm({ ...form, ninea: e.target.value })} />
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">{isEdit ? 'Mettre à jour' : 'Créer'}</Button>
        </div>
      </form>
    </Modal>
  );
}
