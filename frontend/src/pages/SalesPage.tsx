import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
  UserCheck,
  Printer,
  Download,
  X,
  ExternalLink,
  FileText,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '../services/api';
import type { Product, Sale, User, CartItem, PaymentMethod, Client } from '../types';

interface SalesPageProps {
  user: User;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  clients?: Client[];
}

interface ReceiptData {
  ticketId: string;
  fecha: string;
  clienteNombre: string;
  clienteNit: string;
  metodoPago: PaymentMethod;
  vendedor: string;
  items: { nombre: string; cantidad: number; precioUnitario: number; subtotal: number }[];
  total: number;
  efectivoRecibido?: number;
  cambio?: number;
}

const CATEGORIES = ['Todas', 'Escolar', 'Oficina', 'Papelería', 'Arte'] as const;
const BILL_PRESETS = [20, 50, 100, 200];

function getLocalTodayPrefix(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function SalesPage({
  user,
  products,
  setProducts,
  sales,
  setSales,
  clients = [],
}: SalesPageProps) {
  const activeProducts = products.filter((p) => p.deletedAt === null);
  const activeClients = clients.filter((c) => c.deletedAt === null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('Todas');
  const [cart, setCart] = useState<CartItem[]>([]);

  // Datos del cliente para el comprobante
  const [selectedClientId, setSelectedClientId] = useState<string>('mostrador');
  const [clienteNombre, setClienteNombre] = useState<string>('Cliente Mostrador');
  const [clienteNit, setClienteNit] = useState<string>('0');

  // Datos de cobro
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [todaySaleIds, setTodaySaleIds] = useState<number[]>([]);

  // Comprobante PDF
  const [lastReceipt, setLastReceipt] = useState<ReceiptData | null>(null);
  const [receiptPdfUrl, setReceiptPdfUrl] = useState<string | null>(null);
  const [receiptTitle, setReceiptTitle] = useState<string>('Comprobante_Venta.pdf');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  useEffect(() => {
    return () => {
      if (receiptPdfUrl) URL.revokeObjectURL(receiptPdfUrl);
    };
  }, [receiptPdfUrl]);

  useEffect(() => {
    if (!receiptPdfUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        URL.revokeObjectURL(receiptPdfUrl);
        setReceiptPdfUrl(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receiptPdfUrl]);

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    if (clientId === 'mostrador') {
      setClienteNombre('Cliente Mostrador');
      setClienteNit('0');
      return;
    }
    const found = activeClients.find((c) => c.id === Number(clientId));
    if (found) {
      setClienteNombre(found.nombre);
      setClienteNit(found.nitCi || '0');
    }
  };

  const addProductToCart = (product: Product, qtyToAdd = 1) => {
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
      const price = Number(product.precio);
      setCart((prev) => [
        ...prev,
        {
          producto: product,
          cantidad: qtyToAdd,
          precioUnitario: price,
          subtotal: Number((qtyToAdd * price).toFixed(2)),
        },
      ]);
    }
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
      setError(
        `Solo existen ${targetProduct.stock} unidades disponibles de "${targetProduct.nombre}".`,
      );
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
  const parsedCash = parseFloat(cashReceived);
  const hasCashInput = paymentMethod === 'Efectivo' && cashReceived.trim() !== '';
  const cashInsufficient = hasCashInput && (isNaN(parsedCash) || parsedCash < totalGeneral);
  const cambio =
    hasCashInput && !isNaN(parsedCash) && parsedCash >= totalGeneral
      ? Number((parsedCash - totalGeneral).toFixed(2))
      : 0;

  const buildReceiptPDF = (receipt: ReceiptData) => {
    const doc = new jsPDF({ unit: 'mm', format: 'a5' });

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 148, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text('Librería Lider', 12, 11);
    doc.setFontSize(8.5);
    doc.setTextColor(147, 197, 253);
    doc.text('COMPROBANTE DE VENTA', 12, 17);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text(receipt.ticketId, 136, 14, { align: 'right' });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8.5);
    doc.text(`Cliente: ${receipt.clienteNombre}`, 12, 32);
    doc.text(`NIT / CI: ${receipt.clienteNit}`, 12, 37);
    doc.text(`Fecha: ${receipt.fecha}`, 136, 32, { align: 'right' });
    doc.text(`Vendedor: ${receipt.vendedor}`, 136, 37, { align: 'right' });
    doc.text(`Método de pago: ${receipt.metodoPago}`, 12, 42);

    autoTable(doc, {
      startY: 47,
      margin: { left: 12, right: 12 },
      styles: { fontSize: 8, cellPadding: 2.2 },
      head: [['Material', 'Cant.', 'P. Unit.', 'Subtotal']],
      body: receipt.items.map((item) => [
        item.nombre,
        String(item.cantidad),
        `${item.precioUnitario.toFixed(2)} Bs`,
        `${item.subtotal.toFixed(2)} Bs`,
      ]),
      columnStyles: {
        1: { halign: 'center', cellWidth: 14 },
        2: { halign: 'right', cellWidth: 24 },
        3: { halign: 'right', cellWidth: 26 },
      },
      headStyles: { fillColor: [37, 99, 235] },
    });

    const finalY =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY || 80;

    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`TOTAL PAGADO: ${receipt.total.toFixed(2)} Bs`, 136, finalY + 9, { align: 'right' });

    if (receipt.metodoPago === 'Efectivo' && receipt.efectivoRecibido !== undefined) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Efectivo recibido: ${receipt.efectivoRecibido.toFixed(2)} Bs  |  Cambio: ${(receipt.cambio ?? 0).toFixed(2)} Bs`,
        136,
        finalY + 15,
        { align: 'right' },
      );
    }

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Gracias por su preferencia — Librería Lider', 74, finalY + 26, { align: 'center' });

    return doc;
  };

  const openReceiptPreview = (receipt: ReceiptData) => {
    const doc = buildReceiptPDF(receipt);
    const blob = doc.output('blob');
    if (receiptPdfUrl) URL.revokeObjectURL(receiptPdfUrl);
    setReceiptTitle(`Ticket_${receipt.ticketId.replace('#', '')}.pdf`);
    setLastReceipt(receipt);
    setReceiptPdfUrl(URL.createObjectURL(blob));
  };

  const handleDownloadCurrentReceipt = () => {
    if (!lastReceipt) return;
    const doc = buildReceiptPDF(lastReceipt);
    doc.save(receiptTitle);
  };

  const handleCloseReceipt = () => {
    if (receiptPdfUrl) URL.revokeObjectURL(receiptPdfUrl);
    setReceiptPdfUrl(null);
  };

  const handleCheckout = async () => {
    setError('');
    setSuccess('');

    if (cart.length === 0) {
      setError('El carrito está vacío. Selecciona al menos un material del catálogo.');
      return;
    }

    if (!clienteNombre.trim()) {
      setError('Ingresa el nombre del cliente para emitir el comprobante.');
      return;
    }

    if (cashInsufficient) {
      setError(
        `El monto recibido (${cashReceived} Bs) es menor al total a cobrar (${totalGeneral.toFixed(2)} Bs).`,
      );
      return;
    }

    try {
      setProcessing(true);
      const snapshotCart = [...cart];
      const snapshotTotal = totalGeneral;
      const snapshotCash = hasCashInput ? parsedCash : undefined;
      const snapshotChange = hasCashInput ? cambio : undefined;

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

      const newReceipt: ReceiptData = {
        ticketId: res.ticketId,
        fecha: res.sales[0]?.fecha || new Date().toLocaleString(),
        clienteNombre: clienteNombre.trim(),
        clienteNit: clienteNit.trim() || '0',
        metodoPago: res.metodoPago,
        vendedor: user.nombre || user.email,
        items: snapshotCart.map((i) => ({
          nombre: i.producto.nombre,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          subtotal: i.subtotal,
        })),
        total: Number(res.totalTicket ?? snapshotTotal),
        efectivoRecibido: snapshotCash,
        cambio: snapshotChange,
      };

      setLastReceipt(newReceipt);
      setCart([]);
      setCashReceived('');

      const cambioTxt =
        snapshotChange !== undefined ? ` | Cambio: ${snapshotChange.toFixed(2)} Bs` : '';

      setSuccess(
        `Venta ${res.ticketId} registrada para "${clienteNombre.trim()}" (${res.metodoPago}). Total: ${Number(res.totalTicket).toFixed(2)} Bs${cambioTxt}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la venta.');
    } finally {
      setProcessing(false);
    }
  };

  // Filtrado de catálogo por categoría y búsqueda
  const filteredCatalog = activeProducts.filter((p) => {
    const matchesCategory = selectedCategory === 'Todas' || p.categoria === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.nombre.toLowerCase().includes(q) ||
      p.codigo.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  // Ventas del día y resumen agrupado por ticket
  const todayPrefix = getLocalTodayPrefix();
  const salesOfToday = sales.filter(
    (s) =>
      todaySaleIds.includes(s.id) ||
      s.fecha.startsWith('Hoy') ||
      s.fecha.startsWith(todayPrefix),
  );

  const totalToday = salesOfToday.reduce((acc, s) => acc + Number(s.total), 0);
  const cashToday = salesOfToday
    .filter((s) => s.metodoPago === 'Efectivo')
    .reduce((acc, s) => acc + Number(s.total), 0);
  const qrToday = salesOfToday
    .filter((s) => s.metodoPago === 'QR')
    .reduce((acc, s) => acc + Number(s.total), 0);

  const groupedTicketsToday = Object.values(
    salesOfToday.reduce<
      Record<
        string,
        {
          ticketId: string;
          fecha: string;
          metodoPago: PaymentMethod;
          vendedor: string;
          total: number;
          unidades: number;
          items: Sale[];
        }
      >
    >((acc, s) => {
      if (!acc[s.ticketId]) {
        acc[s.ticketId] = {
          ticketId: s.ticketId,
          fecha: s.fecha,
          metodoPago: s.metodoPago,
          vendedor: s.vendedor,
          total: 0,
          unidades: 0,
          items: [],
        };
      }
      acc[s.ticketId].total += Number(s.total);
      acc[s.ticketId].unidades += Number(s.cantidad);
      acc[s.ticketId].items.push(s);
      return acc;
    }, {}),
  );

  return (
    <div className="space-y-4">
      {/* Cabecera + Arqueo rápido del turno */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F172A]">Punto de Venta</h2>
          <p className="text-xs text-slate-500">
            Arma pedidos detallados por categoría, asigna cliente, calcula el cambio y emite comprobantes en PDF.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Tickets Hoy</p>
            <p className="text-sm font-black text-[#0F172A]">{groupedTicketsToday.length}</p>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-emerald-700 uppercase font-bold">Efectivo Hoy</p>
            <p className="text-sm font-black text-emerald-700">{cashToday.toFixed(2)} Bs</p>
          </div>
          <div className="bg-[#EFF6FF] border border-blue-200/80 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-[#2563EB] uppercase font-bold">QR Hoy</p>
            <p className="text-sm font-black text-[#2563EB]">{qrToday.toFixed(2)} Bs</p>
          </div>
          <div className="bg-[#0F172A] border border-[#0F172A] rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Total del Día</p>
            <p className="text-sm font-black text-[#93C5FD]">{totalToday.toFixed(2)} Bs</p>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-900 text-xs rounded-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
            <span className="font-medium">{success}</span>
          </div>
          {lastReceipt && (
            <button
              type="button"
              onClick={() => openReceiptPreview(lastReceipt)}
              className="inline-flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#2563EB] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Ver Comprobante PDF
            </button>
          )}
        </div>
      )}

      {/* Cuerpo Principal: Catálogo POS (Izquierda) + Facturación y Cobro (Derecha) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Columna Izquierda (7 cols): Catálogo + Tickets de Hoy */}
        <div className="xl:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            {/* Buscador + Filtros de Categoría */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre o código (ej. ESC-001, papel, cuaderno)..."
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] pl-9 pr-4 py-2 rounded-xl text-xs focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <span className="text-[11px] text-slate-500 shrink-0">
                Mostrando <strong className="text-[#0F172A]">{filteredCatalog.length}</strong> artículos
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3.5">
              {CATEGORIES.map((cat) => {
                const count =
                  cat === 'Todas'
                    ? activeProducts.length
                    : activeProducts.filter((p) => p.categoria === cat).length;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition ${
                      active
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat} <span className="opacity-70 ml-0.5">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Grilla Visual de Productos con alto fijo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 h-[340px] content-start overflow-y-auto pr-1">
              {filteredCatalog.length === 0 ? (
                <div className="col-span-full py-10 text-center text-xs text-slate-400">
                  No se encontraron materiales con ese filtro.
                </div>
              ) : (
                filteredCatalog.map((prod) => {
                  const inCart = cart.find((c) => c.producto.id === prod.id);
                  const remaining = prod.stock - (inCart?.cantidad ?? 0);
                  const outOfStock = prod.stock <= 0 || remaining <= 0;

                  return (
                    <button
                      key={prod.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addProductToCart(prod, 1)}
                      className={`text-left rounded-xl p-3 border transition flex flex-col justify-between gap-2 relative ${
                        outOfStock
                          ? 'bg-slate-100/70 border-slate-200 opacity-60 cursor-not-allowed'
                          : inCart
                            ? 'bg-[#EFF6FF]/60 border-[#2563EB] shadow-xs'
                            : 'bg-slate-50 border-slate-200 hover:border-[#2563EB] hover:bg-white'
                      }`}
                    >
                      {inCart && (
                        <span className="absolute top-2.5 right-2.5 bg-[#2563EB] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                          x{inCart.cantidad}
                        </span>
                      )}

                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-mono font-bold bg-[#0F172A] text-[#93C5FD] px-1.5 py-0.5 rounded">
                            {prod.codigo}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {prod.categoria}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2 pr-6">
                          {prod.nombre}
                        </p>
                      </div>

                      <div className="flex items-end justify-between pt-1 border-t border-slate-200/70">
                        <span className="text-sm font-black text-[#2563EB]">
                          {Number(prod.precio).toFixed(2)} Bs
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            prod.stock === 0
                              ? 'bg-red-100 text-red-700'
                              : prod.stock <= 10
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          Stock: {prod.stock}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Tickets Emitidos Hoy (alto fijo para mantener alineada la columna derecha) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs h-[250px] flex flex-col">
            <div className="shrink-0 flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2563EB]" /> Tickets Emitidos Hoy
              </h3>
              <span className="text-[11px] text-slate-400">
                Haz clic en el comprobante para reimprimir
              </span>
            </div>

            {groupedTicketsToday.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Aún no se han registrado ventas en este turno.
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto pr-1">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-slate-100 text-slate-400 text-[10px]">
                      <th className="py-1.5 px-2">Ticket</th>
                      <th className="py-1.5 px-2">Resumen de Artículos</th>
                      <th className="py-1.5 px-2">Pago</th>
                      <th className="py-1.5 px-2 text-right">Total</th>
                      <th className="py-1.5 px-2 text-right">Recibo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedTicketsToday.map((tk) => (
                      <tr key={tk.ticketId} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-2 px-2 font-mono font-bold text-[#2563EB]">
                          {tk.ticketId}
                        </td>
                        <td className="py-2 px-2 text-[#0F172A]">
                          <span className="font-semibold">
                            {tk.items[0]?.productoNombre}
                            {tk.items.length > 1 ? ` +${tk.items.length - 1} más` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-1.5">
                            ({tk.unidades} uds.)
                          </span>
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tk.metodoPago === 'QR'
                                ? 'bg-[#EFF6FF] text-[#2563EB]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {tk.metodoPago}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-[#0F172A]">
                          {tk.total.toFixed(2)} Bs
                        </td>
                        <td className="py-2 px-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              openReceiptPreview({
                                ticketId: tk.ticketId,
                                fecha: tk.fecha,
                                clienteNombre: 'Cliente Mostrador',
                                clienteNit: '0',
                                metodoPago: tk.metodoPago,
                                vendedor: tk.vendedor,
                                items: tk.items.map((i) => ({
                                  nombre: i.productoNombre,
                                  cantidad: Number(i.cantidad),
                                  precioUnitario: Number(i.precioUnitario),
                                  subtotal: Number(i.total),
                                })),
                                total: tk.total,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#0F172A] text-[#0F172A] hover:text-white text-[10px] font-bold transition"
                            title="Ver comprobante en PDF"
                          >
                            <Printer className="w-3 h-3" /> PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha (5 cols): estirada al alto total de la izquierda y fija al agregar ítems */}
        <div className="xl:col-span-5 xl:relative min-h-[650px]">
          <div className="xl:absolute xl:inset-0 h-[650px] xl:h-auto bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-xs">
            {/* Cabecera fija */}
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#2563EB]" />
                <h3 className="text-sm font-extrabold text-[#0F172A]">Facturación y Cobro</h3>
              </div>
              <span className="text-xs bg-[#EFF6FF] text-[#2563EB] px-2.5 py-0.5 rounded-full font-bold">
                {cart.reduce((sum, i) => sum + i.cantidad, 0)} unidades
              </span>
            </div>

            {/* Datos del Cliente (fijo) */}
            <div className="shrink-0 bg-slate-50 border border-slate-200/80 rounded-xl p-3 mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-slate-500 uppercase font-extrabold flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Cliente
                </label>
                {activeClients.length > 0 && (
                  <span className="text-[10px] text-slate-400">
                    {activeClients.length} registrados
                  </span>
                )}
              </div>

              <select
                value={selectedClientId}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="mostrador">Cliente Mostrador (Sin registro)</option>
                {activeClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} — {c.tipo} (NIT/CI: {c.nitCi})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-7">
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Nombre o Razón Social"
                    className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="col-span-5">
                  <input
                    type="text"
                    value={clienteNit}
                    onChange={(e) => setClienteNit(e.target.value)}
                    placeholder="NIT / CI"
                    className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Detalle del Carrito: ocupa todo el alto restante con scroll interno */}
            <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto pr-1">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-white z-10">
                  <tr className="border-b border-slate-100 text-slate-400 text-[10px]">
                    <th className="py-1.5">Material</th>
                    <th className="py-1.5 text-center">Cant.</th>
                    <th className="py-1.5 text-right">P. Unit</th>
                    <th className="py-1.5 text-right">Subtotal</th>
                    <th className="py-1.5 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400">
                        <ShoppingCart className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
                        Haz clic en los artículos del catálogo para agregarlos.
                      </td>
                    </tr>
                  ) : (
                    cart.map((item) => (
                      <tr key={item.producto.id} className="border-b border-slate-100">
                        <td className="py-2 pr-2">
                          <p className="font-bold text-[#0F172A] leading-tight">
                            {item.producto.nombre}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {item.producto.codigo}
                          </span>
                        </td>
                        <td className="py-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.producto.id, item.cantidad - 1)
                              }
                              className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center font-bold text-[#0F172A]">
                              {item.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.producto.id, item.cantidad + 1)
                              }
                              className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2 text-right text-slate-500">
                          {item.precioUnitario.toFixed(2)}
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

            {/* Método de Pago + Total + Botones (siempre anclados abajo) */}
            <div className="shrink-0 mt-3 pt-3 border-t border-slate-100 space-y-3">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">
                  Método de Pago
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('Efectivo');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                      paymentMethod === 'Efectivo'
                        ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    <Banknote
                      className={`w-4 h-4 ${
                        paymentMethod === 'Efectivo' ? 'text-[#93C5FD]' : 'text-slate-400'
                      }`}
                    />
                    Efectivo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('QR');
                      setCashReceived('');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                      paymentMethod === 'QR'
                        ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    <QrCode
                      className={`w-4 h-4 ${
                        paymentMethod === 'QR' ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    Pago con QR
                  </button>
                </div>
              </div>

              {paymentMethod === 'Efectivo' ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 min-h-[86px] flex flex-col justify-center">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500">
                      Efectivo Recibido (Bs)
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={totalGeneral === 0}
                        onClick={() => setCashReceived(totalGeneral.toFixed(2))}
                        className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:border-[#2563EB] text-[10px] font-bold text-[#2563EB] disabled:opacity-40"
                      >
                        Exacto
                      </button>
                      {BILL_PRESETS.map((bill) => (
                        <button
                          key={bill}
                          type="button"
                          onClick={() => setCashReceived(String(bill))}
                          className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:border-[#0F172A] text-[10px] font-bold text-slate-600"
                        >
                          {bill}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      placeholder="Ej. 100.00"
                      className="w-1/2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                    <div
                      className={`w-1/2 rounded-lg px-3 py-1.5 text-xs font-bold flex items-center justify-between ${
                        cashInsufficient
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      <span className="text-[10px] uppercase">
                        {cashInsufficient ? 'Falta:' : 'Cambio:'}
                      </span>
                      <span>
                        {cashInsufficient
                          ? `${Math.max(0, totalGeneral - (isNaN(parsedCash) ? 0 : parsedCash)).toFixed(2)} Bs`
                          : `${cambio.toFixed(2)} Bs`}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#EFF6FF] border border-blue-200 rounded-xl p-3 min-h-[86px] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#0F172A]">
                    <QrCode className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <div>
                      <span className="font-bold block">Transferencia QR Simple</span>
                      <span className="text-[10px] text-slate-500">
                        Confirma el comprobante antes de emitir el ticket
                      </span>
                    </div>
                  </div>
                  <span className="font-black text-[#2563EB] shrink-0">
                    {totalGeneral.toFixed(2)} Bs
                  </span>
                </div>
              )}

              {/* Total y Confirmación */}
              <div className="bg-[#0F172A] text-white p-3.5 rounded-xl flex items-center justify-between relative overflow-hidden">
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
                  onClick={() => {
                    setCart([]);
                    setCashReceived('');
                  }}
                  disabled={cart.length === 0 || processing}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold disabled:opacity-40"
                >
                  Vaciar
                </button>
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={processing || cashInsufficient}
                  className="flex-1 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-xs uppercase tracking-wider transition shadow-md shadow-blue-600/20 disabled:opacity-60"
                >
                  {processing ? 'Registrando...' : 'Confirmar Venta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Vista Previa del Comprobante PDF */}
      {receiptPdfUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={handleCloseReceipt}
          >
            <div
              className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl h-[86vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    Comprobante — {receiptTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={receiptPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadCurrentReceipt}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold uppercase tracking-wider transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseReceipt}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
                    title="Cerrar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 bg-slate-100">
                <iframe
                  src={`${receiptPdfUrl}#navpanes=0&view=FitH`}
                  title="Vista previa del comprobante de venta"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}