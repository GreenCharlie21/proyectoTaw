import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export type SupplierRubro = 'Escolar' | 'Oficina' | 'Papelería' | 'Arte' | 'General';

@Entity('suppliers')
export class Supplier {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  empresa: string;

  @Column({ length: 120 })
  contacto: string;

  @Column({ length: 30 })
  nit: string;

  @Column({ length: 30 })
  telefono: string;

  @Column({ length: 120, default: '' })
  email: string;

  @Column({ type: 'varchar', length: 30, default: 'General' })
  rubro: SupplierRubro;

  @CreateDateColumn()
  createdAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}