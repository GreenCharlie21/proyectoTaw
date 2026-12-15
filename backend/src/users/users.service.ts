import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  // Crea las cuentas iniciales automáticamente si la tabla está vacía
  async onModuleInit() {
    const count = await this.userRepo.count({ withDeleted: true });
    if (count === 0) {
      const adminPassword = await bcrypt.hash('Admin123!', 10);
      const vendedorPassword = await bcrypt.hash('Vendedor123!', 10);

      await this.userRepo.save([
        this.userRepo.create({
          nombre: 'Nara Admin',
          email: 'admin@libreria.com',
          password: adminPassword,
          role: 'admin',
        }),
        this.userRepo.create({
          nombre: 'Vendedor Caja',
          email: 'vendedor@libreria.com',
          password: vendedorPassword,
          role: 'vendedor',
        }),
      ]);
      console.log('Usuarios iniciales creados en PostgreSQL (admin y vendedor).');
    }
  }

  evaluatePasswordStrength(pwd: string): 'Débil' | 'Intermedio' | 'Fuerte' {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (
      pwd.length >= 8 &&
      /[A-Z]/.test(pwd) &&
      /[0-9]/.test(pwd) &&
      /[^A-Za-z0-9]/.test(pwd)
    ) {
      score++;
    }
    if (score <= 1) return 'Débil';
    if (score === 2) return 'Intermedio';
    return 'Fuerte';
  }

  async create(dto: CreateUserDto) {
    const emailNormalized = dto.email.trim().toLowerCase();
    const exists = await this.userRepo.findOne({
      where: { email: emailNormalized },
      withDeleted: true,
    });

    if (exists) {
      throw new ConflictException('Ya existe un usuario registrado con ese correo.');
    }

    const passwordStrength = this.evaluatePasswordStrength(dto.password);
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = this.userRepo.create({
      nombre: dto.nombre.trim(),
      email: emailNormalized,
      password: hashedPassword,
      role: dto.role,
    });

    const saved = await this.userRepo.save(user);
    const { password, resetToken, resetTokenExpires, ...safeUser } = saved;

    return {
      ...safeUser,
      passwordStrength,
    };
  }

  async findAll(includeDeleted = false) {
    return this.userRepo.find({
      withDeleted: includeDeleted,
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario #${id} no encontrado`);
    return user;
  }

  // Método interno usado por AuthService para login y recuperación
  async findByEmailWithSecrets(email: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect(['user.password', 'user.resetToken', 'user.resetTokenExpires'])
      .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
      .getOne();
  }

  async saveEntity(user: User) {
    return this.userRepo.save(user);
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.findOne(id);

    if (dto.email && dto.email.toLowerCase() !== user.email.toLowerCase()) {
      const exists = await this.userRepo.findOne({
        where: { email: dto.email.trim().toLowerCase() },
        withDeleted: true,
      });
      if (exists) throw new ConflictException('Ese correo ya está en uso.');
      user.email = dto.email.trim().toLowerCase();
    }

    if (dto.nombre) user.nombre = dto.nombre.trim();
    if (dto.role) user.role = dto.role;
    if (dto.password) {
      user.password = await bcrypt.hash(dto.password, 10);
    }

    const saved = await this.userRepo.save(user);
    const { password, resetToken, resetTokenExpires, ...safeUser } = saved;
    return safeUser;
  }

  // Eliminación lógica (rellena deletedAt)
  async softDelete(id: number) {
    await this.findOne(id);
    await this.userRepo.softDelete(id);
    return { message: `Usuario #${id} dado de baja lógicamente.` };
  }

  // Restaurar usuario eliminado lógicamente
  async restore(id: number) {
    await this.userRepo.restore(id);
    return this.findOne(id);
  }
}