import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('line')
export class Line {
  @PrimaryColumn({ name: 'deccent', type: 'int' })
  deccent!: number;

  @PrimaryColumn({ name: 'decagenc', type: 'int' })
  decagenc!: number;

  @PrimaryColumn({ name: 'denumli', type: 'varchar', length: 20 })
  denumli!: string;

  @Column({ name: 'dectyli', type: 'varchar', length: 10, nullable: true })
  dectyli!: string | null;

  @Column({ name: 'dectyta', type: 'varchar', length: 10, nullable: true })
  dectyta!: string | null;

  @Column({ name: 'denomli', type: 'varchar', length: 255, nullable: true })
  denomli!: string | null;

  @Column({ name: 'dectyeq', type: 'varchar', length: 10, nullable: true })
  dectyeq!: string | null;

  @Column({
    name: 'denbrkm',
    type: 'decimal',
    precision: 10,
    scale: 3,
    nullable: true,
  })
  denbrkm!: number | null;

  @Column({ name: 'detparc', type: 'varchar', length: 10, nullable: true })
  detparc!: string | null;

  @Column({ name: 'statlig', type: 'varchar', length: 5, nullable: true })
  statlig!: string | null;

  @Column({ name: 'lig', type: 'varchar', length: 20, nullable: true })
  lig!: string | null;

  @Column({ name: 'lig1', type: 'int', nullable: true })
  lig1!: number | null;

  @Column({ name: 'valide', type: 'varchar', length: 5, nullable: true })
  valide!: string | null;
}
