import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import type { ProductCategory } from '../entities/product.entity';

const CATEGORIES = ['Escolar', 'Oficina', 'Papelería', 'Arte'] as const;

export class CreateProductDto {
  @ApiProperty({ example: 'ESC-005' })
  @IsString()
  @IsNotEmpty({ message: 'El código es obligatorio' })
  codigo: string;

  @ApiProperty({ example: 'Cuaderno Espiral 100 Hojas' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del producto es obligatorio' })
  nombre: string;

  @ApiProperty({ enum: CATEGORIES, example: 'Escolar' })
  @IsIn(CATEGORIES, { message: 'Categoría no válida' })
  categoria: ProductCategory;

  @ApiProperty({ example: 15.5 })
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @Min(0.1, { message: 'El precio debe ser mayor a 0' })
  precio: number;

  @ApiProperty({ example: 45 })
  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock: number;
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'ESC-005' })
  @IsOptional()
  @IsString()
  codigo?: string;

  @ApiPropertyOptional({ example: 'Cuaderno Espiral 200 Hojas' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ enum: CATEGORIES })
  @IsOptional()
  @IsIn(CATEGORIES)
  categoria?: ProductCategory;

  @ApiPropertyOptional({ example: 18.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  precio?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;
}