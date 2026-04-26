// Extends Express Request to include the JWT payload after auth middleware
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: "principal" | "teacher";
      };
    }
  }
}

export {};
