// depart.entity.ts
import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('depart')
export class Depart {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id!: string;

  @Column({ type: 'int' })
  deccent!: number;

  @Column({ type: 'int' })
  decagenc!: number;

  @Column({ type: 'int' })
  decserv!: number;

  @Column({ type: 'varchar', length: 10 })
  decoper!: string; // e.g. "27-2"

  @Column({ type: 'varchar', length: 1 })
  decsean!: string; // "M" | "S"

  @Column({ type: 'varchar', length: 10 })
  dedated!: string; // dd/MM/yyyy

  @Column({ type: 'int' })
  denumdp!: number;

  @Column({ type: 'int', nullable: true })
  matric!: number | null;

  @Column({ type: 'int', nullable: true })
  matric1!: number | null;

  @Column({ type: 'int', nullable: true })
  cdmac!: number | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  deheups!: string | null; // HH:mm

  @Column({ type: 'varchar', length: 5, nullable: true })
  deheufs!: string | null;

  @Column({ type: 'int', nullable: true })
  denbrro!: number | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  deheuaa!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  deheudr!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  deheupd!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  deampli!: string | null;

  @Column({ type: 'varchar', nullable: true })
  obsind!: string | null;

  @Column({ type: 'varchar', length: 1, nullable: true })
  vldroul!: string | null;

  @Column({ type: 'varchar', nullable: true })
  deetat!: string | null;

  @Column({ type: 'varchar', length: 1, nullable: true })
  deannul!: string | null; // "0" | "1"

  @Column({ type: 'varchar', nullable: true })
  decclot!: string | null;

  @Column({ type: 'varchar', length: 1, nullable: true })
  execute!: string | null; // "0" | "1"

  @Column({ type: 'varchar', nullable: true })
  motifa!: string | null;

  @Column({ type: 'varchar', nullable: true })
  observ!: string | null;

  @Column({ type: 'int', nullable: true })
  recettes!: number | null;

  @Column({ type: 'int', nullable: true })
  nbrevoy!: number | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  decmotifch!: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  decmotifre!: string | null;

  @Column({ type: 'int', nullable: true })
  cd1!: number | null;

  @Column({ type: 'int', nullable: true })
  cd2!: number | null;

  @Column({ type: 'int', nullable: true })
  cd3!: number | null;

  @Column({ type: 'int', nullable: true })
  decmotifcha!: number | null;

  @Column({ type: 'int', nullable: true })
  decmotifrea!: number | null;
}
