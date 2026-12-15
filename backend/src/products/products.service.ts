import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class ProductsService implements OnModuleInit {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  // Carga los productos iniciales de Librería Lider si la tabla está vacía
  async onModuleInit() {
    const count = await this.productRepo.count({ withDeleted: true });
    if (count === 0) {
      await this.productRepo.save([
        this.productRepo.create({
          codigo: 'ESC-001',
          nombre: 'Cuaderno Espiral 100 Hojas',
          categoria: 'Escolar',
          precio: 15.5,
          stock: 45,
        }),
        this.productRepo.create({
          codigo: 'OFI-002',
          nombre: 'Paquete Papel Bond A4 500h',
          categoria: 'Oficina',
          precio: 38.0,
          stock: 20,
        }),
        this.productRepo.create({
          codigo: 'ART-003',
          nombre: 'Caja de Colores x12 Faber',
          categoria: 'Arte',
          precio: 22.0,
          stock: 12,
        }),
        this.productRepo.create({
          codigo: 'OFI-004',
          nombre: 'Engrapadora Metálica Mediana',
          categoria: 'Oficina',
          precio: 28.0,
          stock: 0,
          deletedAt: new Date(),
        }),
      ]);
      console.log('Productos iniciales creados en PostgreSQL.');
    }
  }

  async create(dto: CreateProductDto) {
    const codigo = dto.codigo.trim().toUpperCase();
    const exists = await this.productRepo.findOne({
      where: { codigo },
      withDeleted: true,
    });
    if (exists) {
      throw new ConflictException(`Ya existe un producto con el código ${codigo}.`);
    }

    const product = this.productRepo.create({
      ...dto,
      codigo,
      nombre: dto.nombre.trim(),
    });
    return this.productRepo.save(product);
  }

  async findAll(includeDeleted = false) {
    return this.productRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException(`Producto #${id} no encontrado.`);
    return product;
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.findOne(id);

    if (dto.codigo && dto.codigo.trim().toUpperCase() !== product.codigo) {
      const codigo = dto.codigo.trim().toUpperCase();
      const exists = await this.productRepo.findOne({
        where: { codigo },
        withDeleted: true,
      });
      if (exists) throw new ConflictException(`El código ${codigo} ya está en uso.`);
      product.codigo = codigo;
    }

    if (dto.nombre !== undefined) product.nombre = dto.nombre.trim();
    if (dto.categoria !== undefined) product.categoria = dto.categoria;
    if (dto.precio !== undefined) product.precio = dto.precio;
    if (dto.stock !== undefined) product.stock = dto.stock;

    return this.productRepo.save(product);
  }

  async softDelete(id: number) {
    await this.findOne(id);
    await this.productRepo.softDelete(id);
    return { message: `Producto #${id} enviado a la papelera (eliminación lógica).` };
  }

  async restore(id: number) {
    await this.productRepo.restore(id);
    return this.findOne(id);
  }
}