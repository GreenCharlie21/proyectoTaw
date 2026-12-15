import { useState, type FormEvent } from 'react';
import {
  UserPlus,
  Users,
  Trash2,
  Shield,
  Mail,
  KeyRound,
  User as UserIcon,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type { StoredUser, Role, User } from '../types';

interface UsersPageProps {
  currentUser: User;
  users: StoredUser[];
  setUsers: React.Dispatch<React.SetStateAction<StoredUser[]>>;
}

export default function UsersPage({ currentUser, users, setUsers }: UsersPageProps) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('vendedor');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Evaluador de contraseña: Débil, Intermedio o Fuerte
  const evaluatePasswordStrength = (
    pwd: string
  ): { label: 'Débil' | 'Intermedio' | 'Fuerte'; color: string; width: string } => {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd))
      score++;

    if (score <= 1) return { label: 'Débil', color: 'bg-red-500', width: 'w-1/3' };
    if (score === 2) return { label: 'Intermedio', color: 'bg-amber-400', width: 'w-2/3' };
    return { label: 'Fuerte', color: 'bg-[#4ADE80]', width: 'w-full' };
  };

  const currentStrength = evaluatePasswordStrength(password);

  const handleCreateUser = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!nombre.trim() || !email.trim() || !password.trim()) {
      setError('Todos los campos son obligatorios para registrar al usuario.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      setError('Ya existe un usuario registrado con ese correo electrónico.');
      return;
    }

    const newUser: StoredUser = {
      id: Date.now(),
      nombre: nombre.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      failedAttempts: 0,
      lockedUntil: null,
    };

    setUsers((prev) => [...prev, newUser]);
    setSuccess(
      `Usuario "${newUser.nombre}" creado con éxito (Contraseña nivel ${currentStrength.label}).`
    );
    setNombre('');
    setEmail('');
    setPassword('');
    setRole('vendedor');
  };

  const handleDeleteUser = (id: number, targetEmail: string) => {
    setError('');
    setSuccess('');
    if (targetEmail.toLowerCase() === currentUser.email.toLowerCase()) {
      setError('No puedes eliminar tu propia cuenta de administrador en sesión.');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== id));
    setSuccess(`Cuenta ${targetEmail} eliminada del sistema.`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#4ADE80]">Usuarios</h2>
        <p className="text-xs text-slate-400">
          Registra nuevas cuentas para el personal de la librería y administra sus permisos de acceso.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-[#4ADE80]/15 border border-[#4ADE80]/40 text-[#4ADE80] text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Columna Izquierda: Formulario de Creación de Usuarios */}
        <div className="xl:col-span-5 bg-[#1A231B] border border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
            <UserPlus className="w-4 h-4 text-[#4ADE80]" />
            Registrar Nuevo Usuario
          </h3>

          <form onSubmit={handleCreateUser} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Nombre Completo
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full bg-[#111712] border border-slate-700 text-slate-100 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="carlos@libreria.com"
                  className="w-full bg-[#111712] border border-slate-700 text-slate-100 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Rol y Permisos
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full bg-[#111712] border border-slate-700 text-slate-100 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#4ADE80]"
                >
                  <option value="vendedor">Vendedor</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Contraseña Inicial
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mín. 8 caracteres, mayúscula, número y símbolo"
                  className="w-full bg-[#111712] border border-slate-700 text-slate-100 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#4ADE80]"
                />
              </div>

              {password.length > 0 && (
                <div className="mt-2 bg-[#111712] p-2.5 rounded-xl border border-slate-800">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Nivel de seguridad:</span>
                    <span className="font-bold text-[#4ADE80]">{currentStrength.label}</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${currentStrength.color} ${currentStrength.width}`}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#4ADE80] hover:bg-[#22C55E] text-slate-950 font-extrabold text-xs uppercase tracking-wider transition shadow-lg"
            >
              Crear Cuenta de Usuario
            </button>
          </form>
        </div>

        {/* Columna Derecha: Lista de Usuarios Registrados */}
        <div className="xl:col-span-7 bg-[#1A231B] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#4ADE80]" />
              Personal Registrado
            </h3>
            <span className="text-xs bg-[#111712] text-[#4ADE80] px-2.5 py-1 rounded-full font-bold">
              {users.length} cuentas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="p-2.5">Nombre</th>
                  <th className="p-2.5">Correo</th>
                  <th className="p-2.5">Rol</th>
                  <th className="p-2.5">Estado</th>
                  <th className="p-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-800/60 hover:bg-[#111712]/50">
                    <td className="p-2.5 font-semibold text-slate-100">{u.nombre}</td>
                    <td className="p-2.5 text-slate-300">{u.email}</td>
                    <td className="p-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.role === 'admin'
                            ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <span className="text-emerald-400 font-semibold text-[11px]">Activo</span>
                    </td>
                    <td className="p-2.5 text-right">
                      {u.email.toLowerCase() !== currentUser.email.toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          className="p-1.5 bg-[#111712] text-red-400 rounded-lg hover:bg-slate-800"
                          title="Eliminar cuenta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}