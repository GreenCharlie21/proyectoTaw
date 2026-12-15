import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Sale } from './entities/sale.entity';
import { Product } from '../products/entities/product.entity';
import { CreateSaleDto } from './dto/sale.dto';

@Injectable()
export class SalesService implements OnModuleInit {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepo: Repository<Sale>,
    private readonly dataSource: DataSource,
  ) {}

  private formatCurrentDateTime(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
  }

  async onModuleInit() {
    const count = await this.saleRepo.count({ withDeleted: true });
    if (count === 0) {
      const today = this.formatCurrentDateTime().split(' ')[0];
      await this.saleRepo.save([
        this.saleRepo.create({
          ticketId: '#TK-1042',
          productoId: 1,
          productoNombre: 'Cuaderno Espiral 100 Hojas',
          cantidad: 4,
          precioUnitario: 15.5,
          total: 62.0,
          metodoPago: 'Efectivo',
          fecha: `${today} 10:15:00`,
          vendedor: 'admin@libreria.com',
        }),
        this.saleRepo.create({
          ticketId: '#TK-1043',
          productoId: 2,
          productoNombre: 'Paquete Papel Bond A4 500h',
          cantidad: 2,
          precioUnitario: 38.0,
          total: 76.0,
          metodoPago: 'QR',
          fecha: `${today} 11:30:00`,
          vendedor: 'vendedor@libreria.com',
        }),
        this.saleRepo.create({
          ticketId: '#TK-1044',
          productoId: 3,
          productoNombre: 'Caja de Colores x12 Faber',
          cantidad: 3,
          precioUnitario: 22.0,
          total: 66.0,
          metodoPago: 'Efectivo',
          fecha: `${today} 12:45:00`,
          vendedor: 'admin@libreria.com',
        }),
      ]);
      console.log('Ventas iniciales creadas en PostgreSQL.');
    }
  }

  // Transacción atómica: verifica stock, descuenta inventario y guarda los ítems vendidos
  async create(dto: CreateSaleDto, vendedorEmail: string) {
    const prefix = dto.tipoTicket || 'TK';
    const ticketId = `#${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    const fecha = this.formatCurrentDateTime();

    return this.dataSource.transaction(async (manager) => {
      const createdSales: Sale[] = [];

      for (const item of dto.items) {
        const product = await manager.findOne(Product, {
          where: { id: item.productoId },
        });

        if (!product) {
          throw new NotFoundException(
            `El producto #${item.productoId} no existe o está en la papelera.`,
          );
        }

        if (product.stock < item.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para "${product.nombre}". Disponible: ${product.stock} uds.`,
          );
        }

        product.stock -= item.cantidad;
        await manager.save(Product, product);

        const total = Number((product.precio * item.cantidad).toFixed(2));
        const sale = manager.create(Sale, {
          ticketId,
          productoId: product.id,
          productoNombre: product.nombre,
          cantidad: item.cantidad,
          precioUnitario: product.precio,
          total,
          metodoPago: dto.metodoPago,
          fecha,
          vendedor: vendedorEmail,
        });

        const savedSale = await manager.save(Sale, sale);
        createdSales.push(savedSale);
      }

      return {
        ticketId,
        metodoPago: dto.metodoPago,
        totalTicket: Number(
          createdSales.reduce((acc, s) => acc + s.total, 0).toFixed(2),
        ),
        sales: createdSales,
      };
    });
  }

  async findAll(includeDeleted = false) {
    return this.saleRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number) {
    const sale = await this.saleRepo.findOne({ where: { id } });
    if (!sale) throw new NotFoundException(`Venta #${id} no encontrada.`);
    return sale;
  }

  async softDelete(id: number) {
    await this.findOne(id);
    await this.saleRepo.softDelete(id);
    return { message: `Venta #${id} anulada lógicamente.` };
  }

  async restore(id: number) {
    await this.saleRepo.restore(id);
    return this.findOne(id);
  }
}