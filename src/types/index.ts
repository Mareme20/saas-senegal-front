// ── Enums (miroir du backend) ────────────────────────────────
export type Plan = 'STARTER' | 'PRO' | 'ENTERPRISE';
export type Role = 'GERANT' | 'COMPTABLE' | 'CAISSIER' | 'EMPLOYE';
export type TypeClient = 'PARTICULIER' | 'ENTREPRISE' | 'ADMINISTRATION';
export type TypeFacture = 'DEVIS' | 'FACTURE' | 'AVOIR' | 'BON_COMMANDE';
export type StatutFacture = 'BROUILLON' | 'ENVOYEE' | 'PARTIELLEMENT_PAYEE' | 'PAYEE' | 'EN_RETARD' | 'ANNULEE';
export type MethodePaiement = 'ESPECES' | 'WAVE' | 'ORANGE_MONEY' | 'FREE_MONEY' | 'VIREMENT' | 'CHEQUE' | 'CARTE';
export type StatutPaiement = 'EN_ATTENTE' | 'CONFIRME' | 'ECHOUE' | 'REMBOURSE';
export type TypeMouvement = 'ENTREE' | 'SORTIE' | 'AJUSTEMENT' | 'RETOUR';
export type TypeJournal = 'VENTES' | 'ACHATS' | 'CAISSE' | 'BANQUE' | 'OPERATIONS_DIVERSES';

// ── Entités ──────────────────────────────────────────────────
export interface Entreprise {
  id: string;
  nom: string;
  siret?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  ville?: string;
  logo?: string;
  devise: string;
  langue: 'fr' | 'wo';
  plan: Plan;
  actif: boolean;
  createdAt: string;
}

export interface Utilisateur {
  id: string;
  entrepriseId: string;
  email: string;
  telephone?: string;
  prenom: string;
  nom: string;
  role: Role;
  actif: boolean;
  dernierLogin?: string;
  createdAt: string;
}

export interface Categorie {
  id: string;
  entrepriseId: string;
  nom: string;
  description?: string;
  produits?: Produit[];
  createdAt: string;
}

export interface Produit {
  id: string;
  entrepriseId: string;
  categorieId?: string;
  categorie?: Categorie;
  reference?: string;
  codeBarres?: string;
  nom: string;
  description?: string;
  image?: string;
  prixVente: number;
  prixAchat?: number;
  tva: number;
  unite: string;
  stockActuel: number;
  stockMinimum: number;
  stockMaximum?: number;
  actif: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MouvementStock {
  id: string;
  produitId: string;
  produit?: Produit;
  type: TypeMouvement;
  quantite: number;
  quantiteAvant: number;
  quantiteApres: number;
  motif?: string;
  reference?: string;
  createdAt: string;
}

export interface Client {
  id: string;
  entrepriseId: string;
  code?: string;
  nom: string;
  prenom?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  quartier?: string;
  ville?: string;
  type: TypeClient;
  notes?: string;
  createdAt: string;
  factures?: Facture[];
}

export interface Fournisseur {
  id: string;
  entrepriseId: string;
  nom: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  ville?: string;
  ninea?: string;
  notes?: string;
  actif: boolean;
  createdAt: string;
}

export interface LigneFacture {
  id: string;
  factureId: string;
  produitId?: string;
  produit?: Produit;
  designation: string;
  quantite: number;
  prixUnitaire: number;
  tva: number;
  montantHT: number;
  montantTTC: number;
  ordre: number;
}

export interface Facture {
  id: string;
  entrepriseId: string;
  clientId?: string;
  client?: Client;
  creePar: string;
  createur?: Utilisateur;
  numero: string;
  type: TypeFacture;
  statut: StatutFacture;
  dateEmission: string;
  dateEcheance?: string;
  dateReglement?: string;
  sousTotal: number;
  montantTva: number;
  montantTotal: number;
  montantPaye: number;
  notes?: string;
  conditionsPaiement?: string;
  lignes?: LigneFacture[];
  paiements?: Paiement[];
  createdAt: string;
}

export interface Paiement {
  id: string;
  entrepriseId: string;
  factureId?: string;
  facture?: Facture;
  montant: number;
  methode: MethodePaiement;
  statut: StatutPaiement;
  reference?: string;
  transactionId?: string;
  telephone?: string;
  notes?: string;
  createdAt: string;
}

export interface EcritureComptable {
  id: string;
  entrepriseId: string;
  journal: TypeJournal;
  date: string;
  numeroCompte: string;
  libelleCompte: string;
  libelle: string;
  debit: number;
  credit: number;
  pieceRef?: string;
  factureId?: string;
  solde?: number;
  createdAt: string;
}

// ── API Response shapes ──────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ── Dashboard KPIs ────────────────────────────────────────────
export interface DashboardKpis {
  ventesJour: { montant: number; nbFactures: number };
  ventesMois: { montant: number; nbFactures: number };
  facturesEnAttente: { montant: number; count: number };
  stockAlertes: number;
  derniersPaiements: Paiement[];
  parMethode: Array<{ methode: MethodePaiement; montant: number; count: number }>;
}

export interface VenteParJour {
  date: string;
  nb_factures: string;
  montant: string;
}

export interface TopProduit {
  id: string;
  nom: string;
  reference?: string;
  quantite_vendue: string;
  chiffre_affaires: string;
}

// ── Auth ─────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  role: Role;
  telephone?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  utilisateur: AuthUser;
  entreprise: { id: string; nom: string; plan: Plan; logo?: string };
}

// ── Comptabilité ──────────────────────────────────────────────
export interface Balance {
  compte: string;
  libelle: string;
  totalDebit: string;
  totalCredit: string;
  solde: string;
}

export interface CompteResultat {
  exercice: number;
  produits: number;
  charges: number;
  resultatNet: number;
}
