import { NextResponse } from 'next/server';
import { verifyCredentials, signToken } from '@/lib/auth';

export async function POST(req) {
    try {
        const { username, password } = await req.json();

        if (!username || !password)
            return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });

        const user = await verifyCredentials({ username, password });

        if (!user)
            return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });

        const token = await signToken(user);

        const res = NextResponse.json({ success: true, user }, { status: 200 });
        res.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        });
        return res;
    } catch (err) {
        return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
    }
}
