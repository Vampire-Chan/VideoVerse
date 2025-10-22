
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const auth = (req: Request, res: Response, next: NextFunction) => {
  // First, check for Passport.js session authentication (for GitHub logins)
  if (req.isAuthenticated && req.isAuthenticated()) {
    // If authenticated via session, req.user is already populated by Passport
    // Ensure req.user has an 'id' property
    if (req.user && (req.user as any).id) {
      console.log('Auth Middleware: Authenticated via session. User ID:', (req.user as any).id);
      // Set the user object to match our expected type - it can be either
      // a complete User object from Passport or just an id from JWT
      req.user = req.user as any;
      return next();
    }
  }

  // If not authenticated via session, check for JWT token (for traditional logins)
  const authHeader = req.header('Authorization');
  console.log('Auth Middleware: Checking for JWT. Auth Header:', authHeader);

  if (!authHeader) {
    console.log('Auth Middleware: No Authorization header.');
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  const token = authHeader.split(' ')[1]; // Expects 'Bearer TOKEN'
  console.log('Auth Middleware: Extracted Token:', token);

  // Check if token exists and is in correct format
  if (!token) {
    console.log('Auth Middleware: Token is empty after split.');
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  // Verify token
  try {
    const secret = process.env.JWT_SECRET || 'your_default_secret';
    console.log('Auth Middleware: JWT Secret:', secret);
    const decoded = jwt.verify(token, secret) as { user: { id: number } };
    console.log('Auth Middleware: JWT Decoded:', decoded);
    // We need to make sure we're setting a proper User-like object 
    // or fetch the user from the database to get a complete profile
    // For now, we'll just use the ID as a valid User object with only the ID field
    // For proper typing, we'll set the user property with a complete object
    // For JWT based authentication, we'll need to fetch user details from the DB in other parts of the app
    // For now, just assign the id 
    req.user = { id: decoded.user.id } as any;
    console.log('Auth Middleware: Authenticated via JWT. User ID:', req.user?.id);
    next();
  } catch (err) {
    console.error('Auth Middleware: JWT Verification Error:', err);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

export default auth;
