import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('access_logs')
export class AccessLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120 })
  usuario: string;

  @Column({ length: 60 })
  ip: string;

  @Column({ type: 'varchar', length: 20 })
  evento: 'ingreso' | 'salida';

  @Column({ length: 150 })
  browser: string;

  @CreateDateColumn()
  fechaHora: Date;
}