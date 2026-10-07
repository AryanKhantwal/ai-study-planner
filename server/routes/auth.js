import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import { Subject, Task, FocusSession, Exam, Note, ActivityDay, Challenge, DoubtHistory } from "../models/index.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { pick } from "../utils/pick.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please try again in a few minutes.", code: "RATE_LIMITED" },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/signup", authLimiter, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (name.length < 2) return res.status(400).json({ error: "Enter your full name." });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (password.length < 6) return res.status(400).json({ error: "Use at least 6 characters for the password." });
  if (password.length > 72) return res.status(400).json({ error: "Password is too long (max 72 characters)." });

  if (await User.exists({ email })) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: signToken(user.id), user: user.toPublic() });
});

router.post("/login", authLimiter, async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: "Incorrect email or password." });

  res.json({ token: signToken(user.id), user: user.toPublic() });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Account not found. Please log in again." });
  res.json({ user: user.toPublic() });
});

router.patch("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Account not found. Please log in again." });

  const changes = pick(req.body, ["name", "onboardingComplete", "profile"]);
  if (changes.name !== undefined) user.name = String(changes.name).trim();
  if (changes.onboardingComplete !== undefined) user.onboardingComplete = Boolean(changes.onboardingComplete);
  if (changes.profile !== undefined) {
    user.profile = changes.profile === null ? null : pick(changes.profile, ["course", "dailyHours", "preferredTime", "goal"]);
  }
  await user.save();
  res.json({ user: user.toPublic() });
});

router.post("/change-password", requireAuth, authLimiter, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  if (newPassword.length < 6 || newPassword.length > 72) {
    return res.status(400).json({ error: "New password must be 6 to 72 characters." });
  }
  const user = await User.findById(req.userId).select("+passwordHash");
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(401).json({ error: "Current password is incorrect." });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ ok: true });
});

router.delete("/me", requireAuth, authLimiter, async (req, res) => {
  const password = String(req.body?.password || "");
  const user = await User.findById(req.userId).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Password is incorrect." });
  }
  const filter = { user: user._id };
  await Promise.all(
    [Subject, Task, FocusSession, Exam, Note, ActivityDay, Challenge, DoubtHistory].map((M) => M.deleteMany(filter))
  );
  await user.deleteOne();
  res.json({ ok: true });
});

export default router;
