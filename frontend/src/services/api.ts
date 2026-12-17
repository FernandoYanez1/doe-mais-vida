import type { ApiError, CampaignFilters } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api';

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiRequestError';
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Partial<ApiError>;
    throw new ApiRequestError(body.error ?? 'Não foi possível concluir a solicitação.', response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  listCampaigns: (filters: CampaignFilters = {}) => {
    const query = new URLSearchParams();
    if (filters.categoria) query.set('categoria', filters.categoria);
    if (filters.publicoCausa) query.set('publicoCausa', filters.publicoCausa);
    if (filters.status) query.set('status', filters.status);
    return request<unknown[]>(`/campanhas${query.size ? `?${query}` : ''}`);
  },
  listTransparency: () => request<unknown[]>('/transparencia'),
  login: (email: string, senha: string) => request<unknown>('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) }),
  register: (data: Record<string, unknown>) => request<unknown>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  createDonation: (data: Record<string, unknown>, token: string) => request<unknown>('/doacoes', { method: 'POST', body: JSON.stringify(data) }, token),
  myDonations: (token: string) => request<unknown[]>('/minhas-doacoes', {}, token),
};
