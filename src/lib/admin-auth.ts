import { getSession, type SessionPayload } from '@/lib/auth';
import type { Model } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;

/**
 * Re-check administrator privileges against the database on every privileged API call.
 * A signed JWT is necessary for identity, but its role claim may be stale after demotion.
 */
export async function getCurrentAdmin(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session) return null;

  const allowedAdmins = (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!allowedAdmins.includes(session.email.toLowerCase())) return null;

  await connectDB();
  const user = await (User as any)
    .findById(session.userId)
    .select('_id email role')
    .lean()
    .exec() as { _id: unknown; email?: string; role?: string } | null;
  if (!user || String(user.email).toLowerCase() !== session.email.toLowerCase() || user.role !== 'admin') {
    return null;
  }
  return session;
}
