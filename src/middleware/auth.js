const jwt = require("jsonwebtoken");

const revoked = new Map();

setInterval(
  () => {
    const now = Date.now() / 1000;
    for (const [jti, exp] of revoked) if (exp < now) revoked.delete(jti);
  },
  10 * 60 * 1000,
).unref();

const revokeToken = (jti, exp) => revoked.set(jti, exp);

function authenticate(req, res, next) {
  const [scheme, token] = (req.get("Authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token)
    return res
      .status(401)
      .json({ error: "Missing or malformed Authorization header" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (revoked.has(payload.jti)) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
    req.user = {
      id: payload.sub,
      role: payload.role,
      jti: payload.jti,
      exp: payload.exp,
    };
    next();
  } catch (err) {
    console.error("JWT:", err.message);
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : res.status(403).json({ error: "Forbidden" });

// reads are public; anything else needs an admin token
const READ = new Set(["GET", "HEAD", "OPTIONS"]);
const guardWrites = (req, res, next) =>
  READ.has(req.method) ? next() : authenticate(req, res, next);

module.exports = { authenticate, requireRole, guardWrites, revokeToken };
