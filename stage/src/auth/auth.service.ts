import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(username: string, password: string): Promise<User> {
    const user = await this.usersService.findByUsername(username);
    if (!user || user.isActive === false)
      throw new UnauthorizedException('Invalid credentials');

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches)
      throw new UnauthorizedException('Invalid credentials');

    return user;
  }

  async login(user: User) {
    const tokens = await this.generateTokens(
      user.id,
      user.username,
      user.role,
    );
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return {
      user: {
        id: user.id,
        username: user.username,
        deccent: user.deccent,
        decagenc: user.decagenc,
        role: user.role,
      },
      ...tokens,
    };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersService.findById(userId);
    if (!user || user.isActive === false || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Access denied');
    }

    const matches = await bcrypt.compare(refreshToken, user.hashedRefreshToken);
    if (!matches) throw new UnauthorizedException('Access denied');

    const tokens = await this.generateTokens(
      user.id,
      user.username,
      user.role,
    );
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }

  async logout(userId: string) {
    await this.usersService.setHashedRefreshToken(userId, null);
  }

  private async generateTokens(
    userId: string,
    username: string,
    role?: string,
  ) {
    const payload = { sub: userId, username, role };

    // Cast to bypass a known @nestjs/jwt typing quirk where signAsync's
    // overloads don't resolve cleanly for object payloads. Behavior at
    // runtime is unaffected — this only changes what TypeScript sees.
    const signAsync = this.jwtService.signAsync.bind(this.jwtService) as (
      payload: object,
      options?: Record<string, any>,
    ) => Promise<string>;

    const accessToken = await signAsync(payload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES'),
    });

    const refreshToken = await signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES'),
    });

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(userId: string, refreshToken: string) {
    const hashed = await bcrypt.hash(refreshToken, 10);
    await this.usersService.setHashedRefreshToken(userId, hashed);
  }
}
