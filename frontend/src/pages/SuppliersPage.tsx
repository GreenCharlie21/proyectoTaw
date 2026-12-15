import { useState, type FormEvent } from 'react';
import {
  Truck,
  Edit2,
  Trash2,
  RotateCcw,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import type { Supplier, User } from '../types';

interface SuppliersPageProps {
  user: User;
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
}

export default function SuppliersPage({ user, suppliers, setSuppliers }: SuppliersPageProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [empresa, setEmpresa] = useState('');
  const [contacto, setContacto] = useState('');
  const [nit, setNit] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [rubro, setRubro] = useState<Supplier['rubro']>('Escolar');

  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setEmpresa('');
    setContacto('');
    setNit('');
    setTelefono('');
    setEmail('');
    setRubro('Escolar');
  };

  const refreshSuppliers = async () => {
    const updated = await api.getSuppliers(true);
    setSuppliers(updated);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmpresa = empresa.trim();
    const cleanContacto = contacto.trim();
    const cleanNit = nit.trim();
    const cleanTel = telefono.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmpresa || !cleanContacto || !cleanNit || !cleanTel) {
      setError('Empresa, persona de contacto, NIT y teléfono son obligatorios.');
      return;
    }

    if (cleanEmpresa.length < 3) {
      setError('El nombre de la empresa debe tener al menos 3 caracteres.');
      return;
    }

    if (!/^[0-9-]{6,15}$/.test(cleanNit)) {
      setError('Ingresa un NIT válido (entre 6 y 15 dígitos).');
      return;
    }

    if (!/^[0-9+\-\s]{7,15}$/.test(cleanTel)) {
      setError('Ingresa un número de teléfono válido.');
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('El correo electrónico ingresado no es válido.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        empresa: cleanEmpresa,
        contacto: cleanContacto,
        nit: cleanNit,
        telefono: cleanTel,
        email: cleanEmail || undefined,
        rubro,
      };

      if (editingId !== null) {
        await api.updateSupplier(editingId, payload);
        setSuccess(`Proveedor "${cleanEmpresa}" actualizado en PostgreSQL.`);
      } else {
        await api.createSupplier(payload);
        setSuccess(`Proveedor "${cleanEmpresa}" registrado en PostgreSQL.`);
      }

      await refreshSuppliers();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el proveedor.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setError('');
    setSuccess('');
    setEditingId(supplier.id);
    setEmpresa(supplier.empresa);
    setContacto(supplier.contacto);
    setNit(supplier.nit);
    setTelefono(supplier.telefono);
    setEmail(supplier.email && supplier.email !== 'Sin correo' ? supplier.email : '');
    setRubro(supplier.rubro);
  };

  const handleLogicalDelete = async (id: number, companyName: string) => {
    setError('');
    setSuccess('');
    try {
      await api.deleteSupplier(id);
      await refreshSuppliers();
      setSuccess(`Proveedor "${companyName}" enviado a la papelera.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el proveedor.');
    }
  };

  const handleRestore = async (id: number, companyName: string) => {
    setError('');
    setSuccess('');
    try {
      await api.restoreSupplier(id);
      await refreshSuppliers();
      setSuccess(`Proveedor "${companyName}" restaurado.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restaurar el proveedor.');
    }
  };

  const filteredSuppliers = suppliers.filter((s) => {
    const matchesDeleted = showDeleted ? s.deletedAt !== null : s.deletedAt === null;
    const q = search.toLowerCase();
    const matchesSearch =
      s.empresa.toLowerCase().includes(q) ||
      s.contacto.toLowerCase().includes(q) ||
      s.nit.toLowerCase().includes(q) ||
      s.rubro.toLowerCase().includes(q);
    return matchesDeleted && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-[#0F172A]">Proveedores</h2>
        <p className="text-xs text-slate-500">
          Gestiona las distribuidoras y mayoristas que abastecen el inventario de la librería.
        </p>
      </div>

      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
          <span>{success}</span>
        </div>
      )}

      {/* Formulario de Registro / Edición (solo Admin) */}
      {user.role === 'admin' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2 mb-3">
            <Truck className="w-4 h-4 text-[#2563EB]" />
            {editingId ? 'Editar Proveedor' : 'Registrar Nuevo Proveedor'}
          </h3>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Empresa / Distribuidora
              </label>
              <input
                type="text"
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                placeholder="Ej. Distribuidora Papelera Andes"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Contacto
              </label>
              <input
                type="text"
                value={contacto}
                onChange={(e) => setContacto(e.target.value)}
                placeholder="Luis Quispe"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                NIT
              </label>
              <input
                type="text"
                value={nit}
                onChange={(e) => setNit(e.target.value)}
                placeholder="1020304050"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Teléfono
              </label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="2-2418900"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Correo
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ventas@andes.com"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Rubro
              </label>
              <select
                value={rubro}
                onChange={(e) => setRubro(e.target.value as Supplier['rubro'])}
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-2 py-2 text-xs font-medium"
              >
                <option value="Escolar">Escolar</option>
                <option value="Oficina">Oficina</option>
                <option value="Papelería">Papelería</option>
                <option value="Arte">Arte</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="md:col-span-12 flex justify-end gap-2 pt-1">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition disabled:opacity-60"
              >
                {saving
                  ? 'Guardando...'
                  : editingId
                  ? 'Guardar Cambios'
                  : 'Registrar Proveedor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de Proveedores */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por empresa, contacto, NIT o rubro..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-[#0F172A] rounded-full text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDeleted(!showDeleted)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition ${
              showDeleted
                ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#93C5FD]'
                : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
            }`}
          >
            {showDeleted ? 'Ver Proveedores Activos' : 'Ver Papelera'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="p-2.5">NIT</th>
                <th className="p-2.5">Empresa</th>
                <th className="p-2.5">Contacto</th>
                <th className="p-2.5">Rubro</th>
                <th className="p-2.5">Teléfono</th>
                <th className="p-2.5">Estado</th>
                {user.role === 'admin' && <th className="p-2.5 text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={user.role === 'admin' ? 7 : 6} className="p-6 text-center text-slate-400">
                    No se encontraron proveedores en esta vista.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2.5 font-mono font-bold text-[#2563EB]">{supplier.nit}</td>
                    <td className="p-2.5 font-semibold text-[#0F172A]">
                      {supplier.empresa}
                      <span className="block text-[10px] text-slate-400 font-normal">
                        {supplier.email || 'Sin correo'}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-700">{supplier.contacto}</td>
                    <td className="p-2.5">
                      <span className="px-2.5 py-0.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-[11px] font-semibold">
                        {supplier.rubro}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-600">{supplier.telefono}</td>
                    <td className="p-2.5">
                      {supplier.deletedAt ? (
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[11px] font-medium">
                          Inactivo: {new Date(supplier.deletedAt).toLocaleString()}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[11px] font-semibold">
                          Activo
                        </span>
                      )}
                    </td>
                    {user.role === 'admin' && (
                      <td className="p-2.5 text-right space-x-1.5">
                        {!supplier.deletedAt ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEdit(supplier)}
                              className="p-1.5 bg-slate-100 text-[#0F172A] rounded-lg hover:bg-slate-200"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLogicalDelete(supplier.id, supplier.empresa)}
                              className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRestore(supplier.id, supplier.empresa)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-bold rounded-lg transition"
                          >
                            <RotateCcw className="w-3 h-3" /> Restaurar
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}