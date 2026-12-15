import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { SupplierRubro } from '../entities/supplier.entity';

const RUBROS = ['Escolar', 'Oficina', 'Papelería', 'Arte', 'General'] as const;

export class CreateSupplierDto {
  @ApiProperty({ example: 'Distribuidora Papelera Boliviana' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la empresa es obligatorio' })
  empresa: string;

  @ApiProperty({ example: 'Luis Torrez' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de contacto es obligatorio' })
  contacto: string;

  @ApiProperty({ example: '1009876021' })
  @IsString()
  @IsNotEmpty({ message: 'El NIT es obligatorio' })
  nit: string;

  @ApiProperty({ example: '72011223' })
  @IsString()
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  telefono: string;

  @ApiPropertyOptional({ example: 'ventas@papelerabol.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Debe ser un correo válido' })
  email?: string;

  @ApiProperty({ enum: RUBROS, example: 'Papelería' })
  @IsIn(RUBROS, { message: 'Rubro no válido' })
  rubro: SupplierRubro;
}

export class UpdateSupplierDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  empresa?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contacto?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ enum: RUBROS })
  @IsOptional()
  @IsIn(RUBROS)
  rubro?: SupplierRubro;
}