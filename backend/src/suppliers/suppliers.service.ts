import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './entities/supplier.entity';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly supplierRepo: Repository<Supplier>,
  ) {}

  async create(dto: CreateSupplierDto) {
    const supplier = this.supplierRepo.create({
      ...dto,
      empresa: dto.empresa.trim(),
      contacto: dto.contacto.trim(),
      nit: dto.nit.trim(),
      telefono: dto.telefono.trim(),
      email: dto.email?.trim() || '',
    });
    return this.supplierRepo.save(supplier);
  }

  async findAll(includeDeleted = false) {
    return this.supplierRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const supplier = await this.supplierRepo.findOne({ where: { id } });
    if (!supplier) throw new NotFoundException(`Proveedor #${id} no encontrado.`);
    return supplier;
  }

  async update(id: number, dto: UpdateSupplierDto) {
    const supplier = await this.findOne(id);
    Object.assign(supplier, dto);
    return this.supplierRepo.save(supplier);
  }

  async softDelete(id: number) {
    await this.findOne(id);
    await this.supplierRepo.softDelete(id);
    return { message: `Proveedor #${id} eliminado lógicamente.` };
  }

  async restore(id: number) {
    await this.supplierRepo.restore(id);
    return this.findOne(id);
  }
}