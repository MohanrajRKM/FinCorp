import { Router, Request, Response } from 'express';
import { authMiddleware, requireRole, AuthRequest } from '../middleware';
import * as ToolsService from '../services/tools.service';
import { getDb } from '../db/connection';

const router = Router();

// Middleware to check RBAC for tool calls
function checkToolAccess(toolName: string) {
  return async (req: AuthRequest, res: Response, next: any) => {
    const user = req.user;
    const rbacRules: Record<string, string[]> = {
      'add_customer': ['admin', 'manager', 'officer'],
      'create_loan': ['admin', 'manager', 'officer'],
      'approve_and_disburse_loan': ['admin', 'manager'],
      'record_repayment': ['admin', 'manager', 'officer'],
      'record_partner_contribution': ['admin', 'manager'],
      'record_expense_or_deposit': ['admin', 'manager'],
      'compute_daily_report': ['admin', 'manager', 'viewer', 'officer', 'partner'],
      'notify_partners': ['admin', 'manager'],
    };

    const allowedRoles = rbacRules[toolName] || [];
    if (!allowedRoles.includes(user?.role || '')) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Tool '${toolName}' requires one of: ${allowedRoles.join(', ')}. You have: ${user?.role}`,
      });
    }

    next();
  };
}

// add_customer tool
router.post('/add_customer', authMiddleware, checkToolAccess('add_customer'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, alt_phone, aadhaar_no, address, photo_url } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Missing required fields: name, phone' });
    }

    const result = await ToolsService.addCustomer(
      name,
      phone,
      alt_phone,
      aadhaar_no,
      address,
      photo_url
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// create_loan tool
router.post('/create_loan', authMiddleware, checkToolAccess('create_loan'), async (req: AuthRequest, res: Response) => {
  try {
    const { customer_id, principal_paise, interest_rate_bps, term_days, notes } = req.body;

    if (!customer_id || !principal_paise || interest_rate_bps === undefined || !term_days) {
      return res.status(400).json({ 
        error: 'Missing required fields: customer_id, principal_paise, interest_rate_bps, term_days' 
      });
    }

    const result = await ToolsService.createLoan(
      customer_id,
      principal_paise,
      interest_rate_bps,
      term_days,
      req.user!.id,
      notes
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// approve_and_disburse_loan tool
router.post('/approve_and_disburse_loan', authMiddleware, checkToolAccess('approve_and_disburse_loan'), async (req: AuthRequest, res: Response) => {
  try {
    const { loan_id, disbursed_at_iso, method = 'cash' } = req.body;

    if (!loan_id || !disbursed_at_iso) {
      return res.status(400).json({ 
        error: 'Missing required fields: loan_id, disbursed_at_iso' 
      });
    }

    const result = await ToolsService.approveAndDisburse(
      loan_id,
      disbursed_at_iso,
      req.user!.id,
      method
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// record_repayment tool
router.post('/record_repayment', authMiddleware, checkToolAccess('record_repayment'), async (req: AuthRequest, res: Response) => {
  try {
    const { loan_id, amount_paise, received_at_iso, method } = req.body;

    if (!loan_id || !amount_paise || !received_at_iso || !method) {
      return res.status(400).json({ 
        error: 'Missing required fields: loan_id, amount_paise, received_at_iso, method' 
      });
    }

    const result = await ToolsService.recordRepayment(
      loan_id,
      amount_paise,
      received_at_iso,
      req.user!.id,
      method
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// record_partner_contribution tool
router.post('/record_partner_contribution', authMiddleware, checkToolAccess('record_partner_contribution'), async (req: AuthRequest, res: Response) => {
  try {
    const { partner_id, amount_paise, occurred_at_iso, source, actor_user_id, notes } = req.body;

    if (!partner_id || !amount_paise || !occurred_at_iso || !source) {
      return res.status(400).json({ 
        error: 'Missing required fields: partner_id, amount_paise, occurred_at_iso, source' 
      });
    }

    // RBAC: Partner can only record contributions for themselves
    if (req.user?.role === 'partner' && req.user.partnerId !== partner_id) {
      return res.status(403).json({ 
        error: 'Forbidden', 
        message: 'Partners can only record contributions for themselves' 
      });
    }

    const result = await ToolsService.recordPartnerContribution(
      partner_id,
      amount_paise,
      occurred_at_iso,
      source,
      req.user!.id,
      notes
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// record_expense_or_deposit tool
router.post('/record_expense_or_deposit', authMiddleware, checkToolAccess('record_expense_or_deposit'), async (req: AuthRequest, res: Response) => {
  try {
    const { type, direction, amount_paise, occurred_at_iso, notes } = req.body;

    if (!type || !direction || !amount_paise || !occurred_at_iso) {
      return res.status(400).json({ 
        error: 'Missing required fields: type, direction, amount_paise, occurred_at_iso' 
      });
    }

    const result = await ToolsService.recordExpenseOrDeposit(
      type,
      direction,
      amount_paise,
      occurred_at_iso,
      req.user!.id,
      notes
    );

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// compute_daily_report tool
router.post('/compute_daily_report', authMiddleware, checkToolAccess('compute_daily_report'), async (req: AuthRequest, res: Response) => {
  try {
    const { date_iso, include_details = true } = req.body;

    if (!date_iso) {
      return res.status(400).json({ error: 'Missing required field: date_iso' });
    }

    const result = await ToolsService.computeDailyReport(date_iso);

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// notify_partners tool
router.post('/notify_partners', authMiddleware, checkToolAccess('notify_partners'), async (req: AuthRequest, res: Response) => {
  try {
    const { channel, message, date_iso } = req.body;

    if (!channel || !message || !date_iso) {
      return res.status(400).json({ 
        error: 'Missing required fields: channel, message, date_iso' 
      });
    }

    const result = await ToolsService.notifyPartners(channel, message, date_iso);

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
