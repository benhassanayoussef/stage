import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('agency')
export class Agency {
  @PrimaryColumn()
  id!: string;

  @Column({ type: 'int', nullable: true })
  decagenc!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  delagenc!: string;

  @Column({ type: 'int', nullable: true })
  deccent!: number;

  @Column({ type: 'timestamp', nullable: true })
  dateSync!: Date;
}
