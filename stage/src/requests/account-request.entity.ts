import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum RequestType {
  ACCOUNT_CREATE = 'account_create',
  SCOPE_CHANGE = 'scope_change',
}

export enum RequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity('account_requests')
export class AccountRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 20 })
  type!: RequestType;

  /** Username requested (account creation) or of the requester (scope change). */
  @Column({ type: 'varchar', length: 30 })
  username!: string;

  /** Only used by account creation requests. Cleared on review. */
  @Column({ name: 'password_hash', nullable: true, type: 'text' })
  passwordHash!: string | null;

  /** Only used by scope change requests. */
  @Column({ name: 'user_id', nullable: true, type: 'uuid' })
  userId!: string | null;

  @Column({ name: 'current_deccent', nullable: true, type: 'int' })
  currentDeccent!: number | null;

  @Column({ name: 'current_decagenc', nullable: true, type: 'int' })
  currentDecagenc!: number | null;

  @Column({ name: 'requested_deccent', nullable: true, type: 'int' })
  requestedDeccent!: number | null;

  @Column({ name: 'requested_decagenc', nullable: true, type: 'int' })
  requestedDecagenc!: number | null;

  @Column({ type: 'varchar', length: 20, default: RequestStatus.PENDING })
  status!: RequestStatus;

  @Column({ name: 'reviewed_by', nullable: true, type: 'uuid' })
  reviewedBy!: string | null;

  @Column({ name: 'reviewed_at', nullable: true, type: 'timestamp' })
  reviewedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  reason!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
