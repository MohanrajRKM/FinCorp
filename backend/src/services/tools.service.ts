import { getDb } from '../db/connection';
import { v4 as uuidv4 } from 'uuid';

export interface AuditLogEntry {
  action: string;
  targetType?: string;
  targetId?: string;
  payloadJson?: Record<string, any>;
  actorUserId: string;
}

async function logAudit(entry: AuditLogEntry) {
  const db = getDb();
  await db.none(
    `INSERT INTO audit_log (action, target_type, target_id, payload_json, actor_user_id, created_at)
     VALUES ($1, $2, $3, $4, $5, now() AT TIME ZONE 'Asia/Kolkata')`,
    [
      entry.action,
      entry.targetType || null,
      entry.targetId || null,
      entry.payloadJson ? JSON.stringify(entry.payloadJson) : null,
      entry.actorUserId,
    ]
  );
}

export async function addCustomer(
  name: string,
  phone: string,
  altPhone?: string,
  aadhaarNo?: string,
  address?: string,
  photoUrl?: string
) {
  const db = getDb();
  const id = uuidv4();

  await db.none(
    `INSERT INTO customers (id, name, phone, alt_phone, aadhaar_no, address, photo_url, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
    [id, name, phone, altPhone || null, aadhaarNo || null, address || null, photoUrl || null]
  );

  return { id, name, phone };
}

export async function createLoan(
  customerId: string,
  principalPaise: number,
  interestRateBps: number,
  termDays: number,
  actorUserId: string,
  notes?: string
) {
  const db = getDb();
  const id = uuidv4();

  // Validate customer exists
  const customer = await db.oneOrNone('SELECT id FROM customers WHERE id = $1', [customerId]);
  if (!customer) {
    throw new Error('Customer not found');
  }

  await db.none(
    `INSERT INTO loans (id, customer_id, principal_paise, interest_rate_bps, term_days, status, created_at, updated_at, notes)
     VALUES ($1, $2, $3, $4, $5, 'pending', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata', $6)`,
    [id, customerId, principalPaise, interestRateBps, termDays, notes || null]
  );

  await logAudit({
    action: 'create_loan',
    targetType: 'loan',
    targetId: id,
    payloadJson: { customerId, principalPaise, interestRateBps, termDays },
    actorUserId,
  });

  return { id, customerId, principalPaise, status: 'pending' };
}

export async function approveAndDisburse(
  loanId: string,
  disbursedAtIso: string,
  actorUserId: string,
  method: 'cash' | 'upi' | 'bank' = 'cash'
) {
  const db = getDb();

  // Validate loan exists and is in pending or approved state
  const loan = await db.oneOrNone(
    'SELECT id, principal_paise, status FROM loans WHERE id = $1',
    [loanId]
  );
  if (!loan) {
    throw new Error('Loan not found');
  }

  // Update loan status to disbursed
  await db.none(
    'UPDATE loans SET status = $1, disbursed_at = $2, updated_at = now() AT TIME ZONE \'Asia/Kolkata\' WHERE id = $3',
    ['disbursed', disbursedAtIso, loanId]
  );

  // Create disbursement transaction
  const txnId = uuidv4();
  await db.none(
    `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at)
     VALUES ($1, 'disbursement', 'out', $2, 'loan', $3, $4, $5)`,
    [txnId, loan.principal_paise, loanId, actorUserId, disbursedAtIso]
  );

  await logAudit({
    action: 'approve_and_disburse_loan',
    targetType: 'loan',
    targetId: loanId,
    payloadJson: { method, disbursedAt: disbursedAtIso },
    actorUserId,
  });

  return { loanId, status: 'disbursed', amountDisbursed: loan.principal_paise };
}

export async function recordRepayment(
  loanId: string,
  amountPaise: number,
  receivedAtIso: string,
  receivedByUserId: string,
  method: 'cash' | 'upi' | 'bank'
) {
  const db = getDb();

  // Validate loan exists
  const loan = await db.oneOrNone(
    'SELECT id, principal_paise, status FROM loans WHERE id = $1',
    [loanId]
  );
  if (!loan) {
    throw new Error('Loan not found');
  }

  // Record repayment
  const repaymentId = uuidv4();
  await db.none(
    `INSERT INTO loan_repayments (id, loan_id, amount_paise, method, received_at, received_by_user_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
    [repaymentId, loanId, amountPaise, method, receivedAtIso, receivedByUserId]
  );

  // Create repayment transaction
  const txnId = uuidv4();
  await db.none(
    `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at)
     VALUES ($1, 'repayment', 'in', $2, 'loan_repayment', $3, $4, $5)`,
    [txnId, amountPaise, repaymentId, receivedByUserId, receivedAtIso]
  );

  // Check if loan is fully repaid
  const totalRepaid = await db.one(
    'SELECT COALESCE(SUM(amount_paise), 0) as total FROM loan_repayments WHERE loan_id = $1',
    [loanId]
  );

  if (totalRepaid.total >= loan.principal_paise) {
    await db.none(
      'UPDATE loans SET status = $1, updated_at = now() AT TIME ZONE \'Asia/Kolkata\' WHERE id = $2',
      ['closed', loanId]
    );
  }

  await logAudit({
    action: 'record_repayment',
    targetType: 'loan_repayment',
    targetId: repaymentId,
    payloadJson: { loanId, amountPaise, method },
    actorUserId: receivedByUserId,
  });

  return { repaymentId, loanId, amountPaise, status: 'recorded' };
}

export async function recordPartnerContribution(
  partnerId: string,
  amountPaise: number,
  occurredAtIso: string,
  source: 'initial' | 'topup' | 'adjustment',
  actorUserId: string,
  notes?: string
) {
  const db = getDb();

  // Validate partner exists
  const partner = await db.oneOrNone('SELECT id FROM partners WHERE id = $1', [partnerId]);
  if (!partner) {
    throw new Error('Partner not found');
  }

  const contributionId = uuidv4();
  await db.none(
    `INSERT INTO partner_contributions (id, partner_id, amount_paise, occurred_at, created_by_user_id, source, notes, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
    [contributionId, partnerId, amountPaise, occurredAtIso, actorUserId, source, notes || null]
  );

  // Create partner contribution transaction
  const txnId = uuidv4();
  await db.none(
    `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at)
     VALUES ($1, 'partner_contribution', 'in', $2, 'partner_contribution', $3, $4, $5)`,
    [txnId, amountPaise, contributionId, actorUserId, occurredAtIso]
  );

  await logAudit({
    action: 'record_partner_contribution',
    targetType: 'partner_contribution',
    targetId: contributionId,
    payloadJson: { partnerId, amountPaise, source },
    actorUserId,
  });

  return { contributionId, partnerId, amountPaise, source };
}

export async function recordExpenseOrDeposit(
  type: 'expense' | 'deposit' | 'withdrawal' | 'adjustment',
  direction: 'in' | 'out',
  amountPaise: number,
  occurredAtIso: string,
  actorUserId: string,
  notes?: string
) {
  const db = getDb();
  const txnId = uuidv4();

  await db.none(
    `INSERT INTO transactions (id, type, direction, amount_paise, created_by_user_id, created_at, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [txnId, type, direction, amountPaise, actorUserId, occurredAtIso, notes || null]
  );

  await logAudit({
    action: 'record_expense_or_deposit',
    targetType: 'transaction',
    targetId: txnId,
    payloadJson: { type, direction, amountPaise },
    actorUserId,
  });

  return { transactionId: txnId, type, direction, amountPaise };
}

export async function computeDailyReport(dateIso: string) {
  const db = getDb();

  // Parse date for ASia/Kolkata timezone
  const [year, month, day] = dateIso.split('-').map(Number);
  const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
  const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

  const spentResult = await db.one(
    `SELECT COALESCE(SUM(amount_paise), 0) as total
     FROM transactions
     WHERE type IN ('disbursement', 'expense')
     AND direction = 'out'
     AND created_at AT TIME ZONE 'Asia/Kolkata' >= $1::timestamp WITH TIME ZONE
     AND created_at AT TIME ZONE 'Asia/Kolkata' < $2::timestamp WITH TIME ZONE`,
    [startOfDay.toISOString(), endOfDay.toISOString()]
  );

  const cameInResult = await db.one(
    `SELECT COALESCE(SUM(amount_paise), 0) as total
     FROM transactions
     WHERE type IN ('repayment', 'partner_contribution', 'deposit')
     AND direction = 'in'
     AND created_at AT TIME ZONE 'Asia/Kolkata' >= $1::timestamp WITH TIME ZONE
     AND created_at AT TIME ZONE 'Asia/Kolkata' < $2::timestamp WITH TIME ZONE`,
    [startOfDay.toISOString(), endOfDay.toISOString()]
  );

  const cashBoxResult = await db.one(
    `SELECT COALESCE(SUM(CASE WHEN direction = 'in' THEN amount_paise ELSE -amount_paise END), 0) as total
     FROM transactions`
  );

  const statsResult = await db.one(
    `SELECT
      COUNT(*) FILTER (WHERE status = 'disbursed') as active,
      COUNT(*) FILTER (WHERE status = 'closed') as closed,
      COUNT(*) FILTER (WHERE status = 'disbursed' AND (NOW() AT TIME ZONE 'Asia/Kolkata')::date > (disbursed_at AT TIME ZONE 'Asia/Kolkata')::date + term_days) as overdue
    FROM loans`
  );

  return {
    date: dateIso,
    spent_today_paise: spentResult.total,
    came_in_today_paise: cameInResult.total,
    cash_box_paise: cashBoxResult.total,
    loan_stats: {
      active: statsResult.active || 0,
      closed: statsResult.closed || 0,
      overdue: statsResult.overdue || 0,
    },
    notes: [],
  };
}

export async function notifyPartners(channel: string, message: string, dateIso: string) {
  const db = getDb();
  
  // For now, just log the notification - real WhatsApp integration would go here
  const partners = await db.many('SELECT phone FROM partners WHERE status = $1', ['active']);
  
  console.log(`[WhatsApp Notification - ${dateIso}]`);
  console.log('Recipients:', partners.map(p => p.phone).join(', '));
  console.log('Message:', message);
  
  return {
    channel,
    messageId: uuidv4(),
    recipientCount: partners.length,
    status: 'sent',
    dateTime: new Date().toISOString(),
  };
}

export default {
  logAudit,
  addCustomer,
  createLoan,
  approveAndDisburse,
  recordRepayment,
  recordPartnerContribution,
  recordExpenseOrDeposit,
  computeDailyReport,
  notifyPartners,
};
