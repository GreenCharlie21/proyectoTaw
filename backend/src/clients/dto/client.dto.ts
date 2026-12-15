import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { ClientType } from '../entities/client.entity';

const CLIENT_TYPES = ['Particular', 'Colegio', 'Empresa'] as const;

export class CreateClientDto {
  @ApiProperty({ example: 'Colegio San Calixto' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre o razón social es obligatorio' })
  nombre: string;

  @ApiProperty({ example: '1020304015' })
  @IsString()
  @IsNotEmpty({ message: 'El NIT o CI es obligatorio' })
  nitCi: string;

  @ApiProperty({ example: '71234567' })
  @IsString()
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  telefono: string;

  @ApiPropertyOptional({ example: 'compras@sancalixto.edu.bo' })
  @IsOptional()
  @IsEmail({}, { message: 'Debe ser un correo válido' })
  email?: string;

  @ApiProperty({ enum: CLIENT_TYPES, example: 'Colegio' })
  @IsIn(CLIENT_TYPES, { message: 'Tipo de cliente no válido' })
  tipo: ClientType;
}

export class UpdateClientDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nitCi?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ enum: CLIENT_TYPES })
  @IsOptional()
  @IsIn(CLIENT_TYPES)
  tipo?: ClientType;
}