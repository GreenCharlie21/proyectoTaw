import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import type { PaymentMethod } from '../entities/sale.entity';

export class SaleItemDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'El ID del producto debe ser un número entero' })
  @Min(1)
  productoId: number;

  @ApiProperty({ example: 2 })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima es 1' })
  cantidad: number;
}

export class CreateSaleDto {
  @ApiProperty({ enum: ['Efectivo', 'QR'], example: 'Efectivo' })
  @IsIn(['Efectivo', 'QR'], { message: 'El método de pago debe ser Efectivo o QR' })
  metodoPago: PaymentMethod;

  @ApiPropertyOptional({
    enum: ['TK', 'VR'],
    example: 'TK',
    description: 'TK para Caja Completa, VR para Ventas Rápidas',
  })
  @IsOptional()
  @IsIn(['TK', 'VR'])
  tipoTicket?: 'TK' | 'VR';

  @ApiProperty({ type: [SaleItemDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debes incluir al menos un producto en la venta' })
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];
}