import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Montants FCFA ────────────────────────────────────────────
export function formatMontant(v: number | string, short = false): string {
  const n = Number(v);
  if (isNaN(n)) return '—';
  if (short && Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}M FCFA`;
  }
  if (short && Math.abs(n) >= 1_000) {
    return `${(n / 1_000).toFixed(0)}K FCFA`;
  }
  // fr-SN can render thousand separators as "/" in some environments.
  // Force fr-FR style to keep space grouping: 141 600 FCFA.
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) + ' FCFA';
}

// ── Dates ────────────────────────────────────────────────────
export function formatDate(d: string | Date, fmt = 'dd/MM/yyyy'): string {
  if (!d) return '—';
  try {
    return format(new Date(d), fmt, { locale: fr });
  } catch {
    return '—';
  }
}

export function fromNow(d: string | Date): string {
  try {
    return formatDistanceToNow(new Date(d), { addSuffix: true, locale: fr });
  } catch {
    return '—';
  }
}

// ── Statuts ──────────────────────────────────────────────────
export const STATUT_FACTURE_LABELS: Record<string, string> = {
  BROUILLON: 'Brouillon',
  ENVOYEE: 'Envoyée',
  PARTIELLEMENT_PAYEE: 'Partiel.',
  PAYEE: 'Payée',
  EN_RETARD: 'En retard',
  ANNULEE: 'Annulée',
};

export const STATUT_FACTURE_COLORS: Record<string, string> = {
  BROUILLON: 'bg-gray-100 text-gray-600',
  ENVOYEE: 'bg-blue-50 text-blue-700',
  PARTIELLEMENT_PAYEE: 'bg-amber-50 text-amber-700',
  PAYEE: 'bg-emerald-50 text-emerald-700',
  EN_RETARD: 'bg-red-50 text-red-700',
  ANNULEE: 'bg-gray-100 text-gray-400',
};

export const METHODE_LABELS: Record<string, string> = {
  ESPECES: 'Espèces',
  WAVE: 'Wave',
  ORANGE_MONEY: 'Orange Money',
  FREE_MONEY: 'Free Money',
  VIREMENT: 'Virement',
  CHEQUE: 'Chèque',
  CARTE: 'Carte',
};

export const METHODE_ICONS: Record<string, string> = {
  WAVE: '🌊',
  ORANGE_MONEY: '🟠',
  FREE_MONEY: '🟢',
  ESPECES: '💵',
  VIREMENT: '🏦',
  CHEQUE: '📝',
  CARTE: '💳',
};

export const ROLE_LABELS: Record<string, string> = {
  GERANT: 'Gérant',
  COMPTABLE: 'Comptable',
  CAISSIER: 'Caissier',
  EMPLOYE: 'Employé',
};

export const TYPE_FACTURE_LABELS: Record<string, string> = {
  FACTURE: 'Facture',
  DEVIS: 'Devis',
  AVOIR: 'Avoir',
  BON_COMMANDE: 'Bon de commande',
};

// ── Initiales ────────────────────────────────────────────────
export function initiales(prenom: string, nom: string): string {
  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

// ── Pourcentage ──────────────────────────────────────────────
export function pct(val: number, total: number): number {
  if (!total) return 0;
  return Math.round((val / total) * 100);
}

// ── Couleur stock ────────────────────────────────────────────
export function stockColor(actuel: number, minimum: number): string {
  if (actuel <= 0) return 'text-red-600';
  if (actuel <= minimum) return 'text-amber-600';
  return 'text-emerald-600';
}
