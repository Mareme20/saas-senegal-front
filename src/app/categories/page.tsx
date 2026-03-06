'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Categorie } from '@/types';
import { Table, Button, Input, Modal, Card, Badge, EmptyState, Pagination, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import { Plus, Search, Edit3, Trash2, Folder, FolderOpen, Package } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import { useAuthStore } from '@/store/auth.store';
import { canManageCategories } from '@/lib/permissions';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const canManage = canManageCategories(user?.role);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ open: boolean; categorie?: Categorie }>({ open: false });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      return (await api.get('/categories')).data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Catégorie supprimée');
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const categories: Categorie[] = data?.data || [];
  const filteredCategories = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return categories;
    return categories.filter((c) =>
      c.nom.toLowerCase().includes(needle) ||
      (c.description || '').toLowerCase().includes(needle)
    );
  }, [categories, search]);

  const limit = 20;
  const total = filteredCategories.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * limit;
  const pagedCategories = filteredCategories.slice(pageStart, pageStart + limit);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Catégories</h1>
          <p className="text-sm text-gray-500">{total} catégories enregistrées</p>
        </div>
        {canManage && (
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>
            Nouvelle catégorie
          </Button>
        )}
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-48">
            <Input
              placeholder="Rechercher une catégorie..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>
      </Card>

      {/* Table */}
      <Table
        headers={['Catégorie', 'Description', 'Produits', 'Créée le', 'Actions']}
        loading={isLoading}
      >
        {pagedCategories.length === 0 && !isLoading ? (
          <tr>
            <td colSpan={5}>
              <EmptyState
                icon={<Folder className="h-12 w-12" />}
                title="Aucune catégorie"
                description="Commencez par créer votre première catégorie de produits"
                action={canManage ? <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Ajouter</Button> : undefined}
              />
            </td>
          </tr>
        ) : (
          pagedCategories.map((c) => (
            <tr key={c.id} className="table-row-hover">
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                    <FolderOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{c.nom}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3.5">
                {c.description ? (
                  <p className="text-sm text-gray-500 truncate max-w-[250px]">{c.description}</p>
                ) : (
                  <span className="text-gray-300">—</span>
                )}
              </td>
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-700">
                    {c.produits?.length || 0}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">
                {new Date(c.createdAt).toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              <td className="px-4 py-3.5">
                {canManage ? (
                  <div className="flex gap-1">
                    <button
                      onClick={() => setModal({ open: true, categorie: c })}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(c.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <span className="text-gray-300">—</span>
                )}
              </td>
            </tr>
          ))
        )}
      </Table>

      {totalPages > 1 && <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />}

      {/* Modal ajout/édition */}
      {canManage && (
        <CategorieModal
          open={modal.open}
          categorie={modal.categorie}
          onClose={() => setModal({ open: false })}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ['categories'] });
            setModal({ open: false });
          }}
        />
      )}

      {/* Confirm delete */}
      {canManage && (
        <ConfirmDialog
          open={!!deleteId}
          onClose={() => setDeleteId(null)}
          onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
          loading={deleteMutation.isPending}
          title="Supprimer la catégorie"
          description="Cette action est irréversible. Les produits de cette catégorie ne seront pas supprimés mais ne seront plus catégorisés."
        />
      )}
    </div>
  );
}

// ── Modal Categorie ────────────────────────────────────────────
function CategorieModal({ open, categorie, onClose, onSuccess }: {
  open: boolean;
  categorie?: Categorie;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const isEdit = !!categorie;
  const [form, setForm] = useState({
    nom: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens or categorie changes
  useEffect(() => {
    if (open) {
      setForm({
        nom: categorie?.nom || '',
        description: categorie?.description || '',
      });
    }
  }, [open, categorie]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/categories/${categorie!.id}`, form);
        toast.success('Catégorie mise à jour');
      } else {
        await api.post('/categories', form);
        toast.success('Catégorie créée');
      }
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Modifier la catégorie' : 'Nouvelle catégorie'} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nom de la catégorie *"
          value={form.nom}
          onChange={(e) => setForm({ ...form, nom: e.target.value })}
          placeholder="Ex: Alimentaires, Boissons, Électronique..."
          required
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description (optionnel)
          </label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Décrivez cette catégorie..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">
            Annuler
          </Button>
          <Button type="submit" loading={loading} className="flex-1">
            {isEdit ? 'Mettre à jour' : 'Créer la catégorie'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
