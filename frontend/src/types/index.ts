export type Role = 'admin' | 'vendedor';

export interface User {
  id: number;
  nombre: string;
  email: string;
  role: Role;
  failedAttempts: number;
  lockedUntil: string | null;
}

export interface StoredUser extends User {
  password: string;
}

export interface Product {
  id: number;
  codigo: string;
  nombre: string;
  categoria: 'Escolar' | 'Oficina' | 'Papelería' | 'Arte';
  precio: number;
  stock: number;
  createdAt: string;
  deletedAt: string | null;
}

export interface Client {
  id: number;
  nombre: string;
  nitCi: string;
  telefono: string;
  email: string;
  tipo: 'Particular' | 'Colegio' | 'Empresa';
  createdAt: string;
  deletedAt: string | null;
}

export interface Supplier {
  id: number;
  empresa: string;
  contacto: string;
  nit: string;
  telefono: string;
  email: string;
  rubro: 'Escolar' | 'Oficina' | 'Papelería' | 'Arte' | 'General';
  createdAt: string;
  deletedAt: string | null;
}

export interface CartItem {
  producto: Product;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  ticketId: string;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  fecha: string;
  vendedor: string;
}

export interface AccessLog {
  id: number;
  usuario: string;
  ip: string;
  evento: 'ingreso' | 'salida';
  browser: string;
  fechaHora: string;
}

export type PaymentMethod = 'Efectivo' | 'QR';

export interface Sale {
  id: number;
  ticketId: string;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  metodoPago: PaymentMethod;
  fecha: string;
  vendedor: string;
}