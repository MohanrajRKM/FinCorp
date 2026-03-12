import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all audit logs
router.get('/audit', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const logs = await db.many(
      'SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100'
    );
    res.json({ data: logs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
