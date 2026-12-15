import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export type UserRole = 'admin' | 'vendedor';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  @Column({ unique: true, length: 120 })
  email: string;

  @Column({ select: false })
  password: string;

  @Column({ type: 'varchar', length: 20, default: 'vendedor' })
  role: UserRole;

  @Column({ default: 0 })
  failedAttempts: number;

  @Column({ type: 'timestamp', nullable: true })
  lockedUntil: Date | null;

  @Column({ type: 'varchar', length: 10, nullable: true, select: false })
  resetToken: string | null;

  @Column({ type: 'timestamp', nullable: true, select: false })
  resetTokenExpires: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}