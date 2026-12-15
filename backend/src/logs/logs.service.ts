import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessLog } from './entities/access-log.entity';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(AccessLog)
    private readonly logRepo: Repository<AccessLog>,
  ) {}

  async create(data: {
    usuario: string;
    ip: string;
    evento: 'ingreso' | 'salida';
    browser: string;
  }) {
    const log = this.logRepo.create(data);
    return this.logRepo.save(log);
  }

  async findAll() {
    return this.logRepo.find({
      order: { fechaHora: 'DESC' },
    });
  }
}