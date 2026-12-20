/**
 * End-to-end verification script for flatmate matching, connection requests,
 * real-time/persistent messaging between two separate user accounts,
 * authorization isolation (3rd user cannot read private chat), and reporting.
 *
 * Usage (with backend server and MongoDB running):
 *   node scripts/verifyFlatmatesAndChat.mjs
 */
import assert from 'node:assert/strict';

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api';
const stamp = Date.now();

const extractCookie = (response) => {
  const setCookies = response.headers.getSetCookie?.() || [];
  return setCookies.map((c) => c.split(';')[0]).join('; ');
};

async function createAndCompleteUser(label, profileOverrides = {}) {
  const email = `mateflat.${label}.${stamp}@example.com`;
  const password = 'StrongPassword123';

  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: `User ${label}`,
      email,
      password,
      confirmPassword: password,
      accountType: 'seeker',
      isAgeConfirmed: true,
    }),
  });
  const regData = await regRes.json();
  assert.equal(regRes.status, 201, regData.message);
  const cookie = extractCookie(regRes);

  const profileRes = await fetch(`${BASE_URL}/profile/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
    },
    body: JSON.stringify({
      fullName: `User ${label}`,
      age: 25,
      workOrStudyStatus: 'working',
      occupation: 'Software Engineer',
      aboutMe: `Hello from ${label} relocating to Bengaluru.`,
      preferredLocations: ['Indiranagar', 'Koramangala'],
      minBudget: 12000,
      maxBudget: 18000,
      foodPreference: 'veg',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: '2026-12-20',
      ...profileOverrides,
    }),
  });
  const profileData = await profileRes.json();
  assert.equal(profileRes.status, 200, profileData.message);

  return { user: regData.user, profile: profileData.profile, cookie };
}

async function run() {
  console.log(`Testing Flatmates, Connections & Chat at ${BASE_URL}`);

  const userA = await createAndCompleteUser('Alpha');
  const userB = await createAndCompleteUser('Beta', {
    preferredLocations: ['Indiranagar'],
    sleepingSchedule: 'flexible',
  });
  const userC = await createAndCompleteUser('Outsider');

  // 1. User A discovers User B with real compatibility score (and excludes self)
  const discoverRes = await fetch(`${BASE_URL}/flatmates?location=Indiranagar`, {
    headers: { Cookie: userA.cookie },
  });
  const discoverData = await discoverRes.json();
  assert.equal(discoverRes.status, 200);
  const foundSelf = discoverData.flatmates.find((m) => m.userId === userA.user.id);
  assert.equal(foundSelf, undefined, 'Logged-in user must be excluded from results');
  const foundB = discoverData.flatmates.find((m) => m.userId === userB.user.id);
  assert.ok(foundB, 'User B should appear in discovery');
  assert.ok(
    typeof foundB.compatibility?.overallPercentage === 'number',
    'Expected compatibility percentage from matching algorithm'
  );
  console.log(`PASS: 1. Flatmate discovery & real match (${foundB.compatibility.overallPercentage}%)`);

  // 2. User A sends connection request to User B
  const reqRes = await fetch(`${BASE_URL}/contact-requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: userA.cookie,
    },
    body: JSON.stringify({
      receiverId: userB.user.id,
      message: 'Hi Beta, our Indiranagar preferences align!',
    }),
  });
  const reqData = await reqRes.json();
  assert.equal(reqRes.status, 201, reqData.message);
  const requestId = reqData.contactRequest._id;
  console.log('PASS: 2. Connection request sent');

  // 3. User B views pending request and accepts it
  const pendingRes = await fetch(`${BASE_URL}/contact-requests`, {
    headers: { Cookie: userB.cookie },
  });
  const pendingData = await pendingRes.json();
  assert.ok(
    pendingData.incomingPending.some((r) => r._id === requestId),
    'User B should see incoming pending request'
  );

  const acceptRes = await fetch(`${BASE_URL}/contact-requests/${requestId}/respond`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: userB.cookie,
    },
    body: JSON.stringify({ action: 'accept' }),
  });
  const acceptData = await acceptRes.json();
  assert.equal(acceptRes.status, 200, acceptData.message);
  const conversationId = acceptData.conversationId;
  assert.ok(conversationId, 'Conversation should be created/returned on acceptance');
  console.log('PASS: 3. Connection accepted and conversation ready');

  // 4. User A sends a message; User C (unauthorized) is blocked from reading it
  const sendRes = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: userA.cookie,
    },
    body: JSON.stringify({ content: 'Hey Beta! Are you looking at 2 BHKs near 100ft Rd?' }),
  });
  assert.equal(sendRes.status, 201);

  const outsiderRes = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/messages`, {
    headers: { Cookie: userC.cookie },
  });
  assert.equal(outsiderRes.status, 403, 'Non-participant must receive 403 Forbidden');
  console.log('PASS: 4. Message sent & private conversation authorization enforced');

  // 5. User B sees unread count = 1, reads messages, then unread becomes 0
  const convListRes = await fetch(`${BASE_URL}/chat/conversations`, {
    headers: { Cookie: userB.cookie },
  });
  const convListData = await convListRes.json();
  const convForB = convListData.conversations.find((c) => c._id === conversationId);
  assert.equal(convForB.unreadCount, 1, 'Expected 1 unread message for User B');

  const msgsRes = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/messages`, {
    headers: { Cookie: userB.cookie },
  });
  const msgsData = await msgsRes.json();
  assert.equal(msgsRes.status, 200);
  assert.equal(msgsData.messages.length, 1);

  const convListAfterRes = await fetch(`${BASE_URL}/chat/conversations`, {
    headers: { Cookie: userB.cookie },
  });
  const convListAfterData = await convListAfterRes.json();
  const convAfter = convListAfterData.conversations.find((c) => c._id === conversationId);
  assert.equal(convAfter.unreadCount, 0, 'Unread count should reset to 0 after reading');
  console.log('PASS: 5. Message history & unread indicators verified');

  // 6. Safety report submission
  const reportRes = await fetch(`${BASE_URL}/reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: userB.cookie,
    },
    body: JSON.stringify({
      targetType: 'user',
      reportedUser: userC.user.id,
      reason: 'spam',
      description: 'Automated test report verifying moderation endpoint.',
    }),
  });
  assert.equal(reportRes.status, 201);
  console.log('PASS: 6. User safety report submitted');

  console.log('All Flatmates, Connection, Chat & Security checks passed!');
}

run().catch((error) => {
  console.error('Verification failed:', error);
  process.exit(1);
});
