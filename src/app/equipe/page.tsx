'use client';
import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Utilisateur, Role } from '@/types';
import { Table, Button, Input, Select, Modal, Card, Badge, EmptyState } from '@/components/ui';
import { formatDate, initiales, ROLE_LABELS, cn } from '@/lib/utils';
import { Plus, Edit3, UserX, Key, Users } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import { useAuthStore } from '@/store/auth.store';
import { canManageEquipe } from '@/lib/permissions';

const ROLE_COLORS: Record<Role, string> = {
  GERANT: 'bg-brand-100 text-brand-700',
  COMPTABLE: 'bg-purple-100 text-purple-700',
  CAISSIER: 'bg-blue-100 text-blue-700',
  EMPLOYE: 'bg-gray-100 text-gray-600',
};

export default function EquipePage() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const canManage = canManageEquipe(currentUser?.role);
  const [modal, setModal] = useState<{ open: boolean; utilisateur?: Utilisateur }>({ open: false });
  const [pwdModal, setPwdModal] = useState(false);

  const { data: utilisateurs = [], isLoading } = useQuery<Utilisateur[]>({
    queryKey: ['utilisateurs'],
    queryFn: async () => (await api.get('/utilisateurs')).data.data,
    enabled: canManage,
  });

  const toggleActif = async (u: Utilisateur) => {
    try {
      await api.put(`/utilisateurs/${u.id}`, { actif: !u.actif });
      qc.invalidateQueries({ queryKey: ['utilisateurs'] });
      toast.success(u.actif ? 'Compte désactivé' : 'Compte réactivé');
    } catch { toast.error('Erreur'); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Mon équipe</h1>
          <p className="text-sm text-gray-500">
            {canManage ? `${utilisateurs.length} membre(s)` : 'Gestion de votre compte'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={<Key className="h-4 w-4" />} onClick={() => setPwdModal(true)}>
            Changer mdp
          </Button>
          {canManage && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>Ajouter un membre</Button>
          )}
        </div>
      </div>

      {canManage ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-5 h-32 skeleton" />)
        ) : (
          utilisateurs.map((u) => (
            <Card key={u.id} className={cn('p-5', !u.actif && 'opacity-50')}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white font-bold text-sm">
                  {initiales(u.prenom, u.nom)}
                </div>
                <Badge label={ROLE_LABELS[u.role]} className={ROLE_COLORS[u.role]} />
              </div>
              <p className="font-semibold text-sm text-gray-900">{u.prenom} {u.nom}</p>
              <p className="text-xs text-gray-400 truncate">{u.email}</p>
              <p className="text-xs text-gray-400 mt-1">{u.dernierLogin ? `Dernière connexion: ${formatDate(u.dernierLogin)}` : 'Jamais connecté'}</p>

              {currentUser?.role === 'GERANT' && currentUser.id !== u.id && (
                <div className="flex gap-1 mt-3">
                  <button onClick={() => setModal({ open: true, utilisateur: u })}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => toggleActif(u)}
                    className={cn('p-1.5 rounded transition-colors', u.actif ? 'hover:bg-red-50 text-gray-400 hover:text-red-500' : 'hover:bg-green-50 text-gray-400 hover:text-green-500')}>
                    <UserX className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </Card>
          ))
        )}
        </div>
      ) : (
        <Card className="p-5">
          <p className="text-sm text-gray-600">
            Vous pouvez changer votre mot de passe. La gestion de l&apos;équipe est réservée au rôle Gérant.
          </p>
        </Card>
      )}

      {canManage && (
        <UtilisateurModal open={modal.open} utilisateur={modal.utilisateur}
          onClose={() => setModal({ open: false })}
          onSuccess={() => { qc.invalidateQueries({ queryKey: ['utilisateurs'] }); setModal({ open: false }); }} />
      )}

      {pwdModal && <ChangerMdpModal onClose={() => setPwdModal(false)} />}
    </div>
  );
}

function UtilisateurModal({ open, utilisateur, onClose, onSuccess }: {
  open: boolean; utilisateur?: Utilisateur; onClose: () => void; onSuccess: () => void;
}) {
  const isEdit = !!utilisateur;
  const [form, setForm] = useState({
    email: '', prenom: '',
    nom: '', telephone: '',
    role: 'EMPLOYE' as Role, motDePasse: '',
  });
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens or utilisateur changes
  useEffect(() => {
    if (open) {
      setForm({
        email: utilisateur?.email || '',
        prenom: utilisateur?.prenom || '',
        nom: utilisateur?.nom || '',
        telephone: utilisateur?.telephone || '',
        role: utilisateur?.role || 'EMPLOYE',
        motDePasse: '',
      });
    }
  }, [open, utilisateur]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/utilisateurs/${utilisateur!.id}`, {
          prenom: form.prenom,
          nom: form.nom,
          telephone: form.telephone || undefined,
          role: form.role,
        });
        toast.success('Mis à jour');
      } else {
        await api.post('/utilisateurs', form);
        toast.success('Membre ajouté');
      }
      onSuccess();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Modifier le membre' : 'Nouveau membre'} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Prénom *" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required />
          <Input label="Nom *" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
        </div>
        <Input label="Email *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        {!isEdit && <Input label="Mot de passe *" type="password" value={form.motDePasse} onChange={(e) => setForm({ ...form, motDePasse: e.target.value })} required />}
        <Select label="Rôle" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
          options={Object.entries(ROLE_LABELS).map(([v, l]) => ({ value: v, label: l }))} />
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">{isEdit ? 'Mettre à jour' : 'Ajouter'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ChangerMdpModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ ancien: '', nouveau: '', confirmer: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.nouveau !== form.confirmer) { toast.error('Les mots de passe ne correspondent pas'); return; }
    setLoading(true);
    try {
      await api.patch('/utilisateurs/mot-de-passe', { ancien: form.ancien, nouveau: form.nouveau });
      toast.success('Mot de passe changé');
      onClose();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <Modal open onClose={onClose} title="Changer mon mot de passe" size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input label="Mot de passe actuel" type="password" value={form.ancien} onChange={(e) => setForm({ ...form, ancien: e.target.value })} required />
        <Input label="Nouveau mot de passe" type="password" value={form.nouveau} onChange={(e) => setForm({ ...form, nouveau: e.target.value })} required />
        <Input label="Confirmer" type="password" value={form.confirmer} onChange={(e) => setForm({ ...form, confirmer: e.target.value })} required />
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} type="button" className="flex-1">Annuler</Button>
          <Button type="submit" loading={loading} className="flex-1">Changer</Button>
        </div>
      </form>
    </Modal>
  );
}
