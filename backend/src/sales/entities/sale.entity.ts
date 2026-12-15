import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export type PaymentMethod = 'Efectivo' | 'QR';

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20 })
  ticketId: string;

  @Column({ type: 'int' })
  productoId: number;

  @Column({ length: 150 })
  productoNombre: string;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  precioUnitario: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  total: number;

  @Column({ type: 'varchar', length: 20, default: 'Efectivo' })
  metodoPago: PaymentMethod;

  @Column({ length: 30 })
  fecha: string;

  @Column({ length: 120 })
  vendedor: string;

  @CreateDateColumn()
  createdAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}