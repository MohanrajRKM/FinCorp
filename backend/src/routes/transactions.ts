import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all transactions
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const transactions = await db.many(
      'SELECT * FROM transactions ORDER BY created_at DESC LIMIT 200'
    );
    res.json({ data: transactions });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET cash box summary
router.get('/summary/cashbox', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const result = await db.one(
      `SELECT COALESCE(SUM(CASE WHEN direction = 'in' THEN amount_paise ELSE -amount_paise END), 0) as cash_box_paise
       FROM transactions`
    );
    res.json({ data: result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
