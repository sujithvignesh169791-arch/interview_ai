'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function strengthLabel(pw) {
    if (!pw) return { label: '', color: '', width: '0%' };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const levels = [
        { label: 'Weak', color: '#ef4444', width: '25%' },
        { label: 'Fair', color: '#f59e0b', width: '50%' },
        { label: 'Good', color: '#06b6d4', width: '75%' },
        { label: 'Strong', color: '#10b981', width: '100%' },
    ];
    return levels[score - 1] || levels[0];
}

export default function RegisterPage() {
    const { register, user, loading } = useAuth();
    const router = useRouter();

    const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (!loading && user) router.replace('/');
    }, [user, loading, router]);

    const strength = strengthLabel(form.password);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault();
        setError('');

        if (!form.username || !form.email || !form.password || !form.confirm)
            return setError('All fields are required.');
        if (form.password !== form.confirm)
            return setError('Passwords do not match.');
        if (form.password.length < 8)
            return setError('Password must be at least 8 characters.');
        if (!/[A-Z]/.test(form.password) || !/[0-9]/.test(form.password))
            return setError('Password needs at least one uppercase letter and one number.');

        setSubmitting(true);
        try {
            await register({ username: form.username.trim(), email: form.email.trim(), password: form.password });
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

            <Link href="/" className="auth-logo">
                <div className="logo-icon">🤖</div>
                InterviewAI
            </Link>

            <div className="auth-card">
                <div className="auth-card-header">
                    <div className="auth-icon-wrap">🚀</div>
                    <h1 className="auth-title">Create account</h1>
                    <p className="auth-subtitle">Start your AI-powered interview journey today</p>
                </div>

                {error && (
                    <div className="auth-error">
                        <span>⚠️</span> {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className="auth-form-group">
                        <label htmlFor="reg-username" className="auth-label">Username</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">👤</span>
                            <input
                                id="reg-username"
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="Choose a username"
                                autoComplete="username"
                                autoFocus
                            />
                        </div>
                        <span className="auth-field-hint">Letters, numbers, underscores – 3 to 30 chars</span>
                    </div>

                    <div className="auth-form-group">
                        <label htmlFor="reg-email" className="auth-label">Email</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">📧</span>
                            <input
                                id="reg-email"
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="your@email.com"
                                autoComplete="email"
                            />
                        </div>
                    </div>

                    <div className="auth-form-group">
                        <label htmlFor="reg-password" className="auth-label">Password</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">🔒</span>
                            <input
                                id="reg-password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="Min 8 chars, 1 uppercase, 1 number"
                                autoComplete="new-password"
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
                        {form.password && (
                            <div className="auth-strength">
                                <div className="auth-strength-bar">
                                    <div
                                        className="auth-strength-fill"
                                        style={{ width: strength.width, background: strength.color }}
                                    />
                                </div>
                                <span className="auth-strength-label" style={{ color: strength.color }}>
                                    {strength.label}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="auth-form-group">
                        <label htmlFor="reg-confirm" className="auth-label">Confirm Password</label>
                        <div className="auth-input-wrap">
                            <span className="auth-input-icon">✅</span>
                            <input
                                id="reg-confirm"
                                type={showPassword ? 'text' : 'password'}
                                name="confirm"
                                value={form.confirm}
                                onChange={handleChange}
                                className="auth-input"
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit-btn"
                        disabled={submitting}
                        id="register-submit-btn"
                    >
                        {submitting ? (
                            <><span className="btn-spinner" /> Creating account…</>
                        ) : (
                            <>Create Account →</>
                        )}
                    </button>
                </form>

                <p className="auth-switch">
                    Already have an account?{' '}
                    <Link href="/login" className="auth-link">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
