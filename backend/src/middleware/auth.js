import jwt from 'jsonwebtoken';
import { User } from '../models.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'inkwell-blog-dev-secret-2027';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to perform this action.' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    const user = await User.findById(payload.userId).select('-passwordHash');
    if (!user) return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), JWT_SECRET);
      req.user = await User.findById(payload.userId).select('-passwordHash');
    } catch {
      req.user = null;
    }
  }
  next();
}
