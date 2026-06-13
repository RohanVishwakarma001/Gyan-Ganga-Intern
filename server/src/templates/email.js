/* Reusable branded HTML email templates (blueprint §13). Variables injected per recipient. */

const shell = (title, body) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title></head>
<body style="margin:0;background:#0b1020;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1f2937">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:linear-gradient(135deg,#6d28d9,#2563eb);border-radius:16px 16px 0 0;padding:24px 28px">
      <div style="font-size:20px;font-weight:800;color:#fff;letter-spacing:.5px">🌊 GYAN GANGA</div>
      <div style="color:#dbeafe;font-size:12px;margin-top:2px">Internship & Career Platform</div>
    </div>
    <div style="background:#ffffff;border-radius:0 0 16px 16px;padding:28px">
      ${body}
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
      <div style="font-size:12px;color:#9ca3af">You received this email from GYAN GANGA. If this wasn't you, please ignore it.</div>
    </div>
  </div>
</body></html>`;

const btn = (href, label) =>
  `<a href="${href}" style="display:inline-block;background:#6d28d9;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600;margin:12px 0">${label}</a>`;

export const templates = {
  verifyEmail: ({ name, link }) => ({
    subject: 'Verify your GYAN GANGA email',
    html: shell(
      'Verify your email',
      `<h2 style="margin:0 0 8px">Welcome, ${name} 👋</h2>
       <p>Confirm your email address to activate your GYAN GANGA account.</p>
       ${btn(link, 'Verify my email')}
       <p style="font-size:13px;color:#6b7280">Or paste this link into your browser:<br>${link}</p>`,
    ),
  }),

  offerLetter: ({ name, plan, offerUrl, dashboardUrl }) => ({
    subject: `Your GYAN GANGA offer letter (${plan})`,
    html: shell(
      'Your offer letter',
      `<h2 style="margin:0 0 8px">Congratulations, ${name}! 🎉</h2>
       <p>Your payment is verified and your <b>${plan}</b> internship seat is confirmed.</p>
       <p>Your official, branded offer letter is attached and available on your dashboard.</p>
       ${btn(offerUrl, 'Download offer letter')}
       <p style="font-size:13px;color:#6b7280">Browse projects and start applying from your <a href="${dashboardUrl}">dashboard</a>.</p>`,
    ),
  }),

  applicationReceived: ({ name, project }) => ({
    subject: `We received your application for ${project}`,
    html: shell(
      'Application received',
      `<h2 style="margin:0 0 8px">Thanks, ${name}!</h2>
       <p>We received your application for <b>${project}</b>. Our team will review it shortly and email you the decision.</p>`,
    ),
  }),

  applicationApproved: ({ name, project }) => ({
    subject: `Your application for ${project} is approved 🎉`,
    html: shell(
      'Application approved',
      `<h2 style="margin:0 0 8px">Great news, ${name}!</h2>
       <p>Your application for <b>${project}</b> has been <b style="color:#16a34a">approved</b>. Welcome aboard — your mentor will share next steps soon.</p>`,
    ),
  }),

  applicationRejected: ({ name, project, reason }) => ({
    subject: `Update on your application for ${project}`,
    html: shell(
      'Application decision',
      `<h2 style="margin:0 0 8px">Hi ${name},</h2>
       <p>After review, we're unable to approve your application for <b>${project}</b> at this time.</p>
       ${reason ? `<p style="background:#f9fafb;border-left:3px solid #d1d5db;padding:10px 14px;color:#374151">${reason}</p>` : ''}
       <p>You still have quota to apply to other projects — we'd love to see you try again.</p>`,
    ),
  }),

  certificate: ({ name, certUrl, verifyUrl }) => ({
    subject: 'Your GYAN GANGA completion certificate',
    html: shell(
      'Completion certificate',
      `<h2 style="margin:0 0 8px">You did it, ${name}! 🏆</h2>
       <p>Your verifiable completion certificate is ready.</p>
       ${btn(certUrl, 'Download certificate')}
       <p style="font-size:13px;color:#6b7280">Recruiters can verify its authenticity here:<br>${verifyUrl}</p>`,
    ),
  }),
};

export default templates;
