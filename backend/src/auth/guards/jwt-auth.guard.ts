import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { isAllowedOrigin } from '../../config/security-config';

const SESSION_COOKIE = 'portal_session';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

type JwtPayload = {
  sub: number;
  email: string;
  role: 'ADMIN' | 'USER';
};

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const bearer = authorization?.match(/^Bearer ([^\s]+)$/i);
    const cookieToken = authorization ? undefined : request.headers.cookie
      ?.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`))?.[1];
    const token = bearer?.[1] ?? cookieToken;

    if (!token) {
      throw new UnauthorizedException('Требуется авторизация');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        algorithms: ['HS256'],
        issuer: 'school-portal',
        audience: 'school-portal-api',
      });
    } catch {
      throw new UnauthorizedException('Недействительный или просроченный токен');
    }

    if (
      !Number.isSafeInteger(payload.sub) ||
      payload.sub <= 0 ||
      typeof payload.email !== 'string' ||
      !['ADMIN', 'USER'].includes(payload.role)
    ) {
      throw new UnauthorizedException('Недействительный или просроченный токен');
    }

    if (
      cookieToken &&
      MUTATING_METHODS.has(request.method) &&
      (!request.headers.origin || !isAllowedOrigin(request.headers.origin))
    ) {
      throw new ForbiddenException('Недопустимый источник запроса');
    }

    request.user = payload;
    return true;
  }
}
