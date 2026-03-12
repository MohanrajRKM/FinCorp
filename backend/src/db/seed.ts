import { getDb, initDb } from './connection';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';

async function seedDatabase() {
  try {
    const db = await initDb();

    console.log('Seeding database...');

    // Create 10 partners
    const partnerIds: string[] = [];
    const partnerValues = [
      ['Partner A', '9876543210', 'partnera@cofinance.local', 0.10],
      ['Partner B', '9876543211', 'partnerb@cofinance.local', 0.10],
      ['Partner C', '9876543212', 'partnerc@cofinance.local', 0.10],
      ['Partner D', '9876543213', 'partnerd@cofinance.local', 0.10],
      ['Partner E', '9876543214', 'partnere@cofinance.local', 0.10],
      ['Partner F', '9876543215', 'partnerf@cofinance.local', 0.10],
      ['Partner G', '9876543216', 'partnerg@cofinance.local', 0.10],
      ['Partner H', '9876543217', 'partnerh@cofinance.local', 0.10],
      ['Partner I', '9876543218', 'partneri@cofinance.local', 0.10],
      ['Partner J', '9876543219', 'partnerj@cofinance.local', 0.10],
    ];

    for (const [name, phone, email, shareRatio] of partnerValues) {
      const id = uuidv4();
      partnerIds.push(id);
      await db.none(
        `INSERT INTO partners (id, name, phone, email, share_ratio, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'active', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [id, name, phone, email, shareRatio]
      );
    }

    console.log('✓ Created 10 partners');

    // Create admin and manager users
    const adminId = uuidv4();
    const managerIds: string[] = [];
    const officerId = uuidv4();

    const passwordHash = await bcrypt.hash('demo_password_123', 10);

    // Admin user
    await db.none(
      `INSERT INTO users (id, name, email, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'admin', 'active', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
      [adminId, 'Admin User', 'admin@cofinance.local', passwordHash]
    );

    // Manager users (2)
    for (let i = 0; i < 2; i++) {
      const id = uuidv4();
      managerIds.push(id);
      await db.none(
        `INSERT INTO users (id, name, email, password_hash, role, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'manager', 'active', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [id, `Manager ${i + 1}`, `manager${i + 1}@cofinance.local`, passwordHash]
      );
    }

    // Officer user
    await db.none(
      `INSERT INTO users (id, name, email, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'officer', 'active', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
      [officerId, 'Officer User', 'officer@cofinance.local', passwordHash]
    );

    // Partner users (for each partner)
    for (let i = 0; i < partnerIds.length; i++) {
      const userId = uuidv4();
      await db.none(
        `INSERT INTO users (id, name, email, password_hash, role, partner_id, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'partner', $5, 'active', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [userId, `Partner ${String.fromCharCode(65 + i)} User`, `user${i}@cofinance.local`, passwordHash, partnerIds[i]]
      );
    }

    console.log('✓ Created users (1 admin, 2 managers, 1 officer, 10 partner users)');

    // Record initial contributions (₹2,00,000 each = 2,00,00,000 paise)
    const managerId = managerIds[0];
    const initialCapitalPaise = 20000000; // ₹2,00,000

    for (const partnerId of partnerIds) {
      const contributionId = uuidv4();
      const txnId = uuidv4();
      const occurredAt = new Date('2026-03-01T10:00:00+05:30').toISOString();

      await db.none(
        `INSERT INTO partner_contributions (id, partner_id, amount_paise, occurred_at, created_by_user_id, source, notes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'initial', 'Initial capital contribution', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [contributionId, partnerId, initialCapitalPaise, occurredAt, managerId]
      );

      await db.none(
        `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at, notes)
         VALUES ($1, 'partner_contribution', 'in', $2, 'partner_contribution', $3, $4, $5, 'Initial capital')`,
        [txnId, initialCapitalPaise, contributionId, managerId, occurredAt]
      );
    }

    console.log('✓ Recorded initial contributions (₹2,00,000 each from 10 partners = ₹20,00,000 total)');

    // Create sample customers
    const customerIds: string[] = [];
    const customerData = [
      ['Rajesh Kumar', '9123456789'],
      ['Priya Sharma', '9123456790'],
      ['Arun Singh', '9123456791'],
      ['Meera Patel', '9123456792'],
      ['Vikram Gupta', '9123456793'],
      ['Anjali Nair', '9123456794'],
      ['Sanjay Desai', '9123456795'],
      ['Sneha Reddy', '9123456796'],
    ];

    for (const [name, phone] of customerData) {
      const id = uuidv4();
      customerIds.push(id);
      await db.none(
        `INSERT INTO customers (id, name, phone, created_at, updated_at)
         VALUES ($1, $2, $3, now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [id, name, phone]
      );
    }

    console.log('✓ Created 8 sample customers');

    // Create sample loans
    const loanIds: string[] = [];
    const loanData = [
      [0, 500000, 1200, 90], // Customer 1, ₹5000, 12% interest, 90 days
      [1, 1000000, 1200, 90],
      [2, 750000, 1500, 120],
      [3, 200000, 1000, 60],
      [4, 300000, 1200, 90],
      [5, 150000, 1000, 60],
    ];

    for (const [customerIdx, principal, interestBps, termDays] of loanData) {
      const id = uuidv4();
      loanIds.push(id);
      await db.none(
        `INSERT INTO loans (id, customer_id, principal_paise, interest_rate_bps, term_days, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'pending', now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [id, customerIds[customerIdx], principal, interestBps, termDays]
      );
    }

    console.log('✓ Created 6 sample loans (pending)');

    // Disburse first 3 loans
    const disbursedDate = new Date('2026-03-10T14:00:00+05:30').toISOString();
    for (let i = 0; i < 3; i++) {
      const loanId = loanIds[i];
      const loan = await db.one('SELECT principal_paise FROM loans WHERE id = $1', [loanId]);
      const txnId = uuidv4();

      await db.none(
        'UPDATE loans SET status = $1, disbursed_at = $2, updated_at = now() AT TIME ZONE \'Asia/Kolkata\' WHERE id = $3',
        ['disbursed', disbursedDate, loanId]
      );

      await db.none(
        `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at)
         VALUES ($1, 'disbursement', 'out', $2, 'loan', $3, $4, $5)`,
        [txnId, loan.principal_paise, loanId, managerId, disbursedDate]
      );
    }

    console.log('✓ Disbursed 3 sample loans');

    // Record some repayments
    const repaymentDate = new Date('2026-03-12T16:30:00+05:30').toISOString();
    for (let i = 0; i < 2; i++) {
      const loanId = loanIds[i];
      const repaymentAmount = 25000; // ₹250 (50% of first loan)
      const repaymentId = uuidv4();
      const txnId = uuidv4();

      await db.none(
        `INSERT INTO loan_repayments (id, loan_id, amount_paise, method, received_at, received_by_user_id, created_at, updated_at)
         VALUES ($1, $2, $3, 'upi', $4, $5, now() AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata')`,
        [repaymentId, loanId, repaymentAmount, repaymentDate, officerId]
      );

      await db.none(
        `INSERT INTO transactions (id, type, direction, amount_paise, reference_type, reference_id, created_by_user_id, created_at)
         VALUES ($1, 'repayment', 'in', $2, 'loan_repayment', $3, $4, $5)`,
        [txnId, repaymentAmount, repaymentId, officerId, repaymentDate]
      );
    }

    console.log('✓ Recorded sample repayments');

    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  Database Seeding Complete ✓                  ║
║                                                                ║
║  Partners: 10                                                  ║
║  Users: 14 (1 admin, 2 managers, 1 officer, 10 partners)      ║
║  Customers: 8                                                  ║
║  Loans: 6 (3 disbursed, 3 pending)                            ║
║  Loan Repayments: 2                                            ║
║  Initial Capital: ₹20,00,000 (₹2,00,000 per partner)          ║
║                                                                ║
║  Demo Credentials:                                             ║
║  - Admin: admin@cofinance.local / demo_password_123            ║
║  - Manager: manager1@cofinance.local / demo_password_123       ║
║  - Officer: officer@cofinance.local / demo_password_123        ║
║  - Partner: user0@cofinance.local / demo_password_123          ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
    `);

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
