import { useState, useEffect, type FormEvent } from 'react';
import {
  Calendar,
  Zap,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  TrendingUp,
  Search,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Award,
  Wallet,
  Banknote,
  QrCode,
} from 'lucide-react';
import { api } from '../services/api';
import type { Product, Sale, User, CartItem, PaymentMethod } from '../types';

interface DashboardPageProps {
  user: User;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  onNavigate: (tab: string) => void;
}

interface CalendarReminder {
  id: number;
  day: number;
  text: string;
}

interface DailyExpense {
  id: number;
  concepto: string;
  monto: number;
}

const REMINDERS_KEY = 'libreria_lider_reminders';

function getLocalTodayPrefix(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function DashboardPage({
  user,
  products,
  setProducts,
  sales,
  setSales,
  onNavigate,
}: DashboardPageProps) {
  const activeProducts = products.filter((p) => p.deletedAt === null);

  // Filtrar ventas del día usando fecha local
  const todayPrefix = getLocalTodayPrefix();
  const todayLocal = new Date().toLocaleDateString();
  const todaySales = sales.filter(
    (s) =>
      s.fecha.startsWith('Hoy') ||
      s.fecha.startsWith(todayPrefix) ||
      s.fecha.includes(todayLocal),
  );

  const totalSoldToday = todaySales.reduce((acc, s) => acc + Number(s.total), 0);
  const registeredSalesToday = new Set(todaySales.map((s) => s.ticketId)).size;

  // Materiales bajos en stock (<= 15 unidades)
  const lowStockProducts = activeProducts
    .filter((p) => p.stock <= 15)
    .sort((a, b) => a.stock - b.stock);

  // Cálculo dinámico de Productos Más Vendidos
  const topSellingProducts = Object.values(
    sales.reduce<Record<string, { nombre: string; cantidad: number; ingresos: number }>>(
      (acc, sale) => {
        const key = sale.productoNombre;
        if (!acc[key]) {
          acc[key] = { nombre: sale.productoNombre, cantidad: 0, ingresos: 0 };
        }
        acc[key].cantidad += Number(sale.cantidad);
        acc[key].ingresos += Number(sale.total);
        return acc;
      },
      {},
    ),
  )
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 4);

  // Estados de Gastos del Día (conectados a PostgreSQL)
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [expenseConcept, setExpenseConcept] = useState<string>('');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseError, setExpenseError] = useState<string>('');
  const [savingExpense, setSavingExpense] = useState<boolean>(false);

  useEffect(() => {
    api
      .getExpenses(false)
      .then((data) => setExpenses(data))
      .catch(() => setExpenseError('No se pudieron cargar los gastos del servidor.'));
  }, []);

  const totalExpensesToday = expenses.reduce((acc, exp) => acc + Number(exp.monto), 0);

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    setExpenseError('');

    const cleanConcept = expenseConcept.trim();
    const numAmount = parseFloat(expenseAmount);

    if (!cleanConcept || isNaN(numAmount) || numAmount <= 0) {
      setExpenseError('Ingresa un concepto y un monto válido mayor a 0.');
      return;
    }

    try {
      setSavingExpense(true);
      const created = await api.createExpense({
        concepto: cleanConcept,
        monto: Number(numAmount.toFixed(2)),
      });
      setExpenses((prev) => [created, ...prev]);
      setExpenseConcept('');
      setExpenseAmount('');
    } catch (err) {
      setExpenseError(err instanceof Error ? err.message : 'Error al guardar el gasto.');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleRemoveExpense = async (id: number) => {
    setExpenseError('');
    try {
      await api.deleteExpense(id);
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
    } catch (err) {
      setExpenseError(err instanceof Error ? err.message : 'Error al eliminar el gasto.');
    }
  };

  // Estados del Calendario con anuncios diarios (persistidos en localStorage)
  const [selectedDay, setSelectedDay] = useState<number>(14);
  const [newReminderText, setNewReminderText] = useState<string>('');
  const [reminders, setReminders] = useState<CalendarReminder[]>(() => {
    const saved = localStorage.getItem(REMINDERS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // continúa con los valores iniciales
      }
    }
    return [
      { id: 1, day: 14, text: 'Pagar a Papelera Nacional S.A.' },
      { id: 2, day: 16, text: 'Ir al banco' },
      { id: 3, day: 18, text: 'Confirmar pedido con OfiMarket' },
    ];
  });

  useEffect(() => {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
  }, [reminders]);

  const handleAddReminder = (e: FormEvent) => {
    e.preventDefault();
    const clean = newReminderText.trim();
    if (!clean) return;
    setReminders((prev) => [...prev, { id: Date.now(), day: selectedDay, text: clean }]);
    setNewReminderText('');
  };

  const handleRemoveReminder = (id: number) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  // Estados de la sección Ventas Rápidas (columna derecha)
  const [quickSearch, setQuickSearch] = useState<string>('');
  const [quickCart, setQuickCart] = useState<CartItem[]>([]);
  const [quickPaymentMethod, setQuickPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [quickProcessing, setQuickProcessing] = useState<boolean>(false);
  const [quickError, setQuickError] = useState<string>('');
  const [quickSuccess, setQuickSuccess] = useState<string>('');

  const filteredQuickProducts = activeProducts.filter(
    (p) =>
      p.nombre.toLowerCase().includes(quickSearch.toLowerCase()) ||
      p.codigo.toLowerCase().includes(quickSearch.toLowerCase()),
  );

  const addToQuickCart = (product: Product) => {
    setQuickError('');
    setQuickSuccess('');

    const existing = quickCart.find((item) => item.producto.id === product.id);
    const currentQty = existing ? existing.cantidad : 0;

    if (currentQty + 1 > product.stock) {
      setQuickError(`Stock máximo alcanzado para "${product.nombre}" (${product.stock} uds.).`);
      return;
    }

    if (existing) {
      setQuickCart((prev) =>
        prev.map((item) =>
          item.producto.id === product.id
            ? {
                ...item,
                cantidad: item.cantidad + 1,
                subtotal: Number(((item.cantidad + 1) * item.precioUnitario).toFixed(2)),
              }
            : item,
        ),
      );
    } else {
      setQuickCart((prev) => [
        ...prev,
        {
          producto: product,
          cantidad: 1,
          precioUnitario: Number(product.precio),
          subtotal: Number(Number(product.precio).toFixed(2)),
        },
      ]);
    }
  };

  const updateQuickQty = (productId: number, newQty: number) => {
    setQuickError('');
    const prod = activeProducts.find((p) => p.id === productId);
    if (!prod) return;

    if (newQty <= 0) {
      setQuickCart((prev) => prev.filter((item) => item.producto.id !== productId));
      return;
    }

    if (newQty > prod.stock) {
      setQuickError(`Solo quedan ${prod.stock} unidades de "${prod.nombre}".`);
      return;
    }

    setQuickCart((prev) =>
      prev.map((item) =>
        item.producto.id === productId
          ? {
              ...item,
              cantidad: newQty,
              subtotal: Number((newQty * item.precioUnitario).toFixed(2)),
            }
          : item,
      ),
    );
  };

  const quickTotal = quickCart.reduce((acc, item) => acc + item.subtotal, 0);

  const handleQuickCheckout = async () => {
    setQuickError('');
    setQuickSuccess('');

    if (quickCart.length === 0) {
      setQuickError('Agrega al menos un material para cobrar.');
      return;
    }

    try {
      setQuickProcessing(true);
      const res = await api.createSale({
        metodoPago: quickPaymentMethod,
        tipoTicket: 'VR',
        items: quickCart.map((item) => ({
          productoId: item.producto.id,
          cantidad: item.cantidad,
        })),
      });

      const [updatedProducts, updatedSales] = await Promise.all([
        api.getProducts(true),
        api.getSales(false),
      ]);

      setProducts(updatedProducts);
      setSales(updatedSales);
      setQuickCart([]);
      setQuickSuccess(
        `Venta rápida ${res.ticketId} (${res.metodoPago}): ${Number(res.totalTicket).toFixed(2)} Bs.`,
      );
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Error al cobrar la venta rápida.');
    } finally {
      setQuickProcessing(false);
    }
  };

  const calendarDays = [14, 15, 16, 17, 18, 19, 20];
  const reminderDays = new Set(reminders.map((r) => r.day));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
      {/* COLUMNA PRINCIPAL IZQUIERDA (8 columnas) */}
      <div className="xl:col-span-8 flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0F172A] tracking-tight">
            Bienvenido, <span className="text-[#2563EB]">{user.nombre}</span>
          </h1>
          <p className="text-xs text-slate-500">
            Resumen diario de ventas, recordatorios, gastos y control de stock de Librería Lider.
          </p>
        </div>

        {/* Fila 1: Venta del Día (Blanca) + Calendario (Azul Marino) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Tarjeta Venta del Día */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden shadow-xs">
            <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#EFF6FF] pointer-events-none" />
            <div className="absolute right-6 -bottom-10 w-20 h-20 rounded-full bg-[#DBEAFE]/60 pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#06B6D4]" />
                  Venta del Día
                </span>
                <span className="text-[10px] font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full">
                  En Vivo
                </span>
              </div>

              <p className="text-4xl font-black text-[#0F172A] mt-3 tracking-tight">
                {totalSoldToday.toFixed(2)}{' '}
                <span className="text-lg font-bold text-[#2563EB]">Bs</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Total vendido hoy entre Ventas y Ventas Rápidas
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-slate-100 relative z-10">
              <div className="bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <p className="text-[11px] text-slate-500 uppercase font-bold">
                  Ventas Registradas
                </p>
                <p className="text-xl font-black text-[#2563EB]">{registeredSalesToday}</p>
              </div>
            </div>
          </div>

          {/* Tarjeta Calendario */}
          <div className="lg:col-span-6 bg-[#0F172A] text-white rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden shadow-sm">
            <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#2563EB]/25 pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#93C5FD] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#06B6D4]" />
                  Diciembre 2026
                </span>
                <span className="text-[10px] font-bold text-white bg-[#2563EB] px-2.5 py-0.5 rounded-full">
                  Agenda
                </span>
              </div>

              {/* Días de la semana seleccionables */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold mb-2.5">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, idx) => (
                  <span key={idx} className="text-slate-400">
                    {d}
                  </span>
                ))}
                {calendarDays.map((day) => {
                  const isSelected = selectedDay === day;
                  const hasNote = reminderDays.has(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`py-1 rounded-lg transition relative ${
                        isSelected
                          ? 'bg-[#2563EB] text-white font-extrabold'
                          : 'bg-white/5 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {day}
                      {hasNote && !isSelected && (
                        <span className="w-1 h-1 rounded-full bg-[#06B6D4] absolute bottom-0.5 left-1/2 -translate-x-1/2" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Lista de anuncios por día (sin horas) */}
              <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1 border-t border-slate-800 pt-2">
                {reminders.length === 0 ? (
                  <p className="text-[11px] text-slate-400">Sin pendientes anotados.</p>
                ) : (
                  [...reminders]
                    .sort((a, b) => a.day - b.day)
                    .map((rem) => (
                      <div
                        key={rem.id}
                        className="flex items-center justify-between gap-2 bg-white/5 px-2.5 py-1.5 rounded-lg text-[11px]"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-extrabold text-[#93C5FD] shrink-0">
                            {rem.day} Dic
                          </span>
                          <span className="text-slate-200 truncate">{rem.text}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveReminder(rem.id)}
                          className="text-slate-400 hover:text-red-400 shrink-0"
                          title="Quitar anuncio"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Agregar anuncio rápido al día seleccionado */}
            <form
              onSubmit={handleAddReminder}
              className="flex gap-1.5 mt-2.5 pt-2 border-t border-slate-800 relative z-10"
            >
              <input
                type="text"
                value={newReminderText}
                onChange={(e) => setNewReminderText(e.target.value)}
                placeholder={`Anotar pendiente para el ${selectedDay} Dic...`}
                className="flex-1 bg-white/10 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder:text-slate-400 focus:outline-none focus:border-[#93C5FD]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-[11px] font-bold transition"
                title="Agregar pendiente"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Fila 2: Últimas Ventas + Material Bajo en Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Últimas Ventas */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                  Últimas Ventas
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('reportes')}
                  className="text-[11px] text-[#2563EB] hover:underline font-bold"
                >
                  Ver Historial
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100 text-[11px]">
                      <th className="py-1.5 px-2">Ticket</th>
                      <th className="py-1.5 px-2">Material</th>
                      <th className="py-1.5 px-2">Cant.</th>
                      <th className="py-1.5 px-2">Pago</th>
                      <th className="py-1.5 px-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.slice(0, 4).map((s) => (
                      <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-1.5 px-2 font-mono font-bold text-[#2563EB]">
                          {s.ticketId}
                        </td>
                        <td className="py-1.5 px-2 font-semibold text-[#0F172A] truncate max-w-[150px]">
                          {s.productoNombre}
                        </td>
                        <td className="py-1.5 px-2 text-slate-600">{s.cantidad} uds.</td>
                        <td className="py-1.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.metodoPago === 'QR'
                                ? 'bg-[#EFF6FF] text-[#2563EB]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {s.metodoPago}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold text-[#0F172A]">
                          {Number(s.total).toFixed(2)} Bs
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Material Bajo en Stock */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Material Bajo en Stock
                </h3>
                <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                  {lowStockProducts.length} alerta(s)
                </span>
              </div>

              {lowStockProducts.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  Todo el inventario activo supera las 15 unidades.
                </div>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {lowStockProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between bg-slate-50 border border-slate-100 px-3 py-2 rounded-xl text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="text-[10px] font-mono font-bold text-[#2563EB] block">
                          {item.codigo}
                        </span>
                        <span className="font-semibold text-[#0F172A] truncate block">
                          {item.nombre}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                          item.stock <= 5
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.stock} uds.
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('inventario')}
              className="mt-3 w-full py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#2563EB] text-[#2563EB] hover:text-white text-xs font-bold transition"
            >
              Reponer en Inventario
            </button>
          </div>
        </div>

        {/* Fila 3 (Final): Productos Más Vendidos + Gastos del Día */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Tarjeta Productos Más Vendidos */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#2563EB]" />
                  Productos Más Vendidos
                </h3>
                <span className="text-[10px] font-bold text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded-full">
                  Top
                </span>
              </div>

              {topSellingProducts.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Aún no hay productos vendidos registrados.
                </p>
              ) : (
                <div className="space-y-2">
                  {topSellingProducts.map((prod, idx) => (
                    <div
                      key={prod.nombre}
                      className="flex items-center justify-between bg-slate-50 border border-slate-100 px-3 py-2 rounded-xl text-xs"
                    >
                      <div className="flex items-center gap-2.5 truncate pr-2">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                            idx === 0
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#DBEAFE] text-[#1D4ED8]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-[#0F172A] truncate">
                          {prod.nombre}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-[#2563EB] block">
                          {prod.cantidad} uds.
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {prod.ingresos.toFixed(2)} Bs
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Tarjeta Gastos del Día (PostgreSQL) */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-red-500" />
                  Gastos del Día
                </h3>
                <span className="text-xs font-black text-red-600 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                  -{totalExpensesToday.toFixed(2)} Bs
                </span>
              </div>

              {expenseError && (
                <p className="text-[11px] text-red-600 mb-2">{expenseError}</p>
              )}

              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {expenses.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No se registraron gastos hoy.
                  </p>
                ) : (
                  expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl text-xs"
                    >
                      <span className="text-[#0F172A] font-medium truncate">{exp.concepto}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-red-600">
                          {Number(exp.monto).toFixed(2)} Bs
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExpense(exp.id)}
                          className="text-slate-400 hover:text-red-500"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Formulario rápido para anotar un gasto del día */}
            <form
              onSubmit={handleAddExpense}
              className="flex gap-1.5 mt-3 pt-2.5 border-t border-slate-100"
            >
              <input
                type="text"
                value={expenseConcept}
                onChange={(e) => setExpenseConcept(e.target.value)}
                placeholder="Ej. Almuerzo, compra material..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
              <input
                type="number"
                step="0.5"
                min="0"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="Bs"
                className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
              <button
                type="submit"
                disabled={savingExpense}
                className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-[11px] font-bold transition disabled:opacity-50"
                title="Registrar gasto"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* COLUMNA DERECHA EXCLUSIVA: VENTAS RÁPIDAS (4 columnas) */}
      <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
        <div>
          {/* Encabezado Ventas Rápidas */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A] leading-tight">
                  Ventas Rápidas
                </h2>
                <p className="text-[10px] text-slate-400">
                  Cobro inmediato para compras pequeñas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ventas')}
              className="text-[11px] font-bold text-[#2563EB] hover:underline"
            >
              Caja Completa
            </button>
          </div>

          {quickError && (
            <div className="mb-2.5 p-2 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded-xl flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600" />
              <span>{quickError}</span>
            </div>
          )}

          {quickSuccess && (
            <div className="mb-2.5 p-2 bg-blue-50 border border-blue-200 text-blue-800 text-[11px] rounded-xl flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" />
              <span>{quickSuccess}</span>
            </div>
          )}

          {/* Buscador rápido de materiales */}
          <div className="relative mb-2.5">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Buscar material o código..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Lista rápida de materiales */}
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 mb-3">
            {filteredQuickProducts.map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between bg-slate-50 hover:bg-[#EFF6FF]/60 border border-slate-100 rounded-xl px-2.5 py-2 transition"
              >
                <div className="truncate pr-2">
                  <p className="text-xs font-bold text-[#0F172A] truncate">{prod.nombre}</p>
                  <p className="text-[10px] text-slate-500">
                    <span className="font-mono text-[#2563EB] font-semibold">{prod.codigo}</span> •{' '}
                    <strong className="text-[#0F172A]">{Number(prod.precio).toFixed(2)} Bs</strong> • Stock:{' '}
                    {prod.stock}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={prod.stock <= 0}
                  onClick={() => addToQuickCart(prod)}
                  className={`p-1.5 rounded-lg transition shrink-0 ${
                    prod.stock <= 0
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-[#2563EB] hover:bg-[#0F172A] text-white'
                  }`}
                  title="Añadir 1 unidad"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Detalle del carrito rápido */}
          <div className="border-t border-slate-100 pt-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Selección Actual
              </span>
              <span className="text-[11px] font-bold text-[#2563EB]">
                {quickCart.reduce((acc, i) => acc + i.cantidad, 0)} ítem(s)
              </span>
            </div>

            {quickCart.length === 0 ? (
              <div className="py-5 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <ShoppingBag className="w-5 h-5 mx-auto mb-1 opacity-40" />
                Toca el botón + en un material para agregarlo.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {quickCart.map((item) => (
                  <div
                    key={item.producto.id}
                    className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl text-xs"
                  >
                    <div className="truncate flex-1">
                      <p className="font-semibold text-[#0F172A] truncate">
                        {item.producto.nombre}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.precioUnitario.toFixed(2)} Bs c/u
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQuickQty(item.producto.id, item.cantidad - 1)}
                        className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-bold text-[#0F172A]">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuickQty(item.producto.id, item.cantidad + 1)}
                        className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-bold text-[#2563EB] w-14 text-right shrink-0">
                      {item.subtotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Método de Pago, Total y Botón de Cobro Rápido */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <button
              type="button"
              onClick={() => setQuickPaymentMethod('Efectivo')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border transition ${
                quickPaymentMethod === 'Efectivo'
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
              }`}
            >
              <Banknote
                className={`w-3.5 h-3.5 ${
                  quickPaymentMethod === 'Efectivo' ? 'text-[#93C5FD]' : 'text-slate-400'
                }`}
              />
              Efectivo
            </button>
            <button
              type="button"
              onClick={() => setQuickPaymentMethod('QR')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border transition ${
                quickPaymentMethod === 'QR'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
              }`}
            >
              <QrCode
                className={`w-3.5 h-3.5 ${
                  quickPaymentMethod === 'QR' ? 'text-white' : 'text-slate-400'
                }`}
              />
              Pago con QR
            </button>
          </div>

          <div className="bg-[#0F172A] text-white px-3.5 py-2.5 rounded-xl mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-300">
              Total ({quickPaymentMethod})
            </span>
            <span className="text-lg font-black text-[#93C5FD]">
              {quickTotal.toFixed(2)} Bs
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setQuickCart([])}
              disabled={quickCart.length === 0 || quickProcessing}
              className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold disabled:opacity-40"
            >
              Limpiar
            </button>
            <button
              type="button"
              onClick={handleQuickCheckout}
              disabled={quickProcessing}
              className="flex-1 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-xs uppercase tracking-wider transition shadow-md shadow-blue-600/20 disabled:opacity-60"
            >
              {quickProcessing ? 'Cobrando...' : 'Cobrar Ahora'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}