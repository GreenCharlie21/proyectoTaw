import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export type ClientType = 'Particular' | 'Colegio' | 'Empresa';

@Entity('clients')
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  nombre: string;

  @Column({ length: 30 })
  nitCi: string;

  @Column({ length: 30 })
  telefono: string;

  @Column({ length: 120, default: '' })
  email: string;

  @Column({ type: 'varchar', length: 30, default: 'Particular' })
  tipo: ClientType;

  @CreateDateColumn()
  createdAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}