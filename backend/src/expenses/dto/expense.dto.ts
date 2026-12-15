import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreateExpenseDto {
  @ApiProperty({ example: 'Almuerzo del personal' })
  @IsString()
  @IsNotEmpty({ message: 'El concepto del gasto es obligatorio' })
  concepto: string;

  @ApiProperty({ example: 45.0 })
  @IsNumber({}, { message: 'El monto debe ser un número válido' })
  @Min(0.1, { message: 'El monto debe ser mayor a 0' })
  monto: number;
}