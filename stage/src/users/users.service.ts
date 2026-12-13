import {
  Injectable,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.bootstrapAdmin();
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.findByUsername(dto.username);
    if (existing) {
      throw new ConflictException('This username is already taken');
    }

    const role = dto.role ?? UserRole.USER;
    this.assertScope(role, dto.deccent ?? null, dto.decagenc ?? null);

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = this.usersRepository.create({
      username: dto.username,
      password: hashedPassword,
      role,
      isActive: true,
      deccent: dto.deccent ?? null,
      decagenc: dto.decagenc ?? null,
    });

    return this.usersRepository.save(user);
  }

  /**
   * Create a user from an already hashed password (used when an admin approves
   * an account creation request — the hash was produced at request time).
   */
  async createFromPasswordHash(
    username: string,
    passwordHash: string,
    deccent: number | null,
    decagenc: number | null,
    role: UserRole = UserRole.USER,
  ): Promise<User> {
    const existing = await this.findByUsername(username);
    if (existing) {
      throw new ConflictException('This username is already taken');
    }

    this.assertScope(role, deccent, decagenc);

    const user = this.usersRepository.create({
      username,
      password: passwordHash,
      role,
      isActive: true,
      deccent,
      decagenc,
    });

    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ order: { username: 'ASC' } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { username } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setHashedRefreshToken(
    userId: string,
    hashedRefreshToken: string | null,
  ): Promise<void> {
    await this.usersRepository.update(userId, { hashedRefreshToken });
  }

  async updateByAdmin(
    userId: string,
    dto: AdminUpdateUserDto,
    actorId: string,
  ): Promise<User> {
    const user = await this.findById(userId);

    const nextRole = dto.role ?? user.role;
    const nextActive = dto.isActive ?? user.isActive;
    const nextCent = dto.deccent !== undefined ? dto.deccent : user.deccent;
    const nextAgenc =
      dto.decagenc !== undefined ? dto.decagenc : user.decagenc;

    if (userId === actorId) {
      if (user.role === UserRole.ADMIN && nextRole !== UserRole.ADMIN) {
        throw new BadRequestException('You cannot remove your own admin role');
      }
      if (!nextActive) {
        throw new BadRequestException('You cannot deactivate your own account');
      }
    }

    if (
      user.role === UserRole.ADMIN &&
      user.isActive &&
      (nextRole !== UserRole.ADMIN || !nextActive)
    ) {
      const activeAdmins = await this.usersRepository.count({
        where: { role: UserRole.ADMIN, isActive: true },
      });
      if (activeAdmins <= 1) {
        throw new BadRequestException(
          'Cannot deactivate or demote the last active admin',
        );
      }
    }

    this.assertScope(nextRole, nextCent, nextAgenc);

    user.role = nextRole;
    user.isActive = nextActive;
    user.deccent = nextCent;
    user.decagenc = nextAgenc;
    if (!nextActive) {
      user.hashedRefreshToken = null;
    }

    return this.usersRepository.save(user);
  }

  /** Apply an approved center/agency change. */
  async updateScope(
    userId: string,
    deccent: number,
    decagenc: number,
  ): Promise<User> {
    const user = await this.findById(userId);
    this.assertScope(user.role, deccent, decagenc);
    user.deccent = deccent;
    user.decagenc = decagenc;
    return this.usersRepository.save(user);
  }

  async resetPassword(
    userId: string,
    dto: ResetPasswordDto,
  ): Promise<User> {
    const user = await this.findById(userId);
    user.password = await bcrypt.hash(dto.newPassword, 10);
    user.hashedRefreshToken = null;
    return this.usersRepository.save(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<User> {
    const user = await this.findById(userId);
    const matches = await bcrypt.compare(dto.currentPassword, user.password);
    if (!matches) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    user.password = hashedPassword;
    return this.usersRepository.save(user);
  }

  private assertScope(
    role: UserRole,
    deccent: number | null,
    decagenc: number | null,
  ): void {
    if (role !== UserRole.ADMIN && (deccent == null || decagenc == null)) {
      throw new BadRequestException(
        'A center and an agency are required for a regular user',
      );
    }
  }

  private async bootstrapAdmin(): Promise<void> {
    const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
    if (!password) return;

    try {
      const existing = await this.usersRepository.findOne({
        where: { username: 'admin' },
      });
      if (existing) return;

      const admin = this.usersRepository.create({
        username: 'admin',
        password: await bcrypt.hash(password, 10),
        role: UserRole.ADMIN,
        isActive: true,
        deccent: null,
        decagenc: null,
      });
      await this.usersRepository.save(admin);
      this.logger.log('Compte administrateur "admin" créé.');
    } catch (err) {
      this.logger.error('Impossible de créer le compte admin', err as Error);
    }
  }
}
