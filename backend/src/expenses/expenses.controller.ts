    import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/expense.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Gastos del Día')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  create(@Body() dto: CreateExpenseDto, @Req() req: Request) {
    const user = req.user as { email: string };
    return this.expensesService.create(dto, user.email);
  }

  @Get()
  findAll(@Query('includeDeleted') includeDeleted?: string) {
    return this.expensesService.findAll(includeDeleted === 'true');
  }

  @Delete(':id')
  softDelete(@Param('id', ParseIntPipe) id: number) {
    return this.expensesService.softDelete(id);
  }

  @Patch(':id/restore')
  @Roles('admin')
  restore(@Param('id', ParseIntPipe) id: number) {
    return this.expensesService.restore(id);
  }
}