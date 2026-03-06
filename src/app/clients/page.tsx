'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { exportClients } from '@/lib/api';
import { Client, TypeClient } from '@/types';
import { Table, Button, Input, Select, Modal, Card, Badge, EmptyState, Pagination } from '@/components/ui';
import { formatDate, cn } from '@/lib/utils';
import { Plus, Search, Edit3, Users, Phone, Mail, MapPin } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import { ExportButton } from '@/components/ui/ExportButton';

const TYPE_COLORS: Record<TypeClient, string> = {
  PARTICULIER: 'bg-blue-50 text-blue-700',
  ENTREPRISE: 'bg-purple-50 text-purple-700',
  ADMINISTRATION: 'bg-orange-50 text-orange-700',
};

export default function ClientsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ open: boolean; client?: Client }>({ open: false });

  const { data, isLoading } = useQuery({
    queryKey: ['clients', page, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      return (await api.get(`/clients?${params}`)).data;
    },
  });

  const clients: Client[] = data?.data || [];
  const meta = data?.meta;

  const handleExport = async (format: 'excel' | 'csv') => {
    const blob = await exportClients(format);
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `clients.${ext}`;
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
          <h1 className="text-2xl font-bold font-display">Clients</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} clients enregistrés</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton onExport={handleExport} />
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Nouveau client</Button>
        </div>
      </div>

      <Card className="p-4">
        <Input placeholder="Nom, téléphone, email..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          leftIcon={<Search className="h-4 w-4" />} />
      </Card>

      <Table headers={['Client', 'Contact', 'Localisation', 'Type', 'Inscrit le', 'Actions']} loading={isLoading}>
        {clients.length === 0 && !isLoading ? (
          <tr><td colSpan={6}>
            <EmptyState icon={<Users className="h-12 w-12" />} title="Aucun client"
              description="Ajoutez votre premier client"
              action={<Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Ajouter</Button>} />
          </td></tr>
        ) : (
          clients.map((c) => (
            <tr key={c.id} className="table-row-hover">
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600 text-sm font-bold">
                    {c.nom.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{c.nom} {c.prenom || ''}</p>
                    {c.code && <p className="text-xs text-gray-400">#{c.code}</p>}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm">
                <div className="space-y-0.5">
                  {c.telephone && <div className="flex items-center gap-1 text-gray-600"><Phone className="h-3 w-3" />{c.telephone}</div>}
                  {c.email && <div className="flex items-center gap-1 text-gray-400"><Mail className="h-3 w-3" />{c.email}</div>}
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">
                {c.quartier || c.ville ? (
                  <div className="flex items-center gap-1"><MapPin className="h-3 w-3" />{[c.quartier, c.ville].filter(Boolean).join(', ')}</div>
                ) : <span className="text-gray-300">—</span>}
              </td>
              <td className="px-4 py-3.5">
                <Badge label={c.type} className={TYPE_COLORS[c.type]} />
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-500">{formatDate(c.createdAt)}</td>
              <td className="px-4 py-3.5">
                <button onClick={() => setModal({ open: true, client: c })}
                  className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                  <Edit3 className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))
        )}
      </Table>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}

      <ClientModal
        open={modal.open} client={modal.client}
        onClose={() => setModal({ open: false })}
        onSuccess={() => { qc.invalidateQueries({ queryKey: ['clients'] }); setModal({ open: false }); }}
      />
    </div>
  );
}

function ClientModal({ open, client, onClose, onSuccess }: {
  open: boolean; client?: Client; onClose: () => void; onSuccess: () => void;
}) {
  const isEdit = !!client;
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    adresse: '',
    quartier: '',
    ville: 'Dakar',
    type: 'PARTICULIER' as TypeClient,
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens or client changes
  useEffect(() => {
    if (open) {
      setForm({
        nom: client?.nom || '',
        prenom: client?.prenom || '',
        telephone: client?.telephone || '',
        email: client?.email || '',
        adresse: client?.adresse || '',
        quartier: client?.quartier || '',
        ville: client?.ville || 'Dakar',
        type: client?.type || 'PARTICULIER',
        notes: client?.notes || '',
      });
    }
  }, [open, client]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) { await api.put(`/clients/${client!.id}`, form); toast.success('Client mis à jour'); }
      else { await api.post('/clients', form); toast.success('Client créé'); }
      onSuccess();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Modifier le client' : 'Nouveau client'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Nom *" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
          <Input label="Prénom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
          <Input label="Téléphone" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="+221 7X XXX XX XX" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Quartier" value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} />
          <Input label="Ville" value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} />
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TypeClient })}
            options={[
              { value: 'PARTICULIER', label: 'Particulier' },
              { value: 'ENTREPRISE', label: 'Entreprise' },
              { value: 'ADMINISTRATION', label: 'Administration' },
            ]} />
        </div>
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">{isEdit ? 'Mettre à jour' : 'Créer'}</Button>
        </div>
      </form>
    </Modal>
  );
}
