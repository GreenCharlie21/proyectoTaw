import { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  UserCheck,
  Truck,
  BarChart3,
  Users,
  ShieldAlert,
  Menu,
  X,
} from 'lucide-react';
import { BrandGeometricMark } from './AbstractArt';
import type { User } from '../types';

interface NavbarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Navbar({ user, activeTab, setActiveTab }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'vendedor'] },
    { id: 'ventas', label: 'Ventas', icon: ShoppingCart, roles: ['admin', 'vendedor'] },
    { id: 'inventario', label: 'Inventario', icon: Package, roles: ['admin', 'vendedor'] },
    { id: 'clientes', label: 'Clientes', icon: UserCheck, roles: ['admin', 'vendedor'] },
    { id: 'proveedores', label: 'Proveedores', icon: Truck, roles: ['admin', 'vendedor'] },
    { id: 'reportes', label: 'Reportes', icon: BarChart3, roles: ['admin', 'vendedor'] },
    { id: 'usuarios', label: 'Usuarios', icon: Users, roles: ['admin'] },
    { id: 'logs', label: 'Logs de Acceso', icon: ShieldAlert, roles: ['admin'] },
  ];

  const allowedItems = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {/* Barra móvil */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandGeometricMark />
          <span className="font-extrabold text-base tracking-tight text-[#0F172A]">
            Librería<span className="text-[#2563EB]">Lider</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-slate-100 text-[#0F172A]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Editorial */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } lg:flex flex-col justify-between w-full lg:w-56 bg-white border-r border-slate-200 p-4 shrink-0 select-none`}
      >
        <div>
          <div className="hidden lg:flex items-center gap-2.5 px-2.5 mb-7 mt-1">
            <BrandGeometricMark />
            <span className="font-extrabold text-base tracking-tight text-[#0F172A]">
              Librería<span className="text-[#2563EB]">Lider</span>
            </span>
          </div>

          <nav className="space-y-1">
            {allowedItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bloque Geométrico Decorativo Inferior */}
        <div className="mt-6 rounded-xl bg-[#0F172A] p-3.5 text-white relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-14 h-14 rounded-full bg-[#2563EB]/90 pointer-events-none" />
          <div className="absolute right-4 -bottom-4 w-10 h-10 bg-[#06B6D4]/30 rotate-45 pointer-events-none" />
          <p className="text-[10px] uppercase tracking-widest text-[#93C5FD] font-bold relative z-10">
            Librería Lider
          </p>
          <p className="text-xs font-semibold mt-0.5 relative z-10">
            Gestión Escolar y Oficina
          </p>
        </div>
      </aside>
    </>
  );
}