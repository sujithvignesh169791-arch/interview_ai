'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
    const { login, user, loading } = useAuth();
    const router = useRouter();

    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // Redirect if already logged in
    useEffect(() => {
        if (!loading && user) router.replace('/');
    }, [user, loading, router]);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault();
        setError('');
        if (!form.username.trim() || !form.password) {
            setError('Please enter your username and password.');
            return;
        }
        setSubmitting(true);
        try {
            await login({ username: form.username.trim(), password: form.password });
            router.push('/');
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="auth-loading">
            <div className="auth-spinner" />
        </div>
    );

    return (
        <div className="auth-page">
            <div className="mesh-bg" />

            {/* Logo */}
            <Link href="/" className="auth-logo">
                <div className="logo-icon">🤖</div>
                InterviewAI
            </Link>

            <div className="auth-card">
                {/* Header */}
                <div className="auth-card-header">
                    <div className="auth-icon-wrap">🔐</div>
                    <h1 className="auth-title">Welcome back</h1>
                    <p className="auth-subtitle">Sign in to continue your interview practice</p>
                </div>

                {/* Demo hint */}
                <div className="auth-demo-hint">
                    <span>🔑</span>
                    <span>Demo account: <strong>admin</strong> / <strong>Admin@123</strong></span>
                </div>

                {/* Error */}
                {error && (
                    <div className="auth-error">
                        <span>⚠️</span> {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className="auth-form-group">
                        <label htmlFor="login-username" className="auth-label">Username</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">👤</span>
                            <input
                                id="login-username"
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="Enter your username"
                                autoComplete="username"
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="auth-form-group">
                        <label htmlFor="login-password" className="auth-label">Password</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">🔒</span>
                            <input
                                id="login-password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                className="auth-toggle-pw"
                                onClick={() => setShowPassword(s => !s)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit-btn"
                        disabled={submitting}
                        id="login-submit-btn"
                    >
                        {submitting ? (
                            <><span className="btn-spinner" /> Signing in…</>
                        ) : (
                            <>Sign In →</>
                        )}
                    </button>
                </form>

                <p className="auth-switch">
                    Don&apos;t have an account?{' '}
                    <Link href="/register" className="auth-link">Create one free</Link>
                </p>
            </div>
        </div>
    );
}
