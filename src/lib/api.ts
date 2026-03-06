import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default api;

export const exportFactures = async (format: 'excel' | 'csv' = 'excel') => {
  const response = await api.get(`/exports/factures?format=${format}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const exportClients = async (format: 'excel' | 'csv' = 'excel') => {
  const response = await api.get(`/exports/clients?format=${format}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const exportProduits = async (format: 'excel' | 'csv' = 'excel') => {
  const response = await api.get(`/exports/produits?format=${format}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const exportFournisseurs = async (format: 'excel' | 'csv' = 'excel') => {
  const response = await api.get(`/exports/fournisseurs?format=${format}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const exportGrandLivre = async (format: 'excel' | 'csv' = 'excel', exercice?: number) => {
  const params = new URLSearchParams({ format });
  if (exercice) params.append('exercice', exercice.toString());
  const response = await api.get(`/exports/grand-livre?${params}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const getRapportVentes = async (dateDebut: string, dateFin: string, groupePar: 'jour' | 'semaine' | 'mois' = 'jour') => {
  const params = new URLSearchParams({ dateDebut, dateFin, groupePar });
  const response = await api.get(`/rapports/ventes?${params}`);
  return response.data.data;
};

export const getRapportRentabilite = async () => {
  const response = await api.get('/rapports/rentabilite');
  return response.data.data;
};

export const getRapportCreances = async () => {
  const response = await api.get('/rapports/creances');
  return response.data.data;
};

export const getRapportCharges = async (dateDebut: string, dateFin: string) => {
  const params = new URLSearchParams({ dateDebut, dateFin });
  const response = await api.get(`/rapports/charges?${params}`);
  return response.data.data;
};

export const getRapportCAMensuel = async (annee: number) => {
  const response = await api.get(`/rapports/ca-mensuel?annee=${annee}`);
  return response.data.data;
};

export const getRapprochement = async (dateDebut: string, dateFin: string) => {
  const params = new URLSearchParams({ dateDebut, dateFin });
  const response = await api.get(`/rapports/rapprochement?${params}`);
  return response.data.data;
};

export const transformerFacture = async (id: string, type: 'FACTURE' | 'BON_COMMANDE') => {
  const response = await api.post(`/factures/${id}/transformer`, { type });
  return response.data.data;
};

export const signerFacture = async (id: string, signature: string) => {
  const response = await api.post(`/factures/${id}/signer`, { signature });
  return response.data.data;
};
