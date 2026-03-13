import { NextResponse } from 'next/server';
import { createUser, signToken } from '@/lib/auth';

export async function POST(req) {
    try {
        const { username, email, password } = await req.json();

        // ─── Validation ──────────────────────────────────────────────────────────
        if (!username || !email || !password)
            return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });

        if (username.length < 3 || username.length > 30)
            return NextResponse.json({ error: 'Username must be 3–30 characters.' }, { status: 400 });

        if (!/^[a-zA-Z0-9_]+$/.test(username))
            return NextResponse.json({ error: 'Username may only contain letters, numbers, and underscores.' }, { status: 400 });

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });

        if (password.length < 8)
            return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });

        if (!/[A-Z]/.test(password) || !/[0-9]/.test(password))
            return NextResponse.json({ error: 'Password must contain at least one uppercase letter and one number.' }, { status: 400 });

        // ─── Create User ─────────────────────────────────────────────────────────
        const user = await createUser({ username, email, password });
        const token = await signToken(user);

        const res = NextResponse.json({ success: true, user }, { status: 201 });
        res.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        });
        return res;
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 409 });
    }
}
