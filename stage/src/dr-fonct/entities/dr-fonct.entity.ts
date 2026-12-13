import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('drfonct')
export class Drfonct {
  @PrimaryColumn({ name: 'cdfonc', type: 'varchar', length: 10 })
  cdfonc!: string;

  @Column({ name: 'lbfonc', type: 'varchar', length: 255, nullable: true })
  lbfonc!: string | null;

  @Column({ name: 'facteur', type: 'varchar', length: 255, nullable: true })
  facteur!: string | null;

  @Column({ name: 'lbfonc2', type: 'varchar', length: 255, nullable: true })
  lbfonc2!: string | null;
}
