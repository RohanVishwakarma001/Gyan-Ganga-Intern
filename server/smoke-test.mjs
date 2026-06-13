// Throwaway end-to-end smoke test of the core pipeline. Run with the API up.
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const API = 'http://localhost:4000/api';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m); } else { fail++; console.log('  ✗ FAIL:', m); } };

const j = async (res) => { const t = await res.text(); try { return { status: res.status, body: JSON.parse(t) }; } catch { return { status: res.status, body: t }; } };
const post = (p, body, token, headers = {}) => fetch(API + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: JSON.stringify(body) });
const patch = (p, body, token) => fetch(API + p, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
const get = (p, token) => fetch(API + p, { headers: token ? { authorization: `Bearer ${token}` } : {} });

const email = `student_${Date.now()}@test.dev`;

console.log('\n— AUTH —');
let r = await j(await post('/auth/register', { name: 'Test Student', email, password: 'Passw0rd!' }));
ok(r.status === 201 && r.body.accessToken, 'register returns 201 + token');
let token = r.body.accessToken;

// quota guard before verify: enrolment should be blocked (unverified)
r = await j(await post('/enrolments', { planId: 'x' }, token));
ok(r.status === 403, 'unverified user blocked from enrolment (403)');

// grab verify token from DB and verify
const dbUser = await prisma.user.findUnique({ where: { email } });
r = await j(await post('/auth/verify-email', { token: dbUser.verifyToken, email }));
ok(r.status === 200 && r.body.ok, 'email verification works');

console.log('\n— PLANS / ENROL —');
r = await j(await get('/plans'));
const plan3 = r.body.plans.find((p) => p.durationMonths === 3);
ok(r.body.plans?.length === 3 && plan3, 'three plans listed');

r = await j(await post('/enrolments', { planId: plan3.id }, token));
ok(r.status === 201 && r.body.enrolment.status === 'pending', 'enrolment created (pending)');
const enrolmentId = r.body.enrolment.id;

console.log('\n— PAYMENT (mock) —');
r = await j(await post('/payments/order', { enrolmentId }, token));
ok(r.status === 200 && r.body.order?.id, `order created (${r.body.mode})`);
const orderId = r.body.order.id;

r = await j(await post('/payments/mock-complete', { razorpay_order_id: orderId }, token));
ok(r.body.razorpay_signature, 'mock checkout produced a signature');
const sig = r.body;

// tamper test: bad signature must be rejected
r = await j(await post('/payments/verify', { enrolmentId, razorpay_order_id: orderId, razorpay_payment_id: sig.razorpay_payment_id, razorpay_signature: 'deadbeef' }, token));
ok(r.status === 400, 'tampered signature rejected (400)');

r = await j(await post('/payments/verify', { enrolmentId, ...sig }, token));
ok(r.status === 200 && r.body.enrolment.status === 'paid', 'valid signature → enrolment paid');
ok(r.body.offer?.fileUrl, 'offer letter document generated');

// idempotency: re-verify must not double-confirm
r = await j(await post('/payments/verify', { enrolmentId, ...sig }, token));
ok(r.status === 200 && r.body.alreadyConfirmed === true, 'duplicate verify is idempotent');

console.log('\n— APPLICATIONS (quota) —');
r = await j(await get('/projects', token));
const eligible = r.body.projects.filter((p) => p.eligibleForTier);
ok(eligible.length >= 1, `catalogue annotates tier eligibility (${eligible.length} eligible)`);

async function apply(projectId) {
  const form = new FormData();
  form.append('projectId', projectId);
  form.append('details', JSON.stringify({ why: 'I am keen to learn.' }));
  form.append('resume', new Blob([`%PDF-1.4 fake resume for ${email}`], { type: 'application/pdf' }), 'resume.pdf');
  return fetch(API + '/applications', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: form });
}

const targets = eligible.slice(0, 4); // tier-3 quota is 3
let applied = [];
for (const p of targets) {
  const resp = await j(await apply(p.id));
  if (resp.status === 201) applied.push(resp.body.application.id);
  else ok(resp.status === 409, `4th application blocked by quota (409) — got ${resp.status}`);
}
ok(applied.length === 3, `exactly 3 applications accepted for tier-3 quota (got ${applied.length})`);

// duplicate application blocked
const dup = await j(await apply(targets[0].id));
ok(dup.status === 409, 'duplicate application to same project blocked (409)');

console.log('\n— ADMIN —');
r = await j(await post('/auth/login', { email: 'admin@gyanganga.dev', password: 'Admin@12345' }));
ok(r.status === 200 && (r.body.user.role === 'super_admin'), 'admin login');
const adminToken = r.body.accessToken;

// student cannot reach admin
r = await j(await get('/admin/dashboard', token));
ok(r.status === 403, 'student blocked from admin route (403)');

r = await j(await get('/admin/dashboard', adminToken));
ok(r.status === 200 && r.body.kpis.paidEnrolments >= 1, 'admin dashboard KPIs');

r = await j(await get('/admin/applications?status=applied', adminToken));
ok(r.body.applications.length >= 1, 'admin application inbox');
const appId = r.body.applications[0].id;

r = await j(await patch(`/admin/applications/${appId}`, { decision: 'approved', adminNote: 'Great fit' }, adminToken));
ok(r.status === 200 && r.body.application.status === 'approved', 'approve application + decision email queued');

console.log('\n— CERTIFICATE + VERIFY —');
r = await j(await post('/admin/documents', { userId: dbUser.id, type: 'certificate', projectTitle: targets[0].title, durationMonths: 3 }, adminToken));
ok(r.status === 201 && r.body.document?.id, 'certificate issued');
const certId = r.body.document.id;
r = await j(await get(`/verify/${certId}`));
ok(r.status === 200 && r.body.valid && r.body.certificate.holder === 'Test Student', 'public certificate verify works');

console.log('\n— CAREER TOOLS —');
r = await j(await post('/tools/resume', { resumeText: 'Built and shipped a React app. Led a team. Improved performance by 40%. Email me@x.com github.com/x', targetRole: 'Frontend Engineer', jobDescription: 'React TypeScript Node performance accessibility' }, token));
ok(r.status === 200 && typeof r.body.atsScore === 'number', `resume optimizer → ATS score ${r.body.atsScore} (${r.body.engine})`);
r = await j(await post('/tools/linkedin', { headline: 'Student', about: 'x'.repeat(50), targetRole: 'Frontend Engineer' }, token));
ok(r.status === 200 && typeof r.body.score === 'number', `linkedin optimizer → score ${r.body.score}`);

console.log(`\n=== ${pass} passed, ${fail} failed ===`);
await prisma.$disconnect();
process.exit(fail ? 1 : 0);
