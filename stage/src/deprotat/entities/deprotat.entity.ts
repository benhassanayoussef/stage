import {
  Column,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
  ValueTransformer,
} from 'typeorm';

// PostgreSQL returns NUMERIC as a string: convert it back to a number.
const numericTransformer: ValueTransformer = {
  to: (value: number | null) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};

@Entity('deprotat')
export class Deprotat {
  // ---------- Composite primary key ----------
  // The ORDS "id" is null on some rows, so it cannot be the primary key.
  // dedated is stored as DD/MM/YYYY, the same format ORDS returns.
  @PrimaryColumn({ type: 'varchar', length: 10 })
  dedated!: string;

  @PrimaryColumn({ type: 'int' })
  deccent!: number;

  @PrimaryColumn({ type: 'int' })
  decagenc!: number;

  @PrimaryColumn({ type: 'int' })
  denumdp!: number;

  @PrimaryColumn({ type: 'int' })
  numrotat!: number;

  // ---------- ORDS identifiers ----------
  @Column({ name: 'id', type: 'varchar', length: 20, nullable: true })
  ordsId!: string | null;

  @Column({ type: 'int', nullable: true })
  idapex!: number | null;

  // ---------- Service / line ----------
  @Column({ type: 'int' })
  decserv!: number;

  @Column({ type: 'varchar', length: 10 })
  decoper!: string;

  @Column({ type: 'varchar', length: 1 })
  decsean!: string; // 'M' | 'S'

  @Column({ type: 'int' })
  ligdeccent!: number;

  @Column({ type: 'int' })
  ligdecagenc!: number;

  @Column({ type: 'varchar', length: 20 })
  denumli!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  decstat!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  decsta1!: string | null;

  // ---------- Staff / vehicle ----------
  @Column({ type: 'int', nullable: true })
  matric!: number | null;

  @Column({ type: 'int', nullable: true })
  matric1!: number | null;

  // Saved substitutions (manual overrides), kept separate from the ORDS values
  // so a re-sync never wipes them.
  @Column({ name: 'sub_matric', type: 'int', nullable: true })
  subMatric!: number | null;

  @Column({ name: 'sub_matric1', type: 'int', nullable: true })
  subMatric1!: number | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  cdmac!: string | null;

  @Column({ type: 'int', nullable: true })
  cd1!: number | null;

  @Column({ type: 'int', nullable: true })
  cd2!: number | null;

  @Column({ type: 'int', nullable: true })
  cd3!: number | null;

  // ---------- Times ('HH:mm') ----------
  @Column({ type: 'varchar', length: 5, nullable: true })
  hdeparte!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  hretoure!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  harralle!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  harrrete!: string | null;

  // ---------- Status / figures ----------
  @Column({ type: 'varchar', length: 1, default: '0' })
  rannul!: string; // '0' | '1'

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 3,
    nullable: true,
    transformer: numericTransformer,
  })
  km!: number | null;

  @Column({ type: 'varchar', nullable: true })
  motifa!: string | null;

  @Column({ type: 'text', nullable: true })
  observ!: string | null;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 3,
    nullable: true,
    transformer: numericTransformer,
  })
  recettesvoy!: number | null;

  @Column({ type: 'int', nullable: true })
  nbrevoy!: number | null;

  @Column({ type: 'int', default: 0 })
  paye!: number;

  @Column({ type: 'int', nullable: true })
  decmotifcha!: number | null;

  @Column({ type: 'int', nullable: true })
  decmotifrea!: number | null;

  // Always null in the sample: confirm the real types on the Oracle side.
  @Column({ type: 'varchar', length: 50, nullable: true })
  plusmoins!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  a!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  r!: string | null;

  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' })
  syncedAt!: Date;
}
