import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';
import { LogsService } from '../logs/logs.service';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/recover.dto';
import * as svgCaptcha from 'svg-captcha';

interface CaptchaEntry {
  code: string;
  expiresAt: number;
}

@Injectable()
export class AuthService {
  private readonly captchas = new Map<string, CaptchaEntry>();

  constructor(
    private readonly usersService: UsersService,
    private readonly logsService: LogsService,
    private readonly jwtService: JwtService,
  ) {}

  // Genera un CAPTCHA real en imagen SVG distorsionada válido por 5 minutos
  generateCaptcha() {
    const captcha = svgCaptcha.create({
      size: 5,
      ignoreChars: '0o1ilIO',
      noise: 3,
      color: true,
      background: '#EFF6FF',
      width: 130,
      height: 40,
      fontSize: 42,
    });

    const captchaId = randomBytes(8).toString('hex');
    this.captchas.set(captchaId, {
      code: captcha.text.toUpperCase(),
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    // Solo se envía el ID y la imagen SVG (nunca el texto en plano)
    return {
      captchaId,
      captchaSvg: captcha.data,
    };
  }

  private validateCaptcha(captchaId: string, captchaText: string) {
    const entry = this.captchas.get(captchaId);
    if (!entry) {
      throw new BadRequestException('El CAPTCHA expiró o no es válido. Genera uno nuevo.');
    }

    // Se elimina tras un uso para evitar reutilización
    this.captchas.delete(captchaId);

    if (Date.now() > entry.expiresAt) {
      throw new BadRequestException('El CAPTCHA ha expirado. Genera uno nuevo.');
    }

    if (entry.code !== captchaText.trim().toUpperCase()) {
      throw new BadRequestException('El código CAPTCHA ingresado es incorrecto.');
    }
  }

  private parseBrowser(userAgent: string): string {
    if (!userAgent) return 'Desconocido';
    if (userAgent.includes('Edg')) return 'Microsoft Edge';
    if (userAgent.includes('Chrome')) return 'Google Chrome / Brave';
    if (userAgent.includes('Firefox')) return 'Mozilla Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    return userAgent.slice(0, 80);
  }

  async login(dto: LoginDto, ip: string, userAgent: string) {
    this.validateCaptcha(dto.captchaId, dto.captchaText);

    const user = await this.usersService.findByEmailWithSecrets(dto.email);
    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    // Verificar si la cuenta está bloqueada temporalmente
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const remainingSeconds = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000);
      throw new ForbiddenException(
        `Cuenta bloqueada por 3 intentos fallidos. Intenta nuevamente en ${remainingSeconds} segundos.`,
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      const attempts = user.failedAttempts + 1;
      if (attempts >= 3) {
        user.failedAttempts = 0;
        user.lockedUntil = new Date(Date.now() + 30 * 1000); // Bloqueo de 30 segundos
        await this.usersService.saveEntity(user);
        throw new ForbiddenException(
          'Has superado los 3 intentos permitidos. Cuenta bloqueada por 30 segundos.',
        );
      } else {
        user.failedAttempts = attempts;
        await this.usersService.saveEntity(user);
        throw new UnauthorizedException(`Contraseña incorrecta. Intento ${attempts} de 3.`);
      }
    }

    // Login exitoso: reiniciar intentos fallidos y bloqueo
    user.failedAttempts = 0;
    user.lockedUntil = null;
    await this.usersService.saveEntity(user);

    // Registrar log real de ingreso
    await this.logsService.create({
      usuario: user.email,
      ip: ip || '127.0.0.1',
      evento: 'ingreso',
      browser: this.parseBrowser(userAgent),
    });

    const payload = {
      sub: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role: user.role,
        failedAttempts: 0,
        lockedUntil: null,
      },
    };
  }

  async logout(email: string, ip: string, userAgent: string) {
    await this.logsService.create({
      usuario: email,
      ip: ip || '127.0.0.1',
      evento: 'salida',
      browser: this.parseBrowser(userAgent),
    });

    return { message: 'Sesión cerrada y registrada en logs.' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmailWithSecrets(email);
    if (!user) {
      throw new NotFoundException('No existe ninguna cuenta asociada a ese correo.');
    }

    const token = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetToken = token;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // Válido 15 min
    await this.usersService.saveEntity(user);

    return {
      message: 'Código de recuperación generado (válido por 15 minutos).',
      resetToken: token, // Devuelto para pruebas locales; en producción se envía por correo
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmailWithSecrets(dto.email);
    if (!user || !user.resetToken || user.resetToken !== dto.token.trim()) {
      throw new BadRequestException('El código de verificación es incorrecto.');
    }

    if (!user.resetTokenExpires || user.resetTokenExpires.getTime() < Date.now()) {
      throw new BadRequestException('El código de verificación ha expirado. Solicita uno nuevo.');
    }

    const passwordStrength = this.usersService.evaluatePasswordStrength(dto.newPassword);
    user.password = await bcrypt.hash(dto.newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpires = null;
    user.failedAttempts = 0;
    user.lockedUntil = null;
    await this.usersService.saveEntity(user);

    return {
      message: `Contraseña restablecida correctamente (Nivel: ${passwordStrength}).`,
    };
  }
}