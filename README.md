# 🇸🇳 SaaS PME Sénégal — Frontend Next.js

Interface de gestion moderne pour PME/TPE sénégalaises.

## Stack

- **Next.js 14** (App Router)
- **TypeScript** + Tailwind CSS
- **React Query** (data fetching)
- **Zustand** (state management)
- **Recharts** (graphiques)
- **Socket.io-client** (temps réel)
- **Framer Motion** (animations)

## Démarrage

```bash
npm install
cp .env.local.example .env.local
# Renseignez NEXT_PUBLIC_API_URL (URL de votre backend)

npm run dev   # http://localhost:3000
```

## Variables d'environnement

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

## Pages

| Route | Description |
|---|---|
| `/auth/connexion` | Connexion |
| `/auth/inscription` | Créer un compte |
| `/dashboard` | Tableau de bord KPIs |
| `/produits` | Catalogue + stock |
| `/stock` | Alertes + mouvements |
| `/factures` | Facturation & devis |
| `/clients` | CRM clients |
| `/paiements` | Paiements + Wave/Orange |
| `/fournisseurs` | Gestion fournisseurs |
| `/comptabilite` | Grand livre, balance, compte de résultat |
| `/analytiques` | Graphiques avancés |
| `/equipe` | Gestion équipe |
| `/parametres` | Paramètres entreprise |

## Fonctionnalités

- ✅ Auth JWT avec refresh token automatique
- ✅ Dashboard temps réel (WebSocket)
- ✅ Génération lien Wave Pay
- ✅ Envoi factures WhatsApp/SMS
- ✅ Téléchargement PDF factures
- ✅ Comptabilité SYSCOHADA
- ✅ Upload logo et images produits
- ✅ Mode sidebar collapsible
- ✅ Notifications toast
- ✅ Design africain moderne (Playfair Display + Plus Jakarta Sans)
