import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './entities/client.entity';
import { CreateClientDto, UpdateClientDto } from './dto/client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
  ) {}

  async create(dto: CreateClientDto) {
    const client = this.clientRepo.create({
      ...dto,
      nombre: dto.nombre.trim(),
      nitCi: dto.nitCi.trim(),
      telefono: dto.telefono.trim(),
      email: dto.email?.trim() || '',
    });
    return this.clientRepo.save(client);
  }

  async findAll(includeDeleted = false) {
    return this.clientRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const client = await this.clientRepo.findOne({ where: { id } });
    if (!client) throw new NotFoundException(`Cliente #${id} no encontrado.`);
    return client;
  }

  async update(id: number, dto: UpdateClientDto) {
    const client = await this.findOne(id);
    Object.assign(client, dto);
    return this.clientRepo.save(client);
  }

  async softDelete(id: number) {
    await this.findOne(id);
    await this.clientRepo.softDelete(id);
    return { message: `Cliente #${id} eliminado lógicamente.` };
  }

  async restore(id: number) {
    await this.clientRepo.restore(id);
    return this.findOne(id);
  }
}