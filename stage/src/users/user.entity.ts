import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  username!: string;

  @Column({ type: 'varchar' })
  password!: string; // stores the bcrypt hash, never the plain password

  @Column({ type: 'varchar', length: 20, default: UserRole.USER })
  role!: UserRole;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  // A regular user is always bound to one center/agency. An admin may keep
  // these null to mean "all scopes".
  @Column({ type: 'int', nullable: true })
  deccent!: number | null;

  @Column({ type: 'int', nullable: true })
  decagenc!: number | null;

  @Column({ nullable: true, type: 'text' })
  hashedRefreshToken!: string | null;
}
