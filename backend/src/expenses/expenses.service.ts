import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Expense } from './entities/expense.entity';
import { CreateExpenseDto } from './dto/expense.dto';

@Injectable()
export class ExpensesService implements OnModuleInit {
  constructor(
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
  ) {}

  async onModuleInit() {
    const count = await this.expenseRepo.count({ withDeleted: true });
    if (count === 0) {
      await this.expenseRepo.save([
        this.expenseRepo.create({
          concepto: 'Almuerzo del personal',
          monto: 45.0,
          registradoPor: 'admin@libreria.com',
        }),
        this.expenseRepo.create({
          concepto: 'Compra de material de empaque',
          monto: 20.0,
          registradoPor: 'admin@libreria.com',
        }),
      ]);
      console.log('Gastos iniciales creados en PostgreSQL.');
    }
  }

  async create(dto: CreateExpenseDto, userEmail: string) {
    const expense = this.expenseRepo.create({
      concepto: dto.concepto.trim(),
      monto: Number(dto.monto.toFixed(2)),
      registradoPor: userEmail,
    });
    return this.expenseRepo.save(expense);
  }

  async findAll(includeDeleted = false) {
    return this.expenseRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number) {
    const expense = await this.expenseRepo.findOne({ where: { id } });
    if (!expense) throw new NotFoundException(`Gasto #${id} no encontrado.`);
    return expense;
  }

  async softDelete(id: number) {
    await this.findOne(id);
    await this.expenseRepo.softDelete(id);
    return { message: `Gasto #${id} eliminado lógicamente.` };
  }

  async restore(id: number) {
    await this.expenseRepo.restore(id);
    return this.findOne(id);
  }
}