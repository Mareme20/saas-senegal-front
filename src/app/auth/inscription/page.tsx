'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button, Input } from '@/components/ui';
import { toast } from '@/components/ui/Toaster';

export default function InscriptionPage() {
  const [form, setForm] = useState({ nomEntreprise: '', prenom: '', nom: '', email: '', motDePasse: '' });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      toast.success('Compte créé avec succès !');
      setTimeout(() => router.push('/auth/connexion'), 1500);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur lors de la création du compte');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-mesh flex items-center justify-center p-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 animate-fade-up">
        <div className="mb-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 mx-auto mb-4">
            <span className="text-xl font-bold text-white font-display">S</span>
          </div>
          <h1 className="text-2xl font-bold font-display">Créer votre compte</h1>
          <p className="text-sm text-gray-500 mt-1">Gratuit — aucune carte requise</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nom de l'entreprise" value={form.nomEntreprise}
            onChange={(e) => setForm({ ...form, nomEntreprise: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Prénom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required />
            <Input label="Nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
          </div>
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Mot de passe" type="password" value={form.motDePasse} onChange={(e) => setForm({ ...form, motDePasse: e.target.value })} required />
          <Button type="submit" loading={loading} className="w-full">Créer mon compte</Button>
        </form>
        <p className="mt-5 text-center text-xs text-gray-400">
          Déjà inscrit ? <a href="/auth/connexion" className="text-brand-500 font-medium hover:underline">Se connecter</a>
        </p>
      </div>
    </div>
  );
}
