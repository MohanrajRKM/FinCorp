import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all repayments
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const repayments = await db.many(
      `SELECT lr.*, c.name as customer_name FROM loan_repayments lr
       JOIN loans l ON lr.loan_id = l.id
       JOIN customers c ON l.customer_id = c.id
       ORDER BY lr.received_at DESC LIMIT 100`
    );
    res.json({ data: repayments });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
