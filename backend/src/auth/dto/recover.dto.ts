import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'admin@libreria.com' })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'admin@libreria.com' })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty({ message: 'El código de verificación es obligatorio' })
  token: string;

  @ApiProperty({ example: 'NuevaClave123!' })
  @IsString()
  @MinLength(6, { message: 'La nueva contraseña debe tener al menos 6 caracteres' })
  newPassword: string;
}