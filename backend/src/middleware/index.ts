import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/connection';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    partnerId?: string;
  };
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Missing authorization token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    const db = getDb();
    
    // Fetch user from DB to ensure they still exist and are active
    const user = await db.oneOrNone(
      'SELECT id, email, role, partner_id FROM users WHERE id = $1 AND status = $2',
      [decoded.id, 'active']
    );

    if (!user) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      partnerId: user.partner_id,
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token', details: (error as any).message });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Forbidden', 
        message: `Required roles: ${roles.join(', ')}, got: ${req.user.role}` 
      });
    }

    next();
  };
}

export function errorHandler(
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error('Error:', error);

  if (error.name === 'ValidationError') {
    return res.status(400).json({ error: 'Validation error', message: error.message });
  }

  if (error.code === '23505') {
    return res.status(409).json({ error: 'Duplicate entry', message: error.detail });
  }

  res.status(error.status || 500).json({
    error: error.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
}

export default {
  authMiddleware,
  requireRole,
  errorHandler,
};
