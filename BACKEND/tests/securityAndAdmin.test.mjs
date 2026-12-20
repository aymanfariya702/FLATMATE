import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { registerUser } from '../controllers/authController.js';
import { createReport } from '../controllers/reportController.js';
import {
  updateReportByAdmin,
  updateUserAccountStatus,
} from '../controllers/adminController.js';
import { AdminActionLog, Report, User } from '../models/index.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    cookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, options) {
      this.cookies.push({ name, value, options });
      return this;
    },
  };
  return res;
};

test('authorizeRoles rejects non-admin users with 403', () => {
  const middleware = authorizeRoles('admin');
  const req = { user: { role: 'seeker' } };
  const res = createMockRes();
  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
});

test('authorizeRoles allows admin users', () => {
  const middleware = authorizeRoles('admin');
  const req = { user: { role: 'admin' } };
  const res = createMockRes();
  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test('protect rejects requests without token with 401', async () => {
  const req = { cookies: {}, headers: {} };
  const res = createMockRes();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('protect rejects suspended users with 403', async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  process.env.JWT_SECRET = 'test-secret-key';

  const userId = new mongoose.Types.ObjectId().toString();
  const token = jwt.sign({ id: userId, role: 'seeker' }, process.env.JWT_SECRET);

  User.findById = () => ({
    select: async () => ({
      _id: userId,
      role: 'seeker',
      accountStatus: 'suspended',
    }),
  });

  try {
    const req = {
      cookies: {},
      headers: { authorization: `Bearer ${token}` },
    };
    const res = createMockRes();
    let nextCalled = false;

    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.match(res.body.message, /inactive/i);
  } finally {
    process.env.JWT_SECRET = originalSecret;
    User.findById = originalFindById;
  }
});

test('registerUser prevents self-assigning admin role', async () => {
  const req = {
    body: {
      fullName: 'Normal User',
      email: 'user@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      accountType: 'admin',
      isAgeConfirmed: true,
    },
  };
  const res = createMockRes();

  await registerUser(req, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /seeker or owner/i);
});

test('createReport validates description length and rejects self-reporting', async () => {
  const userId = new mongoose.Types.ObjectId().toString();

  // Short description
  const shortReq = {
    user: { _id: userId },
    body: {
      targetType: 'user',
      reportedUser: new mongoose.Types.ObjectId().toString(),
      reason: 'suspicious_profile',
      description: 'too short',
    },
  };
  const shortRes = createMockRes();
  await createReport(shortReq, shortRes, (err) => {
    throw err;
  });
  assert.equal(shortRes.statusCode, 400);

  // Self-report
  const selfReq = {
    user: { _id: userId },
    body: {
      targetType: 'user',
      reportedUser: userId,
      reason: 'suspicious_profile',
      description: 'Trying to report my own account for testing.',
    },
  };
  const selfRes = createMockRes();
  await createReport(selfReq, selfRes, (err) => {
    throw err;
  });
  assert.equal(selfRes.statusCode, 400);
  assert.match(selfRes.body.message, /own account/i);
});

test('createReport blocks duplicate active reports (409) and creates pending report without auto-ban', async () => {
  const originalFindById = User.findById;
  const originalFindOne = Report.findOne;
  const originalCreate = Report.create;

  const reporterId = new mongoose.Types.ObjectId();
  const targetUserId = new mongoose.Types.ObjectId().toString();

  User.findById = () => ({
    select: async () => ({ _id: targetUserId }),
  });

  try {
    // 1. Duplicate active report -> 409
    Report.findOne = async () => ({ _id: new mongoose.Types.ObjectId() });
    const dupRes = createMockRes();
    await createReport(
      {
        user: { _id: reporterId },
        body: {
          targetType: 'user',
          reportedUser: targetUserId,
          reason: 'scam_or_fraud',
          description: 'Asking for advance deposit before showing the flat.',
        },
      },
      dupRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(dupRes.statusCode, 409);

    // 2. Fresh report -> 201 pending
    Report.findOne = async () => null;
    Report.create = async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
      createdAt: new Date(),
    });
    const okRes = createMockRes();
    await createReport(
      {
        user: { _id: reporterId },
        body: {
          targetType: 'user',
          reportedUser: targetUserId,
          reason: 'scam_or_fraud',
          description: 'Asking for advance deposit before showing the flat.',
          supportingEvidence: 'WhatsApp chat screenshot reference #12',
        },
      },
      okRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.report.status, 'pending');
  } finally {
    User.findById = originalFindById;
    Report.findOne = originalFindOne;
    Report.create = originalCreate;
  }
});

test('updateUserAccountStatus blocks self-suspension and admin-suspension, and logs valid suspension', async () => {
  const originalFindById = User.findById;
  const originalLogCreate = AdminActionLog.create;

  const adminId = new mongoose.Types.ObjectId();
  const otherAdminId = new mongoose.Types.ObjectId().toString();
  const seekerId = new mongoose.Types.ObjectId().toString();

  try {
    // Self-suspension blocked
    const selfRes = createMockRes();
    await updateUserAccountStatus(
      {
        params: { id: adminId.toString() },
        body: { accountStatus: 'suspended' },
        user: { _id: adminId },
      },
      selfRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(selfRes.statusCode, 400);

    // Suspending another admin blocked
    User.findById = () => ({
      select: async () => ({
        _id: otherAdminId,
        role: 'admin',
        accountStatus: 'active',
      }),
    });
    const otherAdminRes = createMockRes();
    await updateUserAccountStatus(
      {
        params: { id: otherAdminId },
        body: { accountStatus: 'suspended' },
        user: { _id: adminId },
      },
      otherAdminRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(otherAdminRes.statusCode, 403);

    // Valid seeker suspension logs audit action
    let loggedAction = null;
    User.findById = () => ({
      select: async () => ({
        _id: seekerId,
        email: 'seeker@example.com',
        role: 'seeker',
        accountStatus: 'active',
        async save() {
          return this;
        },
      }),
    });
    AdminActionLog.create = async (entry) => {
      loggedAction = entry;
      return entry;
    };

    const okRes = createMockRes();
    await updateUserAccountStatus(
      {
        params: { id: seekerId },
        body: { accountStatus: 'suspended', reason: 'Confirmed scam' },
        user: { _id: adminId },
      },
      okRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.user.accountStatus, 'suspended');
    assert.equal(loggedAction.action, 'USER_SUSPENDED');
  } finally {
    User.findById = originalFindById;
    AdminActionLog.create = originalLogCreate;
  }
});

test('updateReportByAdmin rejects invalid status and records audit log on valid update', async () => {
  const originalFindById = Report.findById;
  const originalLogCreate = AdminActionLog.create;

  const adminId = new mongoose.Types.ObjectId();
  const reportId = new mongoose.Types.ObjectId().toString();

  try {
    const badRes = createMockRes();
    await updateReportByAdmin(
      {
        params: { id: reportId },
        body: { status: 'auto_banned' },
        user: { _id: adminId },
      },
      badRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(badRes.statusCode, 400);

    let loggedAction = null;
    const mockReportDoc = {
      _id: reportId,
      targetType: 'property',
      reason: 'misleading_listing',
      status: 'pending',
      internalNotes: '',
      adminResponse: '',
      async save() {
        return this;
      },
    };
    let callCount = 0;
    Report.findById = () => {
      callCount += 1;
      if (callCount === 1) return Promise.resolve(mockReportDoc);
      return {
        populate: () => ({
          populate: () => ({
            populate: () => ({
              populate: async () => mockReportDoc,
            }),
          }),
        }),
      };
    };
    AdminActionLog.create = async (entry) => {
      loggedAction = entry;
      return entry;
    };

    const okRes = createMockRes();
    await updateReportByAdmin(
      {
        params: { id: reportId },
        body: {
          status: 'under_review',
          internalNotes: 'Contacted owner for verification.',
        },
        user: { _id: adminId },
      },
      okRes,
      (err) => {
        throw err;
      }
    );

    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.report.status, 'under_review');
    assert.equal(loggedAction.action, 'REPORT_UPDATED');
  } finally {
    Report.findById = originalFindById;
    AdminActionLog.create = originalLogCreate;
  }
});
