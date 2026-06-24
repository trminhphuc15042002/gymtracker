const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  workouts: {
    list: (params?: Record<string, string>) => {
      const q = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ workouts: any[]; total: number }>(`/workouts${q}`);
    },
    get: (id: string) => request<any>(`/workouts/${id}`),
    create: (data: any) => request<any>('/workouts', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/workouts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/workouts/${id}`, { method: 'DELETE' }),
    types: () => request<string[]>('/workouts/types/list'),
  },
  exercises: {
    list: (params?: Record<string, string>) => {
      const q = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any[]>(`/exercises${q}`);
    },
    get: (id: string) => request<any>(`/exercises/${id}`),
    create: (data: any) => request<any>('/exercises', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/exercises/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/exercises/${id}`, { method: 'DELETE' }),
    groups: () => request<string[]>('/exercises/groups/list'),
    equipment: () => request<string[]>('/exercises/equipment/list'),
  },
  intensity: {
    list: () => request<any[]>('/intensity'),
    create: (data: any) => request<any>('/intensity', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/intensity/${id}`, { method: 'DELETE' }),
  },
  stats: {
    dashboard: (days?: number) => request<any>(`/stats/dashboard?days=${days || 30}`),
    exercise: (id: string, days?: number) => request<any>(`/stats/exercise/${id}?days=${days || 90}`),
    volume: (days?: number) => request<any>(`/stats/volume?days=${days || 30}`),
    frequency: (days?: number) => request<any>(`/stats/frequency?days=${days || 90}`),
  },
};