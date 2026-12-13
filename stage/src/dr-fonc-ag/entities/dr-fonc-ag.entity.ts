import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('DrFoncAg')
export class DrFoncAg {
  @PrimaryColumn({ name: 'matric', type: 'int' })
  matric!: number;

  @PrimaryColumn({ name: 'cdfonc', type: 'varchar', length: 10 })
  cdfonc!: string;

  @PrimaryColumn({ name: 'dat_eff', type: 'timestamp' })
  dat_eff!: Date;

  @Column({ name: 'valide', type: 'varchar', length: 5, nullable: true })
  valide!: string | null;
}
