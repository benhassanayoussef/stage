import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  // Reload the user on every request so a role change or a deactivation is
  // applied immediately instead of waiting for the access token to expire.
  async validate(payload: { sub: string }) {
    const user = await this.usersService
      .findById(payload.sub)
      .catch(() => null);
    if (!user || user.isActive === false) {
      throw new UnauthorizedException();
    }
    return {
      sub: user.id,
      username: user.username,
      role: user.role,
      deccent: user.deccent,
      decagenc: user.decagenc,
    };
  }
}
