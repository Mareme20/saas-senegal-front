'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Button, Input } from '@/components/ui';
import { Eye, EyeOff, LogIn, Building2 } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import api from '@/lib/api'; // Vérifie si ton fichier s'appelle axios.ts ou api.ts dans /lib
import { cn } from '@/lib/utils'; // Utilisation de ta fonction cn

export default function ConnexionPage() {
  const [entreprises, setEntreprises] = useState<Array<{ id: string; nom: string; logo?: string }>>([]);
  const [form, setForm] = useState({ email: '', motDePasse: '', entrepriseId: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')
    .replace(/\/api\/v1\/?$/, '')
    .replace(/\/$/, '');
  
  const { login } = useAuthStore();
  const router = useRouter();

  // 1. Charger les entreprises (Route publique)
  useEffect(() => {
    const fetchEntreprises = async () => {
      try {
        const res = await api.get('/entreprise/public/liste');
        // On adapte selon la structure de ton retour API (souvent res.data.data)
        setEntreprises(res.data.data || res.data || []);
      } catch (err) {
        console.error("Erreur liste entreprises:", err);
      }
    };
    fetchEntreprises();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.motDePasse || !form.entrepriseId) {
      toast.error('Veuillez sélectionner une entreprise et remplir vos identifiants');
      return;
    }
    setLoading(true);
    try {
      await login(form.email, form.motDePasse, form.entrepriseId);
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Identifiants incorrects');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-mesh bg-pattern-adinkra flex">
      {/* Panneau gauche — Identité visuelle */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-brand flex-col justify-between p-12">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 mb-8">
            <span className="text-2xl font-bold text-white font-display">S</span>
          </div>
          <h1 className="text-4xl font-bold text-white font-display leading-tight">
            Gérez votre<br />
            <span className="text-gold-400">entreprise</span><br />
            simplement
          </h1>
          <p className="mt-4 text-lg text-white/70 max-w-sm">
            La plateforme tout-en-un conçue pour les PME et TPE sénégalaises.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: '🧾', label: 'Facturation Wave & OM' },
            { icon: '📦', label: 'Gestion de stock' },
            { icon: '📊', label: 'Tableau de bord' },
            { icon: '📒', label: 'Comptabilité SYSCOHADA' },
          ].map((f) => (
            <div key={f.label} className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
              <span className="text-xl">{f.icon}</span>
              <span className="text-sm text-white/90 font-medium">{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Panneau droit — Formulaire */}
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-2xl font-bold text-gray-900 font-display">Connexion</h2>
            <p className="mt-1 text-sm text-gray-500">Accédez à votre outil de gestion</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* LISTE ENTREPRISES AVEC LOGOS */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-brand-500" />
                Entreprise
              </label>
              <div className="max-h-44 overflow-auto rounded-xl border border-gray-200 bg-white p-2 shadow-sm space-y-1.5">
                {entreprises.length === 0 && (
                  <p className="px-2 py-1 text-sm text-gray-400">Aucune entreprise disponible</p>
                )}
                {entreprises.map((ent) => {
                  const selected = form.entrepriseId === ent.id;
                  const logoUrl = ent.logo
                    ? (ent.logo.startsWith('http')
                        ? ent.logo
                        : `${apiBase}${ent.logo.startsWith('/') ? ent.logo : `/${ent.logo}`}`)
                    : null;
                  return (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => setForm({ ...form, entrepriseId: ent.id })}
                      className={cn(
                        'w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors',
                        selected ? 'bg-brand-50 ring-1 ring-brand-200' : 'hover:bg-gray-50'
                      )}
                    >
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-500 text-white font-bold">
                        {logoUrl ? (
                          <img src={logoUrl} alt={`Logo ${ent.nom}`} className="h-full w-full object-cover" />
                        ) : (
                          ent.nom.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className={cn('text-sm truncate', selected ? 'font-semibold text-brand-700' : 'text-gray-700')}>
                          {ent.nom}
                        </p>
                      </div>
                    </button>
                  );
                })}
                <div className="px-2 pt-1">
                  <p className={cn('text-xs', form.entrepriseId ? 'text-emerald-600' : 'text-gray-400')}>
                    {form.entrepriseId ? 'Entreprise sélectionnée' : 'Sélectionnez votre structure'}
                  </p>
                </div>
              </div>
            </div>

            <Input
              label="Adresse email"
              type="email"
              placeholder="votre@boutique.sn"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
              className="rounded-xl h-12"
            />
            
            <Input
              label="Mot de passe"
              type={showPwd ? 'text' : 'password'}
              placeholder="••••••••"
              value={form.motDePasse}
              onChange={(e) => setForm({ ...form, motDePasse: e.target.value })}
              className="rounded-xl h-12"
              rightIcon={
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="text-gray-400 hover:text-brand-500 transition-colors">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Button 
              type="submit" 
              loading={loading} 
              icon={<LogIn className="h-4 w-4" />} 
              className="w-full btn-lg h-12 rounded-xl bg-brand-600 hover:bg-brand-700 shadow-lg shadow-brand-500/20 mt-2"
            >
              Se connecter
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Pas encore de compte ?{' '}
            <a href="/auth/inscription" className="text-brand-600 font-bold hover:underline">
              S'inscrire
            </a>
          </p>

          <div className="mt-8 rounded-2xl border border-blue-100 p-4 bg-blue-50/50">
            <p className="text-[11px] uppercase tracking-wider font-bold text-blue-600 mb-1">Aide</p>
            <p className="text-xs text-blue-700/70 leading-relaxed">
              Le nom de votre entreprise doit figurer dans la liste. Si ce n'est pas le cas, contactez votre administrateur.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
