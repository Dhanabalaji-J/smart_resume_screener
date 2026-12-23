const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const User = require("../models/User");
const Candidate = require("../models/Candidate");
const authenticateToken = require("../middleware/authenticateToken");

const router = express.Router();
const TOKEN_SECRET = () => process.env.AUTH_TOKEN_SECRET || process.env.MONGODB_URI;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) return reject(error);
      resolve(derivedKey.toString("hex"));
    });
  });
}

function createToken(user) {
  if (!TOKEN_SECRET()) throw new Error("AUTH_TOKEN_SECRET is not configured.");
  const payload = Buffer.from(JSON.stringify({
    userId: String(user._id),
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + 30
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", TOKEN_SECRET()).update(payload).digest("base64url");
  return payload + "." + signature;
}

function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

router.post("/signup", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ status: "error", message: "Name must be between 2 and 80 characters." });
    }
    if (!EMAIL_RE.test(email) || email.length > 254) {
      return res.status(400).json({ status: "error", message: "Enter a valid email address." });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ status: "error", message: "Password must be at least 8 characters." });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ status: "error", message: "An account with this email already exists. Please sign in." });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = await hashPassword(password, salt);
    const user = await User.create({ name, email, passwordHash, passwordSalt: salt });
    return res.status(201).json({ status: "success", token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: "error", message: "An account with this email already exists. Please sign in." });
    }
    console.error("Signup error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to create your account right now." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ status: "error", message: "Enter your email and password." });
    }

    const user = await User.findOne({ email }).select("+passwordHash +passwordSalt");
    if (!user) {
      return res.status(401).json({ status: "error", message: "Incorrect email or password." });
    }

    const suppliedHash = await hashPassword(password, user.passwordSalt);
    const matches = crypto.timingSafeEqual(Buffer.from(suppliedHash, "hex"), Buffer.from(user.passwordHash, "hex"));
    if (!matches) {
      return res.status(401).json({ status: "error", message: "Incorrect email or password." });
    }

    return res.json({ status: "success", token: createToken(user), user: publicUser(user) });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to sign in right now." });
  }
});


router.post("/forgot-password", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ status: "error", message: "Enter a valid email address." });
  }

  try {
    // Validate delivery configuration before account lookup to avoid revealing
    // whether an email address belongs to a registered account.
    const brevoApiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.GMAIL_USER;
    const appUrl = process.env.APP_URL;

    if (!brevoApiKey || !senderEmail || !appUrl) {
      console.error("Password reset email is not configured (BREVO_API_KEY, BREVO_SENDER_EMAIL, APP_URL).");
      return res.status(503).json({
        status: "error",
        code: "PASSWORD_RESET_NOT_CONFIGURED",
        message: "Password recovery is temporarily unavailable. Please try again later or contact the workspace administrator."
      });
    }

    try {
      const parsedAppUrl = new URL(appUrl);
      if (parsedAppUrl.protocol !== "https:" && parsedAppUrl.protocol !== "http:") {
        throw new Error("APP_URL must use HTTP or HTTPS.");
      }
      if (!EMAIL_RE.test(senderEmail)) {
        throw new Error("BREVO_SENDER_EMAIL must be a valid email address.");
      }
    } catch (configError) {
      console.error("Password reset email configuration is invalid:", configError.message);
      return res.status(503).json({
        status: "error",
        code: "PASSWORD_RESET_NOT_CONFIGURED",
        message: "Password recovery is temporarily unavailable. Please try again later."
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ status: "success", message: "If an account exists for that email, a reset link will be sent." });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetUrl = new URL("/", appUrl);
    resetUrl.searchParams.set("resetToken", resetToken);

    try {
      const emailResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": brevoApiKey,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: { name: "Smart Resume Screener", email: senderEmail },
          to: [{ email: user.email }],
          subject: "Reset your Smart Resume Screener password",
          textContent: `We received a request to reset your Smart Resume Screener password. Open this link to choose a new password: ${resetUrl.toString()} This link expires in 30 minutes. If you did not request this, you can ignore this email.`,
          htmlContent: `<p>We received a request to reset your Smart Resume Screener password.</p><p><a href="${resetUrl.toString()}">Reset your password</a></p><p>This link expires in 30 minutes. If you did not request this, you can ignore this email.</p>`
        }),
        signal: AbortSignal.timeout(15000)
      });

      if (!emailResponse.ok) {
        const responseText = await emailResponse.text();
        console.error("Brevo password reset email failed:", emailResponse.status, responseText.slice(0, 500));
        throw new Error(`Brevo API returned HTTP ${emailResponse.status}`);
      }
    } catch (emailError) {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      await user.save();
      console.error("Password reset email delivery failed:", emailError.message);
      return res.status(502).json({ status: "error", message: "We couldn't send the reset email. Please check the email service configuration and try again." });
    }

    return res.json({ status: "success", message: "If an account exists for that email, a reset link will be sent." });
  } catch (error) {
    console.error("Password reset request error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to process your request right now." });
  }
});

router.post("/reset-password", async (req, res) => {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");
  if (!/^[a-f\d]{64}$/i.test(token) || password.length < 8 || password.length > 128) {
    return res.status(400).json({ status: "error", message: "The reset link or new password is invalid." });
  }

  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() }
    }).select("+passwordResetTokenHash +passwordResetExpiresAt");

    if (!user) {
      return res.status(400).json({ status: "error", message: "This password reset link is invalid or has expired. Request a new one." });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    user.passwordSalt = salt;
    user.passwordHash = await hashPassword(password, salt);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();

    return res.json({ status: "success", message: "Your password has been reset. You can now sign in." });
  } catch (error) {
    console.error("Password reset error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to reset your password right now." });
  }
});

router.get("/me", authenticateToken, (req, res) => {
  res.json({ status: "success", user: { id: req.user.userId, name: req.user.name, email: req.user.email } });
});

// Remove the user's saved screening history but keep their login account.
router.delete("/data", authenticateToken, async (req, res) => {
  try {
    const result = await Candidate.deleteMany({ userId: new mongoose.Types.ObjectId(req.user.userId) });
    return res.json({ status: "success", deletedCount: result.deletedCount || 0, message: "Your screening history has been cleared." });
  } catch (error) {
    console.error("Clear account data error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to clear your screening history." });
  }
});

// Permanently delete the user's account and all associated screening records.
router.delete("/account", authenticateToken, async (req, res) => {
  try {
    await Candidate.deleteMany({ userId: new mongoose.Types.ObjectId(req.user.userId) });
    await User.findByIdAndDelete(req.user.userId);
    return res.json({ status: "success", message: "Your account and associated screening data have been deleted." });
  } catch (error) {
    console.error("Delete account error:", error.message);
    return res.status(500).json({ status: "error", message: "Unable to delete your account right now." });
  }
});

module.exports = router;
