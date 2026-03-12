import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all partners
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const partners = await db.many('SELECT * FROM partners ORDER BY created_at DESC');
    res.json({ data: partners });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET partner by ID with contribution history
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const partner = await db.oneOrNone('SELECT * FROM partners WHERE id = $1', [req.params.id]);
    if (!partner) {
      return res.status(404).json({ error: 'Partner not found' });
    }

    const contributions = await db.many(
      'SELECT * FROM partner_contributions WHERE partner_id = $1 ORDER BY occurred_at DESC',
      [req.params.id]
    );

    res.json({ data: { ...partner, contributions } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
