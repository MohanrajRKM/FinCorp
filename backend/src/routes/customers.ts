import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware';
import { getDb } from '../db/connection';

const router = Router();

// GET all customers
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const customers = await db.many('SELECT * FROM customers ORDER BY created_at DESC LIMIT 100');
    res.json({ data: customers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET customer by ID
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const db = getDb();
    const customer = await db.oneOrNone('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json({ data: customer });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
