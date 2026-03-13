import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function GET(req) {
    const token = req.cookies.get('auth_token')?.value;
    if (!token) return NextResponse.json({ user: null }, { status: 200 });

    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ user: null }, { status: 200 });

    return NextResponse.json({
        user: { id: payload.sub, username: payload.username, email: payload.email },
    });
}
