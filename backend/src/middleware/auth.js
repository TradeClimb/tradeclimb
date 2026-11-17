import jwt from "jsonwebtoken";

/**
 * TradeClimb NO emite sesiones: valida el JWT que emite Investments-Manager.
 * Asi, cuando se embeba como pestana, no hay doble login.
 * El token puede llegar por cabecera Authorization o, si esta embebido en un
 * iframe, por el handshake de postMessage que el frontend reenvia como cabecera.
 */
export function requireAuth(req, res, next) {
  if (process.env.AUTH_DISABLED === "true") {
    req.user = { id: "dev", email: "dev@local" };
    return next();
  }

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Falta el token." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Se acepta cualquiera de las convenciones habituales de id de usuario.
    req.user = { id: payload.sub || payload.id || payload.userId, email: payload.email };
    if (!req.user.id) return res.status(401).json({ error: "El token no identifica al usuario." });
    next();
  } catch {
    res.status(401).json({ error: "Token invalido o caducado." });
  }
}
