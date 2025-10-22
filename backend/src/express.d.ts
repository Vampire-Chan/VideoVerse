// Augment the Express module to include our custom user property
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        email: string;
        github_id?: string;
        display_name?: string;
        avatar_url?: string;
        banner_url?: string;
        description?: string;
        links?: string;
        is_creator: boolean;
        is_admin: boolean;
        gender?: string;
        dob?: string;
        created_at?: string;
        updated_at?: string;
        password_hash?: string;
      };
    }
  }
}

// Import express Request type
import { Request } from 'express';

// Export the AuthenticatedRequest type for use in route handlers
export interface AuthenticatedRequest extends Request {
  user: NonNullable<Express.Request['user']>;
}

export {};