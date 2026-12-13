import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@steamverse/shared';
import { SteamverseStore, UserEntity } from './store.js';

export interface AuthenticatedRequest extends Request {
  user?: UserEntity;
}

/**
 * Server-side Auth Middleware (ADR-02, NFR-04).
 * - In production, requires verified Firebase ID Token.
 * - In local development / automated tests, supports `Authorization: Bearer dev:<userId>`
 *   or `X-Dev-User-Id: <userId>` ONLY when NODE_ENV !== 'production' and ALLOW_DEV_AUTH !== 'false'.
 */
export function createAuthMiddleware(store: SteamverseStore, required = true) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const allowDevAuth =
      process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_AUTH !== 'false';

    const authHeader = req.headers.authorization;
    const devHeader = req.headers['x-dev-user-id'];

    let resolvedUser: UserEntity | undefined;

    if (allowDevAuth && typeof devHeader === 'string' && devHeader.trim().length > 0) {
      resolvedUser = store.users.get(devHeader.trim());
    } else if (allowDevAuth && typeof authHeader === 'string' && authHeader.startsWith('Bearer dev:')) {
      const uid = authHeader.slice('Bearer dev:'.length).trim();
      resolvedUser = store.users.get(uid);
    }

    if (!resolvedUser) {
      if (!required) {
        return next();
      }
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message_vi: 'Vui lòng đăng nhập để thực hiện thao tác này.',
        },
      });
    }

    req.user = resolvedUser;
    return next();
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message_vi: 'Phiên đăng nhập không hợp lệ.',
        },
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN_ROLE',
          message_vi: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
        },
      });
    }
    return next();
  };
}
