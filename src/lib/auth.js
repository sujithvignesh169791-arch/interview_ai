import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';

// ─── Secret Key ───────────────────────────────────────────────────────────────
const SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'interviewai-super-secret-key-2026'
);

// ─── In-Memory User Store ────────────────────────────────────────────────────
// In production, replace this with a real database (MongoDB, PostgreSQL, etc.)
const USERS = new Map();

// Seed a default admin account on first load
(async () => {
    const hash = await bcrypt.hash('Admin@123', 12);
    USERS.set('admin', { id: 'u-admin', username: 'admin', email: 'admin@interviewai.com', passwordHash: hash, createdAt: new Date().toISOString() });
})();

// ─── User Operations ─────────────────────────────────────────────────────────

/** Create a new user. Returns the user object (no hash) or throws. */
export async function createUser({ username, email, password }) {
    const key = username.toLowerCase().trim();
    if (USERS.has(key)) throw new Error('Username already taken.');
    if ([...USERS.values()].some(u => u.email === email.toLowerCase().trim()))
        throw new Error('Email already registered.');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = {
        id: `u-${Date.now()}`,
        username: key,
        email: email.toLowerCase().trim(),
        passwordHash,
        createdAt: new Date().toISOString(),
    };
    USERS.set(key, user);
    return sanitizeUser(user);
}

/** Verify credentials. Returns user or null. */
export async function verifyCredentials({ username, password }) {
    const key = username.toLowerCase().trim();
    const user = USERS.get(key);
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    return ok ? sanitizeUser(user) : null;
}

/** Get user by username */
export function getUser(username) {
    const u = USERS.get(username.toLowerCase().trim());
    return u ? sanitizeUser(u) : null;
}

function sanitizeUser(u) {
    const { passwordHash, ...safe } = u;
    return safe;
}

// ─── JWT Operations ───────────────────────────────────────────────────────────

/** Sign a JWT for a user (expires in 7 days). */
export async function signToken(user) {
    return new SignJWT({ sub: user.id, username: user.username, email: user.email })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(SECRET);
}

/** Verify a JWT and return its payload, or null if invalid. */
export async function verifyToken(token) {
    try {
        const { payload } = await jwtVerify(token, SECRET);
        return payload;
    } catch {
        return null;
    }
}
