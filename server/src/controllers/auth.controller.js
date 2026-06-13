import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { env, isProd } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { enqueueEmail } from '../jobs/emailQueue.js';
import { templates } from '../templates/email.js';

const REFRESH_COOKIE = 'gg_refresh';

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  isVerified: u.isVerified,
  phone: u.phone ?? null,
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const passwordHash = await bcrypt.hash(password, 11);
  const verifyToken = crypto.randomBytes(24).toString('hex');

  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash,
      phone,
      verifyToken,
      profile: { create: {} },
    },
  });

  const link = `${env.clientOrigin}/verify-email?token=${verifyToken}&email=${encodeURIComponent(user.email)}`;
  enqueueEmail(
    { to: user.email, ...templates.verifyEmail({ name, link }) },
    { userId: user.id, type: 'verify_email', message: 'Verify your email to activate your account' },
  );

  const accessToken = signAccessToken(user);
  setRefreshCookie(res, signRefreshToken(user));
  res.status(201).json({ ok: true, user: publicUser(user), accessToken });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token, email } = req.body;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || user.verifyToken !== token) throw ApiError.badRequest('Invalid verification link');

  await prisma.user.update({ where: { id: user.id }, data: { isVerified: true, verifyToken: null } });
  res.json({ ok: true, message: 'Email verified' });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (user.isVerified) return res.json({ ok: true, message: 'Already verified' });
  const verifyToken = crypto.randomBytes(24).toString('hex');
  await prisma.user.update({ where: { id: user.id }, data: { verifyToken } });
  const link = `${env.clientOrigin}/verify-email?token=${verifyToken}&email=${encodeURIComponent(user.email)}`;
  enqueueEmail({ to: user.email, ...templates.verifyEmail({ name: user.name, link }) });
  res.json({ ok: true, message: 'Verification email sent' });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const accessToken = signAccessToken(user);
  setRefreshCookie(res, signRefreshToken(user));
  res.json({ ok: true, user: publicUser(user), accessToken });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw ApiError.unauthorized('Missing refresh token');
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw ApiError.unauthorized('User no longer exists');

  // Rotate refresh token on every use.
  setRefreshCookie(res, signRefreshToken(user));
  res.json({ ok: true, accessToken: signAccessToken(user), user: publicUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { profile: true },
  });
  res.json({ ok: true, user: { ...publicUser(user), profile: user.profile } });
});
