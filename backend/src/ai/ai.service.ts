import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { Sale } from '../sales/entities/sale.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { Client } from '../clients/entities/client.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { ChatRequestDto } from './dto/chat.dto';

interface StoreSnapshot {
  todayPrefix: string;
  activeProducts: Product[];
  deletedProducts: Product[];
  lowStock: Product[];
  sales: Sale[];
  todaySales: Sale[];
  totalRevenueAll: number;
  totalSoldToday: number;
  cashTotal: number;
  qrTotal: number;
  expenses: Expense[];
  totalExpenses: number;
  netToday: number;
  clients: Client[];
  suppliers: Supplier[];
  topProducts: { nombre: string; cantidad: number; ingresos: number }[];
  inventoryValue: number;
  totalUnits: number;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Sale)
    private readonly saleRepo: Repository<Sale>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
    @InjectRepository(Supplier)
    private readonly supplierRepo: Repository<Supplier>,
  ) {}

  private normalize(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private getTodayPrefix(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private async getStoreSnapshot(): Promise<StoreSnapshot> {
    const [allProducts, sales, expenses, clients, suppliers] = await Promise.all([
      this.productRepo.find({ withDeleted: true, order: { id: 'ASC' } }),
      this.saleRepo.find({ order: { id: 'DESC' } }),
      this.expenseRepo.find({ order: { id: 'DESC' } }),
      this.clientRepo.find({ order: { id: 'ASC' } }),
      this.supplierRepo.find({ order: { id: 'ASC' } }),
    ]);

    const todayPrefix = this.getTodayPrefix();
    const activeProducts = allProducts.filter((p) => p.deletedAt === null);
    const deletedProducts = allProducts.filter((p) => p.deletedAt !== null);
    const lowStock = activeProducts
      .filter((p) => p.stock <= 15)
      .sort((a, b) => a.stock - b.stock);

    const todaySales = sales.filter(
      (s) => s.fecha.startsWith(todayPrefix) || s.fecha.startsWith('Hoy'),
    );

    const totalRevenueAll = sales.reduce((acc, s) => acc + Number(s.total), 0);
    const totalSoldToday = todaySales.reduce((acc, s) => acc + Number(s.total), 0);
    const cashTotal = sales
      .filter((s) => s.metodoPago === 'Efectivo')
      .reduce((acc, s) => acc + Number(s.total), 0);
    const qrTotal = sales
      .filter((s) => s.metodoPago === 'QR')
      .reduce((acc, s) => acc + Number(s.total), 0);

    const totalExpenses = expenses.reduce((acc, e) => acc + Number(e.monto), 0);
    const netToday = totalSoldToday - totalExpenses;

    const topMap = sales.reduce<
      Record<string, { nombre: string; cantidad: number; ingresos: number }>
    >((acc, s) => {
      if (!acc[s.productoNombre]) {
        acc[s.productoNombre] = { nombre: s.productoNombre, cantidad: 0, ingresos: 0 };
      }
      acc[s.productoNombre].cantidad += Number(s.cantidad);
      acc[s.productoNombre].ingresos += Number(s.total);
      return acc;
    }, {});

    const topProducts = Object.values(topMap)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    const totalUnits = activeProducts.reduce((acc, p) => acc + p.stock, 0);
    const inventoryValue = activeProducts.reduce(
      (acc, p) => acc + Number(p.precio) * p.stock,
      0,
    );

    return {
      todayPrefix,
      activeProducts,
      deletedProducts,
      lowStock,
      sales,
      todaySales,
      totalRevenueAll,
      totalSoldToday,
      cashTotal,
      qrTotal,
      expenses,
      totalExpenses,
      netToday,
      clients,
      suppliers,
      topProducts,
      inventoryValue,
      totalUnits,
    };
  }

  private buildSystemPrompt(
    snap: StoreSnapshot,
    user: { nombre: string; role: string },
  ): string {
    const productosTxt =
      snap.activeProducts
        .map(
          (p) =>
            `- [${p.codigo}] ${p.nombre} | Cat: ${p.categoria} | Precio: ${p.precio.toFixed(2)} Bs | Stock: ${p.stock} uds`,
        )
        .join('\n') || 'Sin productos activos.';

    const papeleraTxt =
      snap.deletedProducts
        .map((p) => `- [${p.codigo}] ${p.nombre}`)
        .join('\n') || 'Ninguno.';

    const ventasRecientesTxt =
      snap.sales
        .slice(0, 12)
        .map(
          (s) =>
            `- ${s.ticketId} | ${s.productoNombre} x${s.cantidad} = ${s.total.toFixed(2)} Bs | Pago: ${s.metodoPago} | Fecha: ${s.fecha} | Vendedor: ${s.vendedor}`,
        )
        .join('\n') || 'Sin ventas.';

    const gastosTxt =
      snap.expenses
        .slice(0, 10)
        .map((e) => `- ${e.concepto}: ${e.monto.toFixed(2)} Bs`)
        .join('\n') || 'Sin gastos registrados.';

    const clientesTxt =
      snap.clients
        .slice(0, 15)
        .map((c) => `- ${c.nombre} (${c.tipo}) | NIT/CI: ${c.nitCi} | Tel: ${c.telefono}`)
        .join('\n') || 'Sin clientes registrados.';

    const proveedoresTxt =
      snap.suppliers
        .slice(0, 15)
        .map(
          (p) =>
            `- ${p.empresa} | Rubro: ${p.rubro} | Contacto: ${p.contacto} | Tel: ${p.telefono}`,
        )
        .join('\n') || 'Sin proveedores registrados.';

    return `Eres Navy, el asistente inteligente oficial de "Librería Lider" (venta de material escolar, oficina, papelería y arte en Bolivia, moneda: Bs).
Estás conversando con ${user.nombre} (rol: ${user.role}).

Reglas de comportamiento:
1. Responde siempre en español, con tono claro, cercano, profesional y directo (sin párrafos innecesarios ni formato Markdown excesivo; usa viñetas simples "•" cuando listes elementos).
2. Para datos internos de Librería Lider (stock, precios, ventas, gastos, clientes y proveedores), usa EXCLUSIVAMENTE la base de datos de abajo. Nunca inventes cifras ni registros de la tienda.
3. Para consultas externas (tipos de papel, marcas de útiles, usos de materiales o dudas generales de librería), usa tu conocimiento general para orientar al usuario, aclarando brevemente que es información referencial externa.4. Si te preguntan qué reponer, cruza el stock bajo con el proveedor del mismo rubro si existe.
4. Si te preguntan qué reponer, cruza el stock bajo con el proveedor del mismo rubro si existe.
5. Mantén las respuestas concisas (máximo 6 a 10 líneas salvo que pidan un detalle completo).

=== RESUMEN EN VIVO (${snap.todayPrefix}) ===
- Ventas de hoy: ${snap.totalSoldToday.toFixed(2)} Bs (${snap.todaySales.length} ítems)
- Gastos registrados: ${snap.totalExpenses.toFixed(2)} Bs
- Balance neto de hoy (Ventas hoy - Gastos): ${snap.netToday.toFixed(2)} Bs
- Recaudación histórica total: ${snap.totalRevenueAll.toFixed(2)} Bs (Efectivo: ${snap.cashTotal.toFixed(2)} Bs | QR: ${snap.qrTotal.toFixed(2)} Bs)
- Valor total del inventario activo: ${snap.inventoryValue.toFixed(2)} Bs (${snap.totalUnits} unidades en ${snap.activeProducts.length} productos)

=== INVENTARIO ACTIVO ===
${productosTxt}

=== PAPELERA (BAJA LÓGICA) ===
${papeleraTxt}

=== ÚLTIMAS VENTAS ===
${ventasRecientesTxt}

=== GASTOS ===
${gastosTxt}

=== CLIENTES ===
${clientesTxt}

=== PROVEEDORES ===
${proveedoresTxt}`;
  }

  private async askGemini(
    dto: ChatRequestDto,
    systemPrompt: string,
  ): Promise<string | null> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey) return null;

    const primaryModel =
      this.config.get<string>('GEMINI_MODEL')?.trim() || 'gemini-3.5-flash-lite';
    const modelsToTry = Array.from(
      new Set([primaryModel, 'gemini-3.5-flash-lite', 'gemini-3.5-flash']),
    );

    const recentHistory = (dto.history || []).slice(-6).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    }));

    const contents = [
      ...recentHistory,
      { role: 'user', parts: [{ text: dto.message }] },
    ];

    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700,
            },
          }),
        });

        if (!response.ok) {
          const errBody = await response.text().catch(() => '');
          this.logger.warn(
            `Gemini API (${model}) devolvió ${response.status}: ${errBody.slice(0, 220)}`,
          );
          continue;
        }

        const data = (await response.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p.text)
          .join('')
          ?.trim();

        if (text) return text;
      } catch (err) {
        this.logger.warn(`Error de red con Gemini (${model}): ${String(err)}`);
      }
    }

    return null;
  }

  // Motor local mejorado de Navy (respaldo inteligente sin internet o sin cuota)
  private generateLocalResponse(
    query: string,
    snap: StoreSnapshot,
    user: { nombre: string; role: string },
  ): string {
    const q = this.normalize(query);

    // 1. Saludos e identidad
    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|navy)\b/.test(q) && q.length < 35) {
      return `¡Hola ${user.nombre}! Soy Navy, tu asistente en Librería Lider.\nHoy llevas ${snap.totalSoldToday.toFixed(2)} Bs en ventas, ${snap.totalExpenses.toFixed(2)} Bs en gastos y tienes ${snap.lowStock.length} alerta(s) de stock bajo. ¿Qué revisamos?`;
    }

    if (q.includes('quien eres') || q.includes('como te llamas') || q.includes('que puedes hacer') || q.includes('ayuda')) {
      return `Soy Navy, el asistente de Librería Lider. Puedo analizar en vivo:\n• Balance neto de hoy (ventas menos gastos)\n• Pagos en Efectivo vs QR y ranking de más vendidos\n• Stock bajo y a qué proveedor llamar para reponer\n• Precios y stock de cualquier artículo, clientes y papelera`;
    }

    // 2. Balance neto / caja del día / ganancia
    if (q.includes('balance') || q.includes('ganancia') || q.includes('neto') || q.includes('caja') || q.includes('utilidad')) {
      const estado = snap.netToday >= 0 ? 'Saldo positivo' : 'Gastos superan ventas de hoy';
      return `Balance de caja de hoy (${snap.todayPrefix}):\n• Ventas del día: +${snap.totalSoldToday.toFixed(2)} Bs\n• Gastos registrados: -${snap.totalExpenses.toFixed(2)} Bs\n• Balance neto: ${snap.netToday.toFixed(2)} Bs (${estado})`;
    }

    // 3. Gastos
    if (q.includes('gasto') || q.includes('egreso') || q.includes('almuerzo') || q.includes('salida de dinero')) {
      if (snap.expenses.length === 0) {
        return 'No hay gastos registrados en este momento.';
      }
      const list = snap.expenses
        .slice(0, 6)
        .map((e) => `• ${e.concepto}: ${e.monto.toFixed(2)} Bs`)
        .join('\n');
      return `Gastos registrados (Total: ${snap.totalExpenses.toFixed(2)} Bs):\n${list}`;
    }

    // 4. Stock bajo + sugerencia de proveedor
    if (q.includes('poco stock') || q.includes('bajo') || q.includes('reponer') || q.includes('agotar') || q.includes('alerta') || q.includes('falta')) {
      if (snap.lowStock.length === 0) {
        return 'Todo tu inventario activo está saludable (todos los productos superan las 15 unidades).';
      }
      const list = snap.lowStock
        .map((p) => {
          const prov = snap.suppliers.find(
            (s) => s.rubro === p.categoria || s.rubro === 'General',
          );
          const tag = p.stock <= 5 ? 'CRÍTICO' : 'Bajo';
          const provInfo = prov ? ` → Pedir a ${prov.empresa} (${prov.telefono})` : '';
          return `• [${tag}] ${p.nombre} (${p.codigo}): ${p.stock} uds.${provInfo}`;
        })
        .join('\n');
      return `Detecté ${snap.lowStock.length} material(es) para reponer:\n${list}`;
    }

    // 5. Top / Más vendidos
    if (q.includes('mas vendido') || q.includes('top') || q.includes('estrella') || q.includes('popular') || q.includes('ranking')) {
      if (snap.topProducts.length === 0) {
        return 'Todavía no hay ventas suficientes para armar el ranking.';
      }
      const list = snap.topProducts
        .map(
          (p, i) =>
            `${i + 1}. ${p.nombre}: ${p.cantidad} uds. (${p.ingresos.toFixed(2)} Bs)`,
        )
        .join('\n');
      return `Top materiales más vendidos:\n${list}`;
    }

    // 6. Métodos de pago (Efectivo vs QR)
    if (q.includes('qr') || q.includes('efectivo') || q.includes('metodo') || q.includes('pago')) {
      const cashPct = snap.totalRevenueAll > 0 ? ((snap.cashTotal / snap.totalRevenueAll) * 100).toFixed(0) : '0';
      const qrPct = snap.totalRevenueAll > 0 ? ((snap.qrTotal / snap.totalRevenueAll) * 100).toFixed(0) : '0';
      return `Desglose por método de pago:\n• Efectivo: ${snap.cashTotal.toFixed(2)} Bs (${cashPct}%)\n• Pago con QR: ${snap.qrTotal.toFixed(2)} Bs (${qrPct}%)\n• Total general: ${snap.totalRevenueAll.toFixed(2)} Bs`;
    }

    // 7. Clientes
    if (q.includes('cliente') || q.includes('colegio') || q.includes('empresa')) {
      if (snap.clients.length === 0) {
        return 'Aún no hay clientes registrados en la base de datos.';
      }
      const list = snap.clients
        .slice(0, 6)
        .map((c) => `• ${c.nombre} (${c.tipo}) — NIT/CI: ${c.nitCi} | Tel: ${c.telefono}`)
        .join('\n');
      return `Tienes ${snap.clients.length} cliente(s) activo(s):\n${list}`;
    }

    // 8. Proveedores
    if (q.includes('proveedor') || q.includes('distribuidor') || q.includes('mayorista') || q.includes('pedido')) {
      if (snap.suppliers.length === 0) {
        return 'Todavía no hay proveedores registrados en la base de datos.';
      }
      const list = snap.suppliers
        .slice(0, 6)
        .map((s) => `• ${s.empresa} (${s.rubro}) — ${s.contacto} | Tel: ${s.telefono}`)
        .join('\n');
      return `Directorio de proveedores (${snap.suppliers.length}):\n${list}`;
    }

    // 9. Papelera / Eliminación lógica
    if (q.includes('papelera') || q.includes('baja') || q.includes('eliminado') || q.includes('inactivo')) {
      if (snap.deletedProducts.length === 0) {
        return 'La papelera de inventario está vacía.';
      }
      const list = snap.deletedProducts
        .map((p) => `• ${p.codigo} - ${p.nombre}`)
        .join('\n');
      return `Productos en papelera (eliminación lógica):\n${list}`;
    }

    // 10. Ventas generales
    if (q.includes('venta') || q.includes('ingreso') || q.includes('recaudado') || q.includes('vendido')) {
      const units = snap.sales.reduce((acc, s) => acc + Number(s.cantidad), 0);
      return `Resumen de ventas:\n• Vendido hoy: ${snap.totalSoldToday.toFixed(2)} Bs\n• Total acumulado: ${snap.totalRevenueAll.toFixed(2)} Bs (${units} uds. en ${snap.sales.length} registros)\n• Efectivo: ${snap.cashTotal.toFixed(2)} Bs | QR: ${snap.qrTotal.toFixed(2)} Bs`;
    }

    // 11. Búsqueda específica de un producto por nombre, palabra clave o código
    const words = q.split(/\s+/).filter((w) => w.length >= 3);
    const matchedProducts = snap.activeProducts.filter((p) => {
      const nName = this.normalize(p.nombre);
      const nCode = this.normalize(p.codigo);
      const nCat = this.normalize(p.categoria);
      return (
        q.includes(nCode) ||
        q.includes(nName) ||
        words.some((w) => nName.includes(w) || nCat.includes(w))
      );
    });

    if (matchedProducts.length > 0 && !q.includes('resumen') && !q.includes('inventario')) {
      const list = matchedProducts
        .slice(0, 5)
        .map(
          (p) =>
            `• ${p.nombre} (${p.codigo}) — ${p.precio.toFixed(2)} Bs | Stock: ${p.stock} uds. [${p.categoria}]`,
        )
        .join('\n');
      return `Encontré ${matchedProducts.length} coincidencia(s) en inventario:\n${list}`;
    }

    // 12. Resumen general / Inventario / Recomendación
    if (q.includes('resumen') || q.includes('inventario') || q.includes('stock') || q.includes('estado') || q.includes('recom')) {
      const top1 = snap.topProducts[0]
        ? `${snap.topProducts[0].nombre} (${snap.topProducts[0].cantidad} uds.)`
        : 'Sin datos';
      return `Resumen ejecutivo de Librería Lider:\n• Inventario activo: ${snap.activeProducts.length} productos (${snap.totalUnits} uds., valor ${snap.inventoryValue.toFixed(2)} Bs)\n• Ventas hoy: ${snap.totalSoldToday.toFixed(2)} Bs | Gastos: ${snap.totalExpenses.toFixed(2)} Bs | Neto: ${snap.netToday.toFixed(2)} Bs\n• Producto estrella: ${top1}\n• Alertas de stock bajo: ${snap.lowStock.length}`;
    }

    return `No encontré un dato exacto para esa consulta, pero puedo ayudarte al instante con:\n• "Balance de hoy" (ventas menos gastos)\n• "Stock bajo" (con sugerencia de proveedor)\n• "Efectivo vs QR" o "Productos más vendidos"\n• "Proveedores", "Clientes" o el nombre de un artículo (ej. "cuaderno", "papel").`;
  }

  async chat(
    dto: ChatRequestDto,
    user: { nombre: string; role: string },
  ): Promise<{ reply: string; engine: 'gemini' | 'local' }> {
    const snap = await this.getStoreSnapshot();
    const systemPrompt = this.buildSystemPrompt(snap, user);

    // 1. Intenta primero con Gemini API gratuita
    const geminiReply = await this.askGemini(dto, systemPrompt);
    if (geminiReply) {
      return { reply: geminiReply, engine: 'gemini' };
    }

    // 2. Respaldo automático con el motor local mejorado
    const localReply = this.generateLocalResponse(dto.message, snap, user);
    return { reply: localReply, engine: 'local' };
  }
}