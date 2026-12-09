const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, RefreshToken } = require("../models");
const { validateBody } = require("../lib/validate");
const crypto = require("crypto");
const { authenticate, revokeToken } = require("../middleware/auth");

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
const REFRESH_DAYS = Number(process.env.REFRESH_DAYS || 7);
const ACCESS_TTL = process.env.JWT_EXPIRES_IN || "15m";

const router = express.Router();

const signAccess = (user) =>
  jwt.sign({ role: user.role_id, name: user.name }, process.env.JWT_SECRET, {
    subject: String(user.id_User),
    jwtid: crypto.randomUUID(),
    expiresIn: ACCESS_TTL,
    algorithm: "HS256",
  });

const loginSchema = {
  email: { type: "string", required: true },
  password: { type: "string", required: true, maxLength: 72 },
};
const registerSchema = {
  ...loginSchema,
  name: { type: "string", required: true },
  phone: { type: "string", maxLength: 255 },
};

const normEmail = (e) => e.trim().toLowerCase();

async function issueTokens(user) {
  const refresh = crypto.randomBytes(48).toString("hex");
  await RefreshToken.create({
    token_hash: sha256(refresh),
    fk_User: user.id_User,
    expires_at: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  });
  return {
    token: signAccess(user),
    token_type: "Bearer",
    expires_in: ACCESS_TTL,
    refresh_token: refresh,
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const errors = validateBody(req.body, registerSchema);
    if (!errors.length) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email))
        errors.push({ field: "email", message: "must be a valid email" });
      if (req.body.password.length < 8)
        errors.push({
          field: "password",
          message: "must be at least 8 characters",
        });
    }
    if (errors.length)
      return res
        .status(400)
        .json({ error: "Validation failed", details: errors });

    // role is never taken from the body: everyone registers as "user"
    const user = await User.create({
      name: req.body.name.trim(),
      email: normEmail(req.body.email),
      password_hash: await bcrypt.hash(req.body.password, 10),
      phone: req.body.phone ? req.body.phone.trim() : null,
    });
    res.status(201).json({
      id_User: user.id_User,
      name: user.name,
      email: user.email,
      role: user.role_id,
    });
  } catch (err) {
    next(err); // duplicate email -> 409 from your errorHandler
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const errors = validateBody(req.body, loginSchema);
    if (errors.length)
      return res
        .status(400)
        .json({ error: "Validation failed", details: errors });

    const user = await User.findOne({
      where: { email: normEmail(req.body.email) },
    });
    const ok =
      user && (await bcrypt.compare(req.body.password, user.password_hash));
    if (!ok)
      return res.status(401).json({ error: "Invalid email or password" });

    res.json(await issueTokens(user));
  } catch (err) {
    next(err);
  }
});

router.post("/logout", authenticate, async (req, res, next) => {
  try {
    revokeToken(req.user.jti, req.user.exp);
    const rt = req.body?.refresh_token;
    if (typeof rt === "string" && rt)
      await RefreshToken.destroy({
        where: { token_hash: sha256(rt), fk_User: req.user.id },
      });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const rt = req.body?.refresh_token;
    if (typeof rt !== "string" || !rt)
      return res.status(400).json({
        error: "Validation failed",
        details: [{ field: "refresh_token", message: "is required" }],
      });

    const row = await RefreshToken.findOne({
      where: { token_hash: sha256(rt) },
    });
    if (!row || row.expires_at < new Date()) {
      if (row) await row.destroy();
      return res
        .status(401)
        .json({ error: "Invalid or expired refresh token" });
    }

    await row.destroy(); // single-use: every refresh replaces it
    const user = await User.findByPk(row.fk_User);
    if (!user)
      return res
        .status(401)
        .json({ error: "Invalid or expired refresh token" });

    res.json(await issueTokens(user)); // re-reads the user's current role
  } catch (err) {
    next(err);
  }
});

module.exports = router;
