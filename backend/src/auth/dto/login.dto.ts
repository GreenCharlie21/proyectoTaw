import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@libreria.com' })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email: string;

  @ApiProperty({ example: 'Admin123!' })
  @IsString()
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  password: string;

  @ApiProperty({ example: 'id-generado-por-get-captcha' })
  @IsString()
  @IsNotEmpty({ message: 'Falta el identificador del CAPTCHA' })
  captchaId: string;

  @ApiProperty({ example: 'A7K9P' })
  @IsString()
  @IsNotEmpty({ message: 'El código CAPTCHA es obligatorio' })
  captchaText: string;
}