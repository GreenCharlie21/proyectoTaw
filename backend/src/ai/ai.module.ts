import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../products/entities/product.entity';
import { Sale } from '../sales/entities/sale.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { Client } from '../clients/entities/client.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Sale, Expense, Client, Supplier]),
  ],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}