import { useState, useEffect, type FormEvent } from 'react';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Receipt,
  Clock,
  Banknote,
  QrCode,
} from 'lucide-react';
import { api } from '../services/api';
import type { Product, Sale, User, CartItem, PaymentMethod } from '../types';

interface SalesPageProps {
  user: User;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
}

function getLocalTodayPrefix(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function SalesPage({
  products,
  setProducts,
  sales,
  setSales,
}: SalesPageProps) {
  const activeProducts = products.filter((p) => p.deletedAt === null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [cantidadInput, setCantidadInput] = useState<string>('1');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [clienteNombre, setClienteNombre] = useState<string>('Cliente Mostrador');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [todaySaleIds, setTodaySaleIds] = useState<number[]>([]);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Selecciona automáticamente el primer material cuando cargan los productos desde PostgreSQL
  useEffect(() => {
    if (!selectedProductId && activeProducts.length > 0) {
      setSelectedProductId(activeProducts[0].id.toString());
    }
  }, [activeProducts, selectedProductId]);

  const addProductToCart = (product: Product, qtyToAdd: number) => {
    setError('');
    setSuccess('');

    if (qtyToAdd <= 0 || isNaN(qtyToAdd)) {
      setError('La cantidad debe ser al menos 1 unidad.');
      return;
    }

    const existingItem = cart.find((item) => item.producto.id === product.id);
    const currentQtyInCart = existingItem ? existingItem.cantidad : 0;

    if (currentQtyInCart + qtyToAdd > product.stock) {
      setError(
        `Stock insuficiente para "${product.nombre}". Disponible: ${product.stock} uds.`,
      );
      return;
    }

    if (existingItem) {
      setCart((prev) =>
        prev.map((item) =>
          item.producto.id === product.id
            ? {
                ...item,
                cantidad: item.cantidad + qtyToAdd,
                subtotal: Number(((item.cantidad + qtyToAdd) * item.precioUnitario).toFixed(2)),
              }
            : item,
        ),
      );
    } else {
      const newItem: CartItem = {
        producto: product,
        cantidad: qtyToAdd,
        precioUnitario: Number(product.precio),
        subtotal: Number((qtyToAdd * Number(product.precio)).toFixed(2)),
      };
      setCart((prev) => [...prev, newItem]);
    }
  };

  const handleFormAdd = (e: FormEvent) => {
    e.preventDefault();
    const prod = activeProducts.find((p) => p.id === parseInt(selectedProductId, 10));
    const qty = parseInt(cantidadInput, 10);
    if (!prod) {
      setError('Selecciona un material válido.');
      return;
    }
    addProductToCart(prod, qty);
    setCantidadInput('1');
  };

  const updateCartQuantity = (productId: number, newQty: number) => {
    setError('');
    const targetProduct = activeProducts.find((p) => p.id === productId);
    if (!targetProduct) return;

    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQty > targetProduct.stock) {
      setError(`Solo existen ${targetProduct.stock} unidades disponibles de "${targetProduct.nombre}".`);
      return;
    }

    setCart((prev) =>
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

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.producto.id !== productId));
  };

  const totalGeneral = cart.reduce((acc, item) => acc + item.subtotal, 0);

  const handleCheckout = async () => {
    setError('');
    setSuccess('');

    if (cart.length === 0) {
      setError('La lista de venta está vacía. Agrega al menos un material.');
      return;
    }

    if (!clienteNombre.trim()) {
      setError('Ingresa el nombre del cliente para registrar la venta.');
      return;
    }

    try {
      setProcessing(true);
      const res = await api.createSale({
        metodoPago: paymentMethod,
        tipoTicket: 'TK',
        items: cart.map((item) => ({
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
      setTodaySaleIds((prev) => [...res.sales.map((v: Sale) => v.id), ...prev]);
      setCart([]);
      setSuccess(
        `Venta ${res.ticketId} guardada en PostgreSQL para "${clienteNombre}" (${res.metodoPago}). Total cobrado: ${Number(res.totalTicket).toFixed(2)} Bs.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar la venta.');
    } finally {
      setProcessing(false);
    }
  };

  const filteredCatalog = activeProducts.filter(
    (p) =>
      p.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.categoria.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const todayPrefix = getLocalTodayPrefix();
  const salesOfToday = sales.filter(
    (s) => todaySaleIds.includes(s.id) || s.fecha.startsWith('Hoy') || s.fecha.startsWith(todayPrefix),
  );
  const totalToday = salesOfToday.reduce((acc, s) => acc + Number(s.total), 0);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F172A]">Ventas</h2>
          <p className="text-xs text-slate-500">
            Selecciona los materiales que lleva el cliente, elige el método de pago y confirma el total.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 flex items-center gap-4 text-xs shrink-0 shadow-xs">
          <span className="text-slate-500">
            Ventas del Día: <strong className="text-[#0F172A]">{salesOfToday.length}</strong>
          </span>
          <span className="text-slate-500 border-l border-slate-200 pl-4">
            Total del Día: <strong className="text-[#2563EB]">{totalToday.toFixed(2)} Bs</strong>
          </span>
        </div>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 space-y-3.5">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] mb-2.5">
              Anotar Material
            </h3>
            <form onSubmit={handleFormAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7">
                <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">
                  Material
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {activeProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} - {p.nombre} — {Number(p.precio).toFixed(2)} Bs | Stock: {p.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">
                  Cantidad
                </label>
                <input
                  type="number"
                  min="1"
                  value={cantidadInput}
                  onChange={(e) => setCantidadInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  className="w-full bg-[#0F172A] hover:bg-[#2563EB] text-white font-bold py-2 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Anotar
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                Catálogo de Materiales
              </h3>
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar material o código..."
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] pl-8 pr-3 py-1 rounded-full text-xs focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-44 overflow-y-auto pr-1">
              {filteredCatalog.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-slate-50 border border-slate-200 hover:border-[#2563EB] rounded-xl p-2.5 flex items-center justify-between transition"
                >
                  <div>
                    <span className="text-[10px] font-mono font-bold bg-[#0F172A] text-[#93C5FD] px-1.5 py-0.5 rounded">
                      {prod.codigo}
                    </span>
                    <p className="text-xs font-bold text-[#0F172A] mt-1">{prod.nombre}</p>
                    <p className="text-[10px] text-slate-500">
                      P. Unitario: <strong className="text-[#2563EB]">{Number(prod.precio).toFixed(2)} Bs</strong> | Stock: {prod.stock}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={prod.stock <= 0}
                    onClick={() => addProductToCart(prod, 1)}
                    className={`p-2 rounded-xl font-bold text-xs transition ${
                      prod.stock <= 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#2563EB] hover:bg-[#0F172A] text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Ventas del Día con Método de Pago */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-[#2563EB]" /> Ventas Realizadas Hoy
            </h3>
            {salesOfToday.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                Aún no se han registrado ventas en este turno.
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-[10px]">
                      <th className="py-1 px-2">Ticket</th>
                      <th className="py-1 px-2">Material</th>
                      <th className="py-1 px-2">Cant.</th>
                      <th className="py-1 px-2">Pago</th>
                      <th className="py-1 px-2">Total</th>
                      <th className="py-1 px-2">Hora</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesOfToday.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100">
                        <td className="py-1.5 px-2 font-mono font-bold text-[#2563EB]">{s.ticketId}</td>
                        <td className="py-1.5 px-2 text-[#0F172A] font-medium">{s.productoNombre}</td>
                        <td className="py-1.5 px-2 text-slate-600">{s.cantidad} uds.</td>
                        <td className="py-1.5 px-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.metodoPago === 'QR'
                                ? 'bg-[#EFF6FF] text-[#2563EB]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {s.metodoPago}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 font-bold text-[#0F172A]">{Number(s.total).toFixed(2)} Bs</td>
                        <td className="py-1.5 px-2 text-slate-400">{s.fecha}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha: Detalle de la Venta */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#2563EB]" />
                <h3 className="text-sm font-extrabold text-[#0F172A]">Detalle de la Venta</h3>
              </div>
              <span className="text-xs bg-[#EFF6FF] text-[#2563EB] px-2.5 py-0.5 rounded-full font-bold">
                {cart.reduce((sum, i) => sum + i.cantidad, 0)} unidades
              </span>
            </div>

            <div className="mb-3">
              <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">
                Nombre del Cliente
              </label>
              <input
                type="text"
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-1.5 text-xs font-medium"
              />
            </div>

            <div className="overflow-x-auto max-h-52 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[10px]">
                    <th className="py-1.5">Material</th>
                    <th className="py-1.5 text-center">Cantidad</th>
                    <th className="py-1.5 text-right">Precio Unitario</th>
                    <th className="py-1.5 text-right">Total</th>
                    <th className="py-1.5 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        <ShoppingCart className="w-7 h-7 mx-auto mb-1.5 opacity-30" />
                        Aún no has anotado materiales en esta venta.
                      </td>
                    </tr>
                  ) : (
                    cart.map((item) => (
                      <tr key={item.producto.id} className="border-b border-slate-100">
                        <td className="py-2 pr-2">
                          <p className="font-bold text-[#0F172A]">{item.producto.nombre}</p>
                          <span className="text-[10px] text-slate-400 font-mono">{item.producto.codigo}</span>
                        </td>
                        <td className="py-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.producto.id, item.cantidad - 1)}
                              className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center font-bold text-[#0F172A]">{item.cantidad}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.producto.id, item.cantidad + 1)}
                              className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2 text-right text-slate-600">
                          {item.precioUnitario.toFixed(2)} Bs
                        </td>
                        <td className="py-2 text-right font-bold text-[#2563EB]">
                          {item.subtotal.toFixed(2)} Bs
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.producto.id)}
                            className="p-1 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            {/* Selector de Método de Pago: Efectivo o QR */}
            <div className="mb-3">
              <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">
                Método de Pago
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Efectivo')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    paymentMethod === 'Efectivo'
                      ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
                  }`}
                >
                  <Banknote className={`w-4 h-4 ${paymentMethod === 'Efectivo' ? 'text-[#93C5FD]' : 'text-slate-400'}`} />
                  Efectivo
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('QR')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    paymentMethod === 'QR'
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
                  }`}
                >
                  <QrCode className={`w-4 h-4 ${paymentMethod === 'QR' ? 'text-white' : 'text-slate-400'}`} />
                  Pago con QR
                </button>
              </div>
            </div>

            <div className="bg-[#0F172A] text-white p-3.5 rounded-xl mb-3 flex items-center justify-between relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-12 h-12 rounded-full bg-[#2563EB]/30 pointer-events-none" />
              <span className="text-xs font-bold text-slate-300 uppercase relative z-10">
                Total a Cobrar ({paymentMethod}):
              </span>
              <span className="text-xl font-black text-[#93C5FD] relative z-10">
                {totalGeneral.toFixed(2)} Bs
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCart([])}
                disabled={cart.length === 0 || processing}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold disabled:opacity-40"
              >
                Vaciar
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={processing}
                className="flex-1 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-xs uppercase tracking-wider transition shadow-md shadow-blue-600/20 disabled:opacity-60"
              >
                {processing ? 'Registrando...' : 'Confirmar Venta'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}