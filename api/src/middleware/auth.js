// Login check for the admin panel.
// After login, the browser keeps a cookie called "token" (a JWT with { id, username, role }).
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// Read the user from the cookie (or null). Doesn't block the request.
export function readUser(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}

// Block the request if nobody is logged in
export function requireLogin(req, res, next) {
  req.user = readUser(req);
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  next();
}

// Block the request if the user doesn't have one of these roles
// router.get('/x', requireRole('admin'), ...)
export function requireRole(...roles) {
  return (req, res, next) => {
    requireLogin(req, res, () => {
      if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
      next();
    });
  };
}
