const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'libreria_lider_token';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join('. ')
      : data?.message || 'Error al comunicarse con el servidor.';
    throw new Error(msg);
  }

  return data as T;
}

export const api = {
  // === AUTENTICACIÓN ===
  getCaptcha: () =>
    request<{ captchaId: string; captchaSvg: string }>('/auth/captcha'),

  login: (body: {
    email: string;
    password: string;
    captchaId: string;
    captchaText: string;
  }) =>
    request<{
      access_token: string;
      user: {
        id: number;
        nombre: string;
        email: string;
        role: 'admin' | 'vendedor';
        failedAttempts: number;
        lockedUntil: string | null;
      };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  getProfile: () =>
    request<{
      id: number;
      nombre: string;
      email: string;
      role: 'admin' | 'vendedor';
    }>('/auth/profile'),

  forgotPassword: (email: string) =>
    request<{ message: string; sentByEmail?: boolean; resetToken?: string }>(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    ),

  resetPassword: (body: { email: string; token: string; newPassword: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // === LOGS DE ACCESO ===
  getLogs: () => request<any[]>('/logs'),

  // === USUARIOS ===
  getUsers: (includeDeleted = false) =>
    request<any[]>(`/users?includeDeleted=${includeDeleted}`),

  createUser: (body: {
    nombre: string;
    email: string;
    password: string;
    role: 'admin' | 'vendedor';
  }) =>
    request<any>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteUser: (id: number) =>
    request<{ message: string }>(`/users/${id}`, { method: 'DELETE' }),

  restoreUser: (id: number) =>
    request<any>(`/users/${id}/restore`, { method: 'PATCH' }),

  // === PRODUCTOS (INVENTARIO) ===
  getProducts: (includeDeleted = true) =>
    request<any[]>(`/products?includeDeleted=${includeDeleted}`),

  createProduct: (body: {
    codigo: string;
    nombre: string;
    categoria: string;
    precio: number;
    stock: number;
  }) =>
    request<any>('/products', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateProduct: (
    id: number,
    body: Partial<{
      codigo: string;
      nombre: string;
      categoria: string;
      precio: number;
      stock: number;
    }>,
  ) =>
    request<any>(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteProduct: (id: number) =>
    request<{ message: string }>(`/products/${id}`, { method: 'DELETE' }),

  restoreProduct: (id: number) =>
    request<any>(`/products/${id}/restore`, { method: 'PATCH' }),

  // === CLIENTES ===
  getClients: (includeDeleted = true) =>
    request<any[]>(`/clients?includeDeleted=${includeDeleted}`),

  createClient: (body: {
    nombre: string;
    nitCi: string;
    telefono: string;
    email?: string;
    tipo: string;
  }) =>
    request<any>('/clients', {
      method: 'POST',
      body: JSON.stringify({
        ...body,
        email: body.email?.trim() || undefined,
      }),
    }),

  updateClient: (
    id: number,
    body: Partial<{
      nombre: string;
      nitCi: string;
      telefono: string;
      email?: string;
      tipo: string;
    }>,
  ) =>
    request<any>(`/clients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...body,
        email: body.email?.trim() || undefined,
      }),
    }),

  deleteClient: (id: number) =>
    request<{ message: string }>(`/clients/${id}`, { method: 'DELETE' }),

  restoreClient: (id: number) =>
    request<any>(`/clients/${id}/restore`, { method: 'PATCH' }),

  // === PROVEEDORES ===
  getSuppliers: (includeDeleted = true) =>
    request<any[]>(`/suppliers?includeDeleted=${includeDeleted}`),

  createSupplier: (body: {
    empresa: string;
    contacto: string;
    nit: string;
    telefono: string;
    email?: string;
    rubro: string;
  }) =>
    request<any>('/suppliers', {
      method: 'POST',
      body: JSON.stringify({
        ...body,
        email: body.email?.trim() || undefined,
      }),
    }),

  updateSupplier: (
    id: number,
    body: Partial<{
      empresa: string;
      contacto: string;
      nit: string;
      telefono: string;
      email?: string;
      rubro: string;
    }>,
  ) =>
    request<any>(`/suppliers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...body,
        email: body.email?.trim() || undefined,
      }),
    }),

  deleteSupplier: (id: number) =>
    request<{ message: string }>(`/suppliers/${id}`, { method: 'DELETE' }),

  restoreSupplier: (id: number) =>
    request<any>(`/suppliers/${id}/restore`, { method: 'PATCH' }),

  // === VENTAS ===
  getSales: (includeDeleted = false) =>
    request<any[]>(`/sales?includeDeleted=${includeDeleted}`),

  createSale: (body: {
    metodoPago: 'Efectivo' | 'QR';
    tipoTicket?: 'TK' | 'VR';
    items: { productoId: number; cantidad: number }[];
  }) =>
    request<{
      ticketId: string;
      metodoPago: 'Efectivo' | 'QR';
      totalTicket: number;
      sales: any[];
    }>('/sales', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteSale: (id: number) =>
    request<{ message: string }>(`/sales/${id}`, { method: 'DELETE' }),

  // === GASTOS DEL DÍA ===
  getExpenses: (includeDeleted = false) =>
    request<any[]>(`/expenses?includeDeleted=${includeDeleted}`),

  createExpense: (body: { concepto: string; monto: number }) =>
    request<any>('/expenses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteExpense: (id: number) =>
    request<{ message: string }>(`/expenses/${id}`, { method: 'DELETE' }),

  // === ASISTENTE IA (NAVY) ===
  chatWithNavy: (body: {
    message: string;
    history?: { role: 'user' | 'model'; text: string }[];
  }) =>
    request<{ reply: string; engine: 'gemini' | 'local' }>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};