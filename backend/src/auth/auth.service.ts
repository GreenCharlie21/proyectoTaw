import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as svgCaptcha from 'svg-captcha';
import { randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';
import { LogsService } from '../logs/logs.service';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/recover.dto';

interface CaptchaEntry {
  code: string;
  expiresAt: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly captchas = new Map<string, CaptchaEntry>();

  constructor(
    private readonly usersService: UsersService,
    private readonly logsService: LogsService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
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

  private async sendRecoveryEmail(
    toEmail: string,
    userName: string,
    token: string,
  ): Promise<boolean> {
    const webhookUrl = this.config.get<string>('MAIL_WEBHOOK_URL')?.trim();
    const webhookSecret =
      this.config.get<string>('MAIL_WEBHOOK_SECRET')?.trim() || 'libreria_lider_mail_2026';

    // Si no está configurado o es cuenta ficticia de prueba, usa simulación visual
    if (!webhookUrl || toEmail.toLowerCase().endsWith('@libreria.com')) {
      return false;
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #0F172A; padding: 20px; text-align: center;">
          <h2 style="color: #ffffff; margin: 0; font-size: 18px;">Librería <span style="color: #38BDF8;">Lider</span></h2>
        </div>
        <div style="padding: 24px; color: #334155;">
          <p style="margin-top: 0;">Hola <strong>${userName}</strong>,</p>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta. Ingresa el siguiente código de verificación en el sistema:</p>
          <div style="background-color: #EFF6FF; border: 1px dashed #2563EB; border-radius: 10px; padding: 16px; text-align: center; margin: 20px 0;">
            <span style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0F172A;">${token}</span>
          </div>
          <p style="font-size: 12px; color: #64748b;">Este código expira en <strong>15 minutos</strong> y es de un solo uso. Si no solicitaste este cambio, ignora este mensaje.</p>
        </div>
      </div>
    `;

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: webhookSecret,
          to: toEmail,
          subject: 'Código de recuperación de contraseña — Librería Lider',
          html: htmlContent,
        }),
        redirect: 'follow',
      });

      if (!response.ok) {
        this.logger.warn(`Webhook de correo devolvió estado ${response.status}`);
        return false;
      }

      const result = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      return Boolean(result?.ok);
    } catch (err) {
      this.logger.warn(`Error enviando correo por Google Apps Script: ${String(err)}`);
      return false;
    }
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

    const sentByEmail = await this.sendRecoveryEmail(user.email, user.nombre, token);

    if (sentByEmail) {
      return {
        message: `Código enviado a ${user.email}. Revisa tu bandeja de entrada o spam (válido por 15 minutos).`,
        sentByEmail: true,
      };
    }

    return {
      message: 'Correo enviado en modo simulación (válido por 15 minutos).',
      sentByEmail: false,
      resetToken: token,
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