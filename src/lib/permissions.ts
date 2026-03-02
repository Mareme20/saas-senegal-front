import { Role } from '@/types';

const ALL_ROLES: Role[] = ['GERANT', 'COMPTABLE', 'CAISSIER', 'EMPLOYE'];

const ROUTE_ACCESS: Array<{ prefix: string; roles: Role[] }> = [
  { prefix: '/dashboard', roles: ALL_ROLES },
  { prefix: '/produits', roles: ALL_ROLES },
  { prefix: '/categories', roles: ['GERANT'] },
  { prefix: '/stock', roles: ALL_ROLES },
  { prefix: '/factures', roles: ALL_ROLES },
  { prefix: '/clients', roles: ALL_ROLES },
  { prefix: '/paiements', roles: ALL_ROLES },
  { prefix: '/fournisseurs', roles: ['GERANT'] },
  { prefix: '/comptabilite', roles: ['GERANT', 'COMPTABLE'] },
  { prefix: '/analytiques', roles: ['GERANT', 'COMPTABLE'] },
  { prefix: '/equipe', roles: ALL_ROLES },
  { prefix: '/parametres', roles: ['GERANT'] },
];

export function hasRole(role: Role | undefined, allowed: Role[]): boolean {
  return !!role && allowed.includes(role);
}

export function canAccessRoute(pathname: string, role: Role | undefined): boolean {
  const matched = ROUTE_ACCESS.find((route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`));
  if (!matched) return true;
  return hasRole(role, matched.roles);
}

export function canManageCategories(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT']);
}

export function canManageFournisseurs(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT']);
}

export function canCreateOrUpdateProduit(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT', 'CAISSIER']);
}

export function canDeleteProduit(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT']);
}

export function canSendFactureNotification(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT', 'CAISSIER']);
}

export function canViewComptabilite(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT', 'COMPTABLE']);
}

export function canManageEquipe(role: Role | undefined): boolean {
  return hasRole(role, ['GERANT']);
}
