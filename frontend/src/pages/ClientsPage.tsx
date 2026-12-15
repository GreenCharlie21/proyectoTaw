import { useState, type FormEvent } from 'react';
import {
  UserPlus,
  Edit2,
  Trash2,
  RotateCcw,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import type { Client, User } from '../types';

interface ClientsPageProps {
  user: User;
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

export default function ClientsPage({ user, clients, setClients }: ClientsPageProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [nitCi, setNitCi] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [tipo, setTipo] = useState<Client['tipo']>('Particular');

  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setNombre('');
    setNitCi('');
    setTelefono('');
    setEmail('');
    setTipo('Particular');
  };

  const refreshClients = async () => {
    const updated = await api.getClients(true);
    setClients(updated);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanNombre = nombre.trim();
    const cleanNit = nitCi.trim();
    const cleanTel = telefono.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanNombre || !cleanNit || !cleanTel) {
      setError('Nombre, NIT/CI y teléfono son obligatorios.');
      return;
    }

    if (cleanNombre.length < 3) {
      setError('El nombre del cliente debe tener al menos 3 caracteres.');
      return;
    }

    if (!/^[0-9A-Za-z-]{5,15}$/.test(cleanNit)) {
      setError('Ingresa un NIT o CI válido (entre 5 y 15 caracteres).');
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
        nombre: cleanNombre,
        nitCi: cleanNit,
        telefono: cleanTel,
        email: cleanEmail || undefined,
        tipo,
      };

      if (editingId !== null) {
        await api.updateClient(editingId, payload);
        setSuccess(`Cliente "${cleanNombre}" actualizado en PostgreSQL.`);
      } else {
        await api.createClient(payload);
        setSuccess(`Cliente "${cleanNombre}" registrado en PostgreSQL.`);
      }

      await refreshClients();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el cliente.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (client: Client) => {
    setError('');
    setSuccess('');
    setEditingId(client.id);
    setNombre(client.nombre);
    setNitCi(client.nitCi);
    setTelefono(client.telefono);
    setEmail(client.email && client.email !== 'Sin correo' ? client.email : '');
    setTipo(client.tipo);
  };

  const handleLogicalDelete = async (id: number, clientName: string) => {
    setError('');
    setSuccess('');
    try {
      await api.deleteClient(id);
      await refreshClients();
      setSuccess(`Cliente "${clientName}" enviado a la papelera.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el cliente.');
    }
  };

  const handleRestore = async (id: number, clientName: string) => {
    setError('');
    setSuccess('');
    try {
      await api.restoreClient(id);
      await refreshClients();
      setSuccess(`Cliente "${clientName}" restaurado.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restaurar el cliente.');
    }
  };

  const filteredClients = clients.filter((c) => {
    const matchesDeleted = showDeleted ? c.deletedAt !== null : c.deletedAt === null;
    const q = search.toLowerCase();
    const matchesSearch =
      c.nombre.toLowerCase().includes(q) ||
      c.nitCi.toLowerCase().includes(q) ||
      c.tipo.toLowerCase().includes(q) ||
      c.telefono.toLowerCase().includes(q);
    return matchesDeleted && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-[#0F172A]">Clientes</h2>
        <p className="text-xs text-slate-500">
          Administra el directorio de clientes particulares, colegios y empresas de la librería.
        </p>
      </div>

      {/* Formulario de Registro / Edición */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2 mb-3">
          <UserPlus className="w-4 h-4 text-[#2563EB]" />
          {editingId ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
        </h3>

        {error && (
          <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-3 p-2.5 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Nombre o Razón Social
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Unidad Educativa Bolívar"
              className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              NIT / CI
            </label>
            <input
              type="text"
              value={nitCi}
              onChange={(e) => setNitCi(e.target.value)}
              placeholder="4859201"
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
              placeholder="71234567"
              className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Correo Electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@correo.com"
              className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Tipo
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as Client['tipo'])}
              className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
            >
              <option value="Particular">Particular</option>
              <option value="Colegio">Colegio</option>
              <option value="Empresa">Empresa</option>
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
                : 'Registrar Cliente'}
            </button>
          </div>
        </form>
      </div>

      {/* Tabla de Clientes */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, NIT/CI, teléfono o tipo..."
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
            {showDeleted ? 'Ver Clientes Activos' : 'Ver Papelera'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="p-2.5">NIT / CI</th>
                <th className="p-2.5">Nombre / Razón Social</th>
                <th className="p-2.5">Tipo</th>
                <th className="p-2.5">Teléfono</th>
                <th className="p-2.5">Correo</th>
                <th className="p-2.5">Estado</th>
                <th className="p-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    No se encontraron clientes en esta vista.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
                  <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2.5 font-mono font-bold text-[#2563EB]">{client.nitCi}</td>
                    <td className="p-2.5 font-semibold text-[#0F172A]">{client.nombre}</td>
                    <td className="p-2.5">
                      <span className="px-2.5 py-0.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-[11px] font-semibold">
                        {client.tipo}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-600">{client.telefono}</td>
                    <td className="p-2.5 text-slate-500">{client.email || 'Sin correo'}</td>
                    <td className="p-2.5">
                      {client.deletedAt ? (
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[11px] font-medium">
                          Inactivo: {new Date(client.deletedAt).toLocaleString()}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[11px] font-semibold">
                          Activo
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 text-right space-x-1.5">
                      {!client.deletedAt ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEdit(client)}
                            className="p-1.5 bg-slate-100 text-[#0F172A] rounded-lg hover:bg-slate-200"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {user.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleLogicalDelete(client.id, client.nombre)}
                              className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        user.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleRestore(client.id, client.nombre)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-bold rounded-lg transition"
                          >
                            <RotateCcw className="w-3 h-3" /> Restaurar
                          </button>
                        )
                      )}
                    </td>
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