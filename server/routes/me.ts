import { Router } from "express";
import { optionalAuth, isAdminUser } from "../middleware/auth";
import { AuthenticatedRequest } from "../types/index";

const router = Router();

/** Who am I + capability flags used by the client UI. */
router.get("/me", optionalAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.user ? { uid: req.user.uid, email: req.user.email || null, isAnonymous: !!req.user.isAnonymous } : null,
    isAdmin: req.user ? isAdminUser(req) : false,
    serverAi: !!process.env.GEMINI_API_KEY,
  });
});

export default router;
