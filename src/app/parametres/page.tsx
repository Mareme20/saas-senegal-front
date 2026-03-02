'use client';
import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Entreprise } from '@/types';
import { Button, Input, Select, Card } from '@/components/ui';
import { toast } from '@/components/ui/Toaster';
import { Settings, Save, Upload } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

export default function ParametresPage() {
  const qc = useQueryClient();
  const { updateEntreprise } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')
    .replace(/\/api\/v1\/?$/, '')
    .replace(/\/$/, '');

  const { data: entreprise } = useQuery<Entreprise>({
    queryKey: ['entreprise'],
    queryFn: async () => (await api.get('/entreprise')).data.data,
  });

  const [form, setForm] = useState({
    nom: '',
    telephone: '',
    email: '',
    adresse: '',
    ville: 'Dakar',
    siret: '',
    langue: 'fr',
  });

  const logoUrl = entreprise?.logo
    ? (entreprise.logo.startsWith('http')
        ? entreprise.logo
        : `${apiBase}${entreprise.logo.startsWith('/') ? entreprise.logo : `/${entreprise.logo}`}`)
    : null;

  // Sync form when entreprise data loads
  useEffect(() => {
    if (entreprise) {
      setForm({
        nom: entreprise.nom || '',
        telephone: entreprise.telephone || '',
        email: entreprise.email || '',
        adresse: entreprise.adresse || '',
        ville: entreprise.ville || 'Dakar',
        siret: entreprise.siret || '',
        langue: entreprise.langue || 'fr',
      });
    }
  }, [entreprise]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/entreprise', form);
      updateEntreprise({ nom: form.nom });
      qc.invalidateQueries({ queryKey: ['entreprise'] });
      toast.success('Paramètres sauvegardés');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const { data } = await api.post('/upload/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateEntreprise({ logo: data?.data?.url });
      qc.invalidateQueries({ queryKey: ['entreprise'] });
      toast.success('Logo mis à jour');
    } catch { toast.error('Erreur upload logo'); }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold font-display">Paramètres</h1>
        <p className="text-sm text-gray-500">Configuration de votre entreprise</p>
      </div>

      {/* Plan */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-700">Plan actuel</p>
            <p className="text-xs text-gray-400 mt-0.5">Votre abonnement</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-700">
              ⚡ {entreprise?.plan || 'STARTER'}
            </span>
            <button className="btn btn-secondary btn-sm">Mettre à niveau</button>
          </div>
        </div>
      </Card>

      {/* Informations entreprise */}
      <Card className="p-6">
        <h2 className="text-base font-semibold text-gray-800 mb-5 flex items-center gap-2">
          <Settings className="h-5 w-5 text-brand-500" />
          Informations de l'entreprise
        </h2>

        {/* Logo */}
        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand-500 text-white text-2xl font-bold font-display">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="h-full w-full rounded-xl object-cover" />
            ) : (
              entreprise?.nom?.charAt(0) || 'E'
            )}
          </div>
          <div>
            <label className="btn btn-secondary btn-sm cursor-pointer">
              <Upload className="h-4 w-4" />
              Changer le logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP. Max 10 Mo</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nom de l'entreprise *" value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })} required className="col-span-2" />
            <Input label="Téléphone" value={form.telephone}
              onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            <Input label="Email" type="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Adresse" value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })} className="col-span-2" />
            <Input label="Ville" value={form.ville}
              onChange={(e) => setForm({ ...form, ville: e.target.value })} />
            <Input label="NINEA" value={form.siret}
              onChange={(e) => setForm({ ...form, siret: e.target.value })}
              placeholder="Numéro d'identification nationale..." />
            <Select label="Langue" value={form.langue}
              onChange={(e) => setForm({ ...form, langue: e.target.value })}
              options={[{ value: 'fr', label: 'Français' }, { value: 'wo', label: 'Wolof' }]} />
          </div>

          <div className="pt-2">
            <Button type="submit" loading={loading} icon={<Save className="h-4 w-4" />}>
              Sauvegarder les modifications
            </Button>
          </div>
        </form>
      </Card>

      {/* Infos supplémentaires */}
      <Card className="p-5 bg-gray-50 border-dashed">
        <p className="text-sm font-semibold text-gray-600 mb-2">🇸🇳 Spécifique Sénégal</p>
        <div className="space-y-1 text-xs text-gray-500">
          <p>• Devise : Franc CFA (XOF) — TVA 18%</p>
          <p>• Plan comptable SYSCOHADA (OHADA)</p>
          <p>• Paiements : Wave, Orange Money, Free Money</p>
          <p>• SMS : Africa's Talking — WhatsApp Business</p>
        </div>
      </Card>
    </div>
  );
}
