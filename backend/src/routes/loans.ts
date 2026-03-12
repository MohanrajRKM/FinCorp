import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all loans
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const loans = await db.many(
      `SELECT l.*, c.name as customer_name FROM loans l
       JOIN customers c ON l.customer_id = c.id
       ORDER BY l.created_at DESC LIMIT 100`
    );
    res.json({ data: loans });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET loan by ID
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const loan = await db.oneOrNone(
      `SELECT l.*, c.name as customer_name FROM loans l
       JOIN customers c ON l.customer_id = c.id
       WHERE l.id = $1`,
      [req.params.id]
    );
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found' });
    }
    res.json({ data: loan });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
