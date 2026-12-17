import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  Search,
  LogOut,
  User as UserIcon,
  UserPlus,
  Trash2,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Moon,
  Sun,
  Users,
  ShieldCheck,
  Shield,
  UserX,
  Lock,
} from 'lucide-react';
import Navbar from './components/Navbar';
import AiAssistant from './components/AiAssistant';
import { LuxuryBlueBackground } from './components/AbstractArt';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import SalesPage from './pages/SalesPage';
import InventoryPage from './pages/InventoryPage';
import ClientsPage from './pages/ClientsPage';
import SuppliersPage from './pages/SuppliersPage';
import ReportsPage from './pages/ReportsPage';
import { api, clearToken, getToken } from './services/api';
import type { User, Role, AccessLog, Product, Sale, Client, Supplier } from './types';

type ManagedUser = User & { deletedAt?: string | null };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const mainRef = useRef<HTMLElement>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('libreria-theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark-theme');
      localStorage.setItem('libreria-theme', 'dark');
    } else {
      root.classList.remove('dark-theme');
      localStorage.setItem('libreria-theme', 'light');
    }
  }, [darkMode]);

  // Vuelve al inicio del panel cada vez que cambias de sección
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [showDeletedUsers, setShowDeletedUsers] = useState<boolean>(false);
  const [userSearch, setUserSearch] = useState<string>('');
  const [newNombre, setNewNombre] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('vendedor');
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');

  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);

  // Verifica si existe una sesión JWT válida al recargar la página
  useEffect(() => {
    const verifySession = async () => {
      const token = getToken();
      if (!token) {
        setCheckingSession(false);
        return;
      }
      try {
        const profile = await api.getProfile();
        setUser({
          ...profile,
          failedAttempts: 0,
          lockedUntil: null,
        });
      } catch {
        clearToken();
      } finally {
        setCheckingSession(false);
      }
    };
    verifySession();
  }, []);

  // Carga los datos del sistema al iniciar sesión
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        const [prodData, clientData, supplierData, saleData] = await Promise.all([
          api.getProducts(true),
          api.getClients(true),
          api.getSuppliers(true),
          api.getSales(false),
        ]);

        setProducts(prodData);
        setClients(clientData);
        setSuppliers(supplierData);
        setSales(saleData);

        if (user.role === 'admin') {
          const [usersData, logsData] = await Promise.all([
            api.getUsers(true),
            api.getLogs(),
          ]);
          setUsers(usersData);
          setLogs(
            logsData.map((l: any) => ({
              ...l,
              fechaHora: new Date(l.fechaHora).toLocaleString(),
            })),
          );
        }
      } catch (err) {
        console.error('Error cargando datos:', err);
      }
    };

    loadData();
  }, [user]);

  // Actualiza los logs en vivo cada vez que el administrador entra a la pestaña Logs
  useEffect(() => {
    if (user?.role === 'admin' && activeTab === 'logs') {
      api
        .getLogs()
        .then((logsData) => {
          setLogs(
            logsData.map((l: any) => ({
              ...l,
              fechaHora: new Date(l.fechaHora).toLocaleString(),
            })),
          );
        })
        .catch(() => {});
    }
  }, [activeTab, user]);

  const evaluatePasswordStrength = (
    pwd: string,
  ): { label: 'Débil' | 'Intermedio' | 'Fuerte'; color: string; width: string } => {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd))
      score++;

    if (score <= 1) return { label: 'Débil', color: 'bg-red-500', width: 'w-1/3' };
    if (score === 2) return { label: 'Intermedio', color: 'bg-amber-400', width: 'w-2/3' };
    return { label: 'Fuerte', color: 'bg-[#2563EB]', width: 'w-full' };
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');

    if (!newNombre.trim() || !newEmail.trim() || !newPassword.trim()) {
      setUserError('Todos los campos son obligatorios para registrar al usuario.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setUserError('Ingresa un correo electrónico válido.');
      return;
    }

    if (newPassword.length < 6) {
      setUserError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    try {
      const created = await api.createUser({
        nombre: newNombre.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        role: newRole,
      });

      const updatedUsers = await api.getUsers(true);
      setUsers(updatedUsers);
      setUserSuccess(
        `Usuario "${created.nombre}" registrado correctamente (seguridad: ${created.passwordStrength}).`,
      );
      setNewNombre('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('vendedor');
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'Error al crear el usuario.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    setUserError('');
    setUserSuccess('');
    try {
      await api.deleteUser(id);
      const updatedUsers = await api.getUsers(true);
      setUsers(updatedUsers);
      setUserSuccess('Usuario dado de baja.');
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'No se pudo dar de baja al usuario.');
    }
  };

  const handleRestoreUser = async (id: number) => {
    setUserError('');
    setUserSuccess('');
    try {
      await api.restoreUser(id);
      const updatedUsers = await api.getUsers(true);
      setUsers(updatedUsers);
      setUserSuccess('Usuario restaurado correctamente.');
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'No se pudo restaurar al usuario.');
    }
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Si el token expiró igual cerramos la sesión local
    } finally {
      clearToken();
      setUser(null);
      setUsers([]);
      setLogs([]);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <LuxuryBlueBackground />
        <div className="relative z-10 bg-white/95 px-6 py-4 rounded-2xl shadow-xl text-xs font-bold text-[#0F172A]">
          Verificando sesión en Librería Lider...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  const pwdStrength = evaluatePasswordStrength(newPassword);
  const activeUsersList = users.filter((u) => !u.deletedAt);
  const adminCount = activeUsersList.filter((u) => u.role === 'admin').length;
  const vendorCount = activeUsersList.filter((u) => u.role === 'vendedor').length;
  const deletedUsersCount = users.filter((u) => Boolean(u.deletedAt)).length;

  const filteredUsers = users.filter((u) => {
    const matchesStatus = showDeletedUsers ? Boolean(u.deletedAt) : !u.deletedAt;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.nombre.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden relative p-1 sm:p-3 flex items-center justify-center">
      <LuxuryBlueBackground />

      {/* Contenedor principal con altura fija uniforme en escritorio */}
      <div className="relative z-10 bg-white/95 backdrop-blur-md text-[#0F172A] w-full max-w-[1680px] min-h-[calc(100vh-0.5rem)] sm:min-h-[calc(100vh-1.5rem)] lg:h-[calc(100vh-1.5rem)] sm:rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.10)] border border-slate-200/90 flex flex-col lg:flex-row overflow-hidden">
        <Navbar user={user} activeTab={activeTab} setActiveTab={setActiveTab} />

        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {/* Cabecera fija en la parte superior */}
          <header className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 md:px-5 pt-4 md:pt-5 pb-4 border-b border-slate-200/80">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-2.5" />
              <input
                type="text"
                placeholder="Buscar reportes, ventas o materiales..."
                className="w-full bg-white border border-slate-200 rounded-full pl-10 pr-4 py-2 text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            {/* Botón Modo Oscuro + Bloque de Usuario */}
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-[#0F172A] hover:border-[#2563EB] transition shadow-xs"
                title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {darkMode ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span className="hidden md:inline">Modo Claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#2563EB]" />
                    <span className="hidden md:inline">Modo Oscuro</span>
                  </>
                )}
              </button>

              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-2 flex items-center gap-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#0F172A] text-[#93C5FD] flex items-center justify-center font-bold">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0F172A] leading-tight">{user.nombre}</p>
                    <p className="text-[10px] text-[#2563EB] uppercase font-extrabold">
                      {user.role}
                    </p>
                  </div>
                </div>

                <div className="border-l border-slate-200 pl-4">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700 font-bold transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Salir
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Contenido interno con scroll independiente (la altura del marco nunca cambia) */}
          <main ref={mainRef} className="flex-1 min-h-0 overflow-y-auto p-4 md:p-5">
            {activeTab === 'dashboard' && (
              <DashboardPage
                user={user}
                products={products}
                setProducts={setProducts}
                sales={sales}
                setSales={setSales}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'ventas' && (
              <SalesPage
                user={user}
                products={products}
                setProducts={setProducts}
                sales={sales}
                setSales={setSales}
                clients={clients}
              />
            )}

            {activeTab === 'inventario' && (
              <InventoryPage user={user} products={products} setProducts={setProducts} />
            )}

            {activeTab === 'clientes' && (
              <ClientsPage user={user} clients={clients} setClients={setClients} />
            )}

            {activeTab === 'proveedores' && (
              <SuppliersPage user={user} suppliers={suppliers} setSuppliers={setSuppliers} />
            )}

            {activeTab === 'reportes' && (
              <ReportsPage user={user} products={products} sales={sales} />
            )}

            {activeTab === 'usuarios' && user.role === 'admin' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0F172A]">Usuarios</h2>
                  <p className="text-xs text-slate-500">
                    Registra nuevas cuentas para el personal de la librería y administra sus permisos.
                  </p>
                </div>

                {/* Resumen de Personal (4 tarjetas) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Personal Activo</p>
                      <p className="text-2xl font-black text-[#0F172A] mt-0.5">{activeUsersList.length}</p>
                      <p className="text-[11px] text-slate-500">Cuentas habilitadas</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Administradores</p>
                      <p className="text-2xl font-black text-[#2563EB] mt-0.5">{adminCount}</p>
                      <p className="text-[11px] text-slate-500">Control total</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-[#93C5FD] flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Vendedores</p>
                      <p className="text-2xl font-black text-emerald-700 mt-0.5">{vendorCount}</p>
                      <p className="text-[11px] text-slate-500">Caja y atención</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Shield className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">En Papelera</p>
                      <p className="text-2xl font-black text-red-600 mt-0.5">{deletedUsersCount}</p>
                      <p className="text-[11px] text-slate-500">Bajas lógicas</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                      <UserX className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {userError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{userError}</span>
                  </div>
                )}

                {userSuccess && (
                  <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
                    <span>{userSuccess}</span>
                  </div>
                )}

                {/* Fila Principal: Registro + Directorio */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch min-h-[480px]">
                  <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2 mb-4">
                        <UserPlus className="w-4 h-4 text-[#2563EB]" />
                        Registrar Nuevo Usuario
                      </h3>
                      <form onSubmit={handleCreateUser} className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Nombre Completo
                          </label>
                          <input
                            type="text"
                            value={newNombre}
                            onChange={(e) => setNewNombre(e.target.value)}
                            placeholder="Ej. Carlos Mendoza"
                            className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3.5 py-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Correo Electrónico
                          </label>
                          <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            placeholder="carlos@gmail.com"
                            className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3.5 py-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Rol de Acceso
                          </label>
                          <select
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value as Role)}
                            className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3.5 py-2.5 text-xs"
                          >
                            <option value="vendedor">Vendedor (Ventas, Clientes e Inventario)</option>
                            <option value="admin">Administrador (Acceso Total y Auditoría)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Contraseña
                          </label>
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Mín. 8 caracteres, mayúscula, número y símbolo"
                            className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3.5 py-2.5 text-xs"
                          />

                          <div className="mt-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-500 flex items-center gap-1">
                                <Lock className="w-3 h-3 text-[#2563EB]" /> Seguridad de contraseña:
                              </span>
                              <span className="font-bold text-[#0F172A]">
                                {newPassword.length > 0 ? pwdStrength.label : 'Sin ingresar'}
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  newPassword.length > 0
                                    ? `${pwdStrength.color} ${pwdStrength.width}`
                                    : 'w-0'
                                }`}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] text-slate-500">
                              <span
                                className={
                                  newPassword.length >= 8 ? 'text-emerald-700 font-bold' : ''
                                }
                              >
                                • 8+ caracteres
                              </span>
                              <span
                                className={
                                  /[A-Z]/.test(newPassword) ? 'text-emerald-700 font-bold' : ''
                                }
                              >
                                • Una mayúscula
                              </span>
                              <span
                                className={
                                  /[0-9]/.test(newPassword) ? 'text-emerald-700 font-bold' : ''
                                }
                              >
                                • Al menos un número
                              </span>
                              <span
                                className={
                                  /[^A-Za-z0-9]/.test(newPassword)
                                    ? 'text-emerald-700 font-bold'
                                    : ''
                                }
                              >
                                • Símbolo (!@#$)
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-xs uppercase tracking-wider transition shadow-sm"
                        >
                          Crear Cuenta
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Tabla de Personal Registrado */}
                  <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                        {showDeletedUsers ? 'Usuarios Dados de Baja' : 'Personal Registrado'}
                      </h3>

                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
                          <input
                            type="text"
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            placeholder="Buscar usuario..."
                            className="bg-slate-50 border border-slate-200 text-[#0F172A] rounded-full pl-8 pr-3 py-1.5 text-[11px] focus:outline-none focus:border-[#2563EB]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowDeletedUsers((prev) => !prev)}
                          className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition shrink-0 ${
                            showDeletedUsers
                              ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#93C5FD]'
                              : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
                          }`}
                        >
                          {showDeletedUsers
                            ? 'Ver Activos'
                            : `Ver Papelera${deletedUsersCount > 0 ? ` (${deletedUsersCount})` : ''}`}
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto flex-1">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400">
                            <th className="p-2.5">Usuario</th>
                            <th className="p-2.5">Rol</th>
                            <th className="p-2.5">Ventas</th>
                            <th className="p-2.5">Estado</th>
                            <th className="p-2.5 text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="p-10 text-center text-slate-400">
                                {showDeletedUsers
                                  ? 'No hay usuarios dados de baja.'
                                  : 'No se encontraron usuarios con ese criterio.'}
                              </td>
                            </tr>
                          ) : (
                            filteredUsers.map((u) => {
                              const userSales = sales.filter(
                                (s) =>
                                  s.vendedor.toLowerCase() === u.email.toLowerCase() ||
                                  s.vendedor.toLowerCase() === u.nombre.toLowerCase(),
                              );
                              const userRevenue = userSales.reduce(
                                (sum, s) => sum + Number(s.total),
                                0,
                              );
                              const initials = u.nombre
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')
                                .toUpperCase();

                              return (
                                <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                                  <td className="p-3">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-full bg-[#0F172A] text-[#93C5FD] flex items-center justify-center text-[11px] font-black shrink-0">
                                        {initials || 'US'}
                                      </div>
                                      <div>
                                        <p className="font-bold text-[#0F172A] leading-tight">
                                          {u.nombre}
                                          {u.email.toLowerCase() === user.email.toLowerCase() && (
                                            <span className="ml-1.5 text-[10px] font-bold text-[#2563EB]">
                                              (Tú)
                                            </span>
                                          )}
                                        </p>
                                        <p className="text-[11px] text-slate-500">{u.email}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-3">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        u.role === 'admin'
                                          ? 'bg-[#EFF6FF] text-[#2563EB]'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {u.role}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <p className="font-bold text-[#0F172A]">{userRevenue.toFixed(2)} Bs</p>
                                    <p className="text-[10px] text-slate-400">
                                      {userSales.length} mov.
                                    </p>
                                  </td>
                                  <td className="p-3">
                                    {u.deletedAt ? (
                                      <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[10px] font-bold">
                                        Inactivo
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-bold">
                                        Activo
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 text-right">
                                    {!u.deletedAt ? (
                                      u.email.toLowerCase() !== user.email.toLowerCase() ? (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteUser(u.id)}
                                          className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                                          title="Dar de baja"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      ) : (
                                        <span className="text-[10px] text-slate-400 font-semibold">
                                          Sesión actual
                                        </span>
                                      )
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleRestoreUser(u.id)}
                                        className="inline-flex items-center gap-1 px-3 py-1 bg-[#0F172A] hover:bg-[#2563EB] text-white text-[11px] font-bold rounded-lg transition"
                                      >
                                        <RotateCcw className="w-3 h-3" /> Restaurar
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'logs' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                <h2 className="text-lg font-extrabold text-[#0F172A] mb-4">
                  Historial de Logs de Acceso
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400">
                        <th className="p-3">Usuario</th>
                        <th className="p-3">IP</th>
                        <th className="p-3">Evento</th>
                        <th className="p-3">Navegador</th>
                        <th className="p-3">Fecha y Hora</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#0F172A]">{log.usuario}</td>
                          <td className="p-3 text-slate-500">{log.ip}</td>
                          <td className="p-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                log.evento === 'ingreso'
                                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                                  : 'bg-red-50 text-red-600'
                              }`}
                            >
                              {log.evento}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{log.browser}</td>
                          <td className="p-3 text-slate-400">{log.fechaHora}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <AiAssistant user={user} products={products} sales={sales} />
    </div>
  );
}