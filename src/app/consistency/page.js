'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

// All NLP analysis is now handled server-side via /api/consistency

// ─── Demo data ────────────────────────────────────────────────────────────────
const DEMO_RESUME = `John Smith | Software Engineer
john@example.com | linkedin.com/in/johnsmith | github.com/johnsmith

SUMMARY
Results-driven software engineer with 4 years of experience building scalable web applications using React, Node.js, and AWS. Led cross-functional teams and delivered projects on time, reducing operational costs by 35%.

EXPERIENCE
Senior Software Engineer — TechCorp, 2022–Present
• Led development of customer-facing portal serving 50,000+ users, reducing support tickets by 40%
• Architected microservices migration, improving system throughput by 3x
• Mentored 4 junior engineers, introducing code review standards that cut bug rate by 28%

Software Engineer — StartupXYZ, 2020–2022
• Built RESTful APIs using Node.js and PostgreSQL for e-commerce platform with 120k monthly users
• Implemented CI/CD pipeline with GitHub Actions, reducing deployment time from 45 min to 8 min
• Collaborated with UX team to redesign checkout flow, increasing conversion rate by 22%

SKILLS
Languages: JavaScript, TypeScript, Python, SQL
Frameworks: React, Next.js, Node.js, Express
Cloud: AWS (EC2, S3, Lambda, CloudFront), Docker, Kubernetes
Tools: Git, GitHub Actions, Jira, Figma

EDUCATION
B.S. Computer Science — State University, 2020

CERTIFICATIONS
AWS Certified Solutions Architect – Associate`;

const DEMO_ANSWERS = [
    {
        question: 'Tell me about yourself.',
        answer: `I'm a software engineer with 4 years of experience building scalable web applications. Most recently at TechCorp, I led development of a customer portal that serves over 50,000 users and reduced inbound support volume by 40%. I work primarily with React and Node.js, and I've been getting deeper into AWS services over the past two years.`,
    },
    {
        question: 'Describe a challenging project.',
        answer: `One of the toughest projects was migrating a monolithic backend to microservices at TechCorp. I single-handedly designed the architecture and the system throughput improved by 3x. The team loved it and we never had any downtime.`,
    },
    {
        question: 'How do you handle mentoring junior developers?',
        answer: `I established weekly knowledge-sharing sessions and pair programming rotations. I introduced structured code review checklists which helped the team catch issues earlier. It was a collaborative effort with the whole engineering group.`,
    },
];

// ─── Components ───────────────────────────────────────────────────────────────
function ConsistencyScore({ score }) {
    const [pct, setPct] = useState(0);
    useEffect(() => { const t = setTimeout(() => setPct(score), 500); return () => clearTimeout(t); }, [score]);
    const color = score >= 75 ? 'var(--accent-green)' : score >= 45 ? 'var(--accent-amber)' : '#f87171';
    const r = 70; const circ = 2 * Math.PI * r;
    const offset = circ - (pct / 100) * circ;
    return (
        <div style={{ position: 'relative', width: '160px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="160" height="160" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
                <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
                <circle cx="80" cy="80" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={circ} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 1.4s ease' }} />
            </svg>
            <div style={{ textAlign: 'center', zIndex: 1 }}>
                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '38px', fontWeight: '700', color }}>{score}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>/ 100</div>
            </div>
        </div>
    );
}

function KeywordCloud({ keywords, color, emptyMsg }) {
    if (!keywords.length) return <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>{emptyMsg}</span>;
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {keywords.map((kw, i) => (
                <span key={i} style={{
                    padding: '5px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: '600',
                    background: `${color}18`, color, border: `1px solid ${color}30`
                }}>{kw}</span>
            ))}
        </div>
    );
}

function FlagBadge({ flag }) {
    const cfg = {
        warning: { bg: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', icon: '⚠️', border: 'rgba(245,158,11,0.25)' },
        error: { bg: 'rgba(239,68,68,0.1)', color: '#f87171', icon: '🚨', border: 'rgba(239,68,68,0.25)' },
        info: { bg: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', icon: '💡', border: 'rgba(6,182,212,0.25)' },
        success: { bg: 'rgba(16,185,129,0.1)', color: 'var(--accent-green)', icon: '✅', border: 'rgba(16,185,129,0.25)' },
    };
    const c = cfg[flag.type] || cfg.info;
    return (
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px 14px', background: c.bg, border: `1px solid ${c.border}`, borderRadius: '10px', marginBottom: '8px' }}>
            <span style={{ fontSize: '15px', flexShrink: 0 }}>{c.icon}</span>
            <span style={{ fontSize: '13px', color: c.color, lineHeight: '1.55' }}>{flag.msg}</span>
        </div>
    );
}

function ProgressBar({ value, color }) {
    const [w, setW] = useState(0);
    useEffect(() => { const t = setTimeout(() => setW(value), 600); return () => clearTimeout(t); }, [value]);
    return (
        <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden', marginTop: '8px' }}>
            <div style={{ height: '100%', width: `${w}%`, background: color, borderRadius: '3px', transition: 'width 1s ease' }} />
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ConsistencyPage() {
    const [resumeText, setResumeText] = useState('');
    const [answers, setAnswers] = useState([{ question: '', answer: '' }, { question: '', answer: '' }, { question: '', answer: '' }]);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState('input'); // 'input' | 'results'
    const [activeCard, setActiveCard] = useState(null);
    const [loadedDemo, setLoadedDemo] = useState(false);
    const resultsRef = useRef(null);

    const addAnswer = () => setAnswers(prev => [...prev, { question: '', answer: '' }]);
    const removeAnswer = (i) => setAnswers(prev => prev.filter((_, idx) => idx !== i));
    const updateAnswer = (i, field, val) => setAnswers(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: val } : a));

    const loadDemo = () => {
        setResumeText(DEMO_RESUME);
        setAnswers(DEMO_ANSWERS);
        setLoadedDemo(true);
    };

    const runAnalysis = async () => {
        const validAnswers = answers.filter(a => a.answer.trim().length > 15);
        if (!resumeText.trim() || resumeText.trim().length < 50) {
            alert('Please paste your resume (at least 50 characters).');
            return;
        }
        if (validAnswers.length === 0) {
            alert('Please add at least one interview answer (minimum 15 characters).');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch('/api/consistency', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    resumeText,
                    interviewAnswers: validAnswers,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.error || 'Analysis failed');
            }
            // Normalise field names to match what the results UI expects
            const d = json.data;
            const normalised = {
                ...d,
                resumeSections: d.resumeSections || {},
                checkResults: (d.checkResults || []).map(r => ({
                    ...r,
                    consistencyColor: r.consistencyColor || (r.score >= 75 ? 'var(--accent-green)' : r.score >= 45 ? 'var(--accent-amber)' : '#f87171'),
                    consistencyLabel: r.consistencyLabel || (r.score >= 75 ? 'High Consistency' : r.score >= 45 ? 'Moderate Consistency' : 'Low Consistency'),
                    newMetrics: r.newMetrics || [],
                    matched: r.matched || [],
                    missed: r.missed || [],
                    flags: r.flags || [],
                })),
                recommendations: (d.recommendations || []).map(r => ({
                    icon: r.icon || '💡',
                    text: r.text,
                })),
            };
            setResult(normalised);
            setMode('results');
            setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        } catch (err) {
            alert(`Analysis error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const resetAll = () => { setResult(null); setMode('input'); setResumeText(''); setAnswers([{ question: '', answer: '' }, { question: '', answer: '' }, { question: '', answer: '' }]); setLoadedDemo(false); };

    const scoreColor = result
        ? result.overallScore >= 75 ? 'var(--accent-green)' : result.overallScore >= 45 ? 'var(--accent-amber)' : '#f87171'
        : 'var(--accent-violet-light)';

    const gradeLabel = result
        ? result.overallScore >= 75 ? 'Strong Alignment 🏆' : result.overallScore >= 45 ? 'Partial Alignment ⚡' : 'Weak Alignment ⚠️'
        : '';

    return (
        <>
            {/* Mesh background */}
            <div className="mesh-bg" />

            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-inner">
                    <Link href="/" className="navbar-logo">
                        <div className="logo-icon">🤖</div>InterviewAI
                    </Link>
                    <div className="navbar-links">
                        <Link href="/interview" className="navbar-link">Practice</Link>
                        <Link href="/dashboard" className="navbar-link">Dashboard</Link>
                        <Link href="/results?demo=1" className="navbar-link">Results</Link>
                    </div>
                    <Link href="/interview" className="btn btn-primary btn-sm">🎙️ Practice Now</Link>
                </div>
            </nav>

            <div className="page-wrapper">
                <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

                    {/* Page Header */}
                    <div className="page-header animate-fade-up">
                        <div className="section-tag" style={{ display: 'inline-flex', marginBottom: '12px' }}>🔍 Consistency Checker</div>
                        <h1 className="page-title">Resume vs Interview Consistency</h1>
                        <p className="page-subtitle">
                            Detect gaps, exaggerations and missed metrics between your resume and interview answers
                        </p>
                    </div>

                    {/* How it works banner */}
                    <div className="glass-card animate-fade-up" style={{ marginBottom: '32px', background: 'linear-gradient(135deg, rgba(124,58,237,0.12), rgba(6,182,212,0.08))', border: '1px solid rgba(124,58,237,0.2)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
                            {[
                                { icon: '📄', title: '1. Paste Resume', desc: 'Copy-paste your full resume text into the field below' },
                                { icon: '💬', title: '2. Add Answers', desc: 'Paste your interview answers — from a past session or type new ones' },
                                { icon: '🔍', title: '3. Run Analysis', desc: 'Our NLP engine detects consistency gaps, exaggerations & missed metrics' },
                                { icon: '📊', title: '4. Get Report', desc: 'Per-answer consistency scores plus recommendations to close gaps' },
                            ].map((step, i) => (
                                <div key={i} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                                    <div style={{ fontSize: '28px', flexShrink: 0 }}>{step.icon}</div>
                                    <div>
                                        <div style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px' }}>{step.title}</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.55' }}>{step.desc}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ─── INPUT MODE ─────────────────────────────────────────────────── */}
                    {mode === 'input' && (
                        <div className="animate-fade-up">
                            {/* Demo banner */}
                            {!loadedDemo && (
                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                                    <button onClick={loadDemo} className="btn btn-secondary btn-sm" style={{ gap: '8px' }}>
                                        ✨ Try with Demo Data
                                    </button>
                                </div>
                            )}

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>

                                {/* Resume Input */}
                                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--text-muted)', marginBottom: '4px' }}>Resume Text</div>
                                            <div style={{ fontSize: '16px', fontWeight: '700' }}>📄 Paste Your Resume</div>
                                        </div>
                                        <span className="tag tag-violet" style={{ fontSize: '11px' }}>{resumeText.trim().split(/\s+/).filter(Boolean).length} words</span>
                                    </div>
                                    <textarea
                                        className="form-textarea"
                                        style={{ minHeight: '380px', fontFamily: 'Inter, monospace', fontSize: '13px', lineHeight: '1.7', resize: 'vertical' }}
                                        placeholder="Paste your complete resume text here...&#10;&#10;Include:&#10;• Summary / Objective&#10;• Work Experience (titles, dates, bullet points)&#10;• Skills section&#10;• Education&#10;• Certifications"
                                        value={resumeText}
                                        onChange={e => setResumeText(e.target.value)}
                                    />
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        {resumeText.trim().length > 100 ? (
                                            <span className="tag tag-green">✅ Resume looks good</span>
                                        ) : (
                                            <span className="tag tag-amber">⚠️ Add more content for accurate analysis</span>
                                        )}
                                    </div>
                                </div>

                                {/* Answers Input */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div className="glass-card" style={{ paddingBottom: '20px' }}>
                                        <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--text-muted)', marginBottom: '4px' }}>Interview Answers</div>
                                        <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '4px' }}>💬 Add Your Answers</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Add one or more Q&amp;A pairs from your interview session</div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '460px', overflowY: 'auto', paddingRight: '4px' }}>
                                        {answers.map((a, i) => (
                                            <div key={i} className="glass-card" style={{ padding: '20px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-violet-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>Answer {i + 1}</span>
                                                    {answers.length > 1 && (
                                                        <button onClick={() => removeAnswer(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '16px', lineHeight: 1 }} title="Remove">✕</button>
                                                    )}
                                                </div>
                                                <input
                                                    className="form-input"
                                                    style={{ marginBottom: '10px', fontSize: '13px' }}
                                                    placeholder="Interview question (optional)..."
                                                    value={a.question}
                                                    onChange={e => updateAnswer(i, 'question', e.target.value)}
                                                />
                                                <textarea
                                                    className="form-textarea"
                                                    style={{ minHeight: '100px', fontSize: '13px', lineHeight: '1.7' }}
                                                    placeholder="Paste your interview answer here..."
                                                    value={a.answer}
                                                    onChange={e => updateAnswer(i, 'answer', e.target.value)}
                                                />
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'right' }}>
                                                    {a.answer.trim().split(/\s+/).filter(Boolean).length} words
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <button onClick={addAnswer} className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start', gap: '6px' }}>
                                        + Add Another Answer
                                    </button>
                                </div>
                            </div>

                            {/* CTA */}
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '8px' }}>
                                <button
                                    onClick={runAnalysis}
                                    disabled={loading}
                                    className="btn btn-primary btn-lg"
                                    style={{ minWidth: '240px' }}
                                >
                                    {loading ? '🔍 Analyzing...' : '🔬 Run Consistency Check'}
                                </button>
                            </div>

                            {/* Loading state */}
                            {loading && (
                                <div style={{ textAlign: 'center', marginTop: '32px' }}>
                                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '32px 48px', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: '20px' }}>
                                        <div style={{ fontSize: '40px', animation: 'float 1.5s ease-in-out infinite' }}>🔍</div>
                                        <div style={{ fontSize: '16px', fontWeight: '600' }}>Analyzing consistency…</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Comparing keywords • Checking metrics • Detecting flags</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ─── RESULTS MODE ───────────────────────────────────────────────── */}
                    {mode === 'results' && result && (
                        <div ref={resultsRef} className="animate-fade-up">

                            {/* Overall score header */}
                            <div className="glass-card" style={{ marginBottom: '28px', background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.08))', border: `1px solid ${scoreColor}30` }}>
                                <div style={{ display: 'flex', gap: '32px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <ConsistencyScore score={result.overallScore} />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--text-muted)', marginBottom: '8px' }}>Overall Consistency Score</div>
                                        <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '28px', fontWeight: '700', color: scoreColor, marginBottom: '8px' }}>{gradeLabel}</div>
                                        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.65', maxWidth: '480px' }}>
                                            {result.overallScore >= 75
                                                ? 'Your interview answers are well-aligned with your resume. Interviewers will find a coherent narrative across both.'
                                                : result.overallScore >= 45
                                                    ? 'Some overlap but several gaps exist. A few key resume claims are missing from your answers — see recommendations below.'
                                                    : 'Your answers have low alignment with your resume. Focus on bridging the gap by referencing specific projects, metrics, and skills listed in your resume.'}
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                                            <span className="tag tag-violet">📊 {result.checkResults.length} answer{result.checkResults.length !== 1 ? 's' : ''} analyzed</span>
                                            <span className="tag tag-cyan">🔑 {result.topMatches.length} matched keywords</span>
                                            <span className="tag tag-amber">⚠️ {result.topGaps.length} keyword gaps</span>
                                        </div>
                                    </div>
                                    <button onClick={resetAll} className="btn btn-secondary btn-sm">← Edit Inputs</button>
                                </div>
                            </div>

                            {/* Summary row: top matches / gaps / new metrics */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '28px' }}>
                                <div className="glass-card">
                                    <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-green)', marginBottom: '14px' }}>✅ Matched Keywords</div>
                                    <KeywordCloud keywords={result.topMatches} color="var(--accent-green)" emptyMsg="No common keywords found" />
                                </div>
                                <div className="glass-card">
                                    <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: '#f87171', marginBottom: '14px' }}>❌ Resume Keywords Missing</div>
                                    <KeywordCloud keywords={result.topGaps} color="#f87171" emptyMsg="Great — no significant gaps!" />
                                </div>
                                <div className="glass-card">
                                    <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-cyan)', marginBottom: '14px' }}>💡 New Metrics in Answers</div>
                                    <KeywordCloud keywords={result.allNewMetrics} color="var(--accent-cyan)" emptyMsg="No new metrics found" />
                                    {result.allNewMetrics.length > 0 && (
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '10px', fontStyle: 'italic' }}>Consider adding these to your resume</div>
                                    )}
                                </div>
                            </div>

                            {/* Recommendations */}
                            {result.recommendations.length > 0 && (
                                <div className="glass-card" style={{ marginBottom: '28px', background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(124,58,237,0.06))' }}>
                                    <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🎯 AI Recommendations</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {result.recommendations.map((r, i) => (
                                            <div key={i} style={{ display: 'flex', gap: '14px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                                                <span style={{ fontSize: '22px', flexShrink: 0 }}>{r.icon}</span>
                                                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.65' }}>{r.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Per-answer breakdown */}
                            <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>📋 Per-Answer Breakdown</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
                                {result.checkResults.map((r, i) => (
                                    <div
                                        key={i}
                                        className="glass-card"
                                        style={{ cursor: 'pointer', border: `1px solid ${activeCard === i ? r.consistencyColor + '50' : 'var(--border)'}`, transition: 'all 0.3s' }}
                                        onClick={() => setActiveCard(activeCard === i ? null : i)}
                                    >
                                        {/* Card header */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px', gap: '12px' }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Answer {i + 1}{r.question ? ` · ${r.question.substring(0, 55)}${r.question.length > 55 ? '...' : ''}` : ''}</div>
                                                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6', fontStyle: 'italic' }}>
                                                    &quot;{r.answer.substring(0, 120)}{r.answer.length > 120 ? '…' : ''}&quot;
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'center', flexShrink: 0 }}>
                                                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '32px', fontWeight: '700', color: r.consistencyColor }}>{r.score}</div>
                                                <div style={{ fontSize: '10px', color: r.consistencyColor, fontWeight: '700', textTransform: 'uppercase' }}>{r.consistencyLabel}</div>
                                            </div>
                                        </div>

                                        {/* Score bar */}
                                        <ProgressBar value={r.score} color={r.consistencyColor} />

                                        {/* Quick metric pills */}
                                        <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                                            <span className="tag tag-green" style={{ fontSize: '11px' }}>✅ {r.matched.length} matches</span>
                                            <span className="tag tag-red" style={{ fontSize: '11px' }}>❌ {r.missed.length} gaps</span>
                                            {r.flags.length > 0 && <span className="tag tag-amber" style={{ fontSize: '11px' }}>⚠️ {r.flags.length} flag{r.flags.length !== 1 ? 's' : ''}</span>}
                                            <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--text-muted)' }}>{activeCard === i ? '▲ collapse' : '▼ expand'}</span>
                                        </div>

                                        {/* Expanded detail */}
                                        {activeCard === i && (
                                            <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                                                    <div>
                                                        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-green)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>✅ Keywords Matched</div>
                                                        <KeywordCloud keywords={r.matched} color="var(--accent-green)" emptyMsg="No common keywords" />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '12px', fontWeight: '700', color: '#f87171', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>❌ Resume Keywords Missing from Answer</div>
                                                        <KeywordCloud keywords={r.missed} color="#f87171" emptyMsg="None — great!" />
                                                    </div>
                                                </div>

                                                {r.flags.length > 0 && (
                                                    <div>
                                                        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>🚩 Flags</div>
                                                        {r.flags.map((f, fi) => <FlagBadge key={fi} flag={f} />)}
                                                    </div>
                                                )}

                                                {r.newMetrics.length > 0 && (
                                                    <div style={{ marginTop: '12px' }}>
                                                        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>💡 New Metrics in This Answer (Not in Resume)</div>
                                                        <KeywordCloud keywords={r.newMetrics} color="var(--accent-cyan)" emptyMsg="" />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Resume sections detected */}
                            {Object.keys(result.resumeSections).length > 0 && (
                                <div className="glass-card" style={{ marginBottom: '28px' }}>
                                    <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>📄 Resume Sections Detected</div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                        {Object.keys(result.resumeSections).map((sec, i) => (
                                            <span key={i} className="tag tag-violet" style={{ textTransform: 'capitalize', fontSize: '12px' }}>
                                                {sec === 'experience' ? '💼' : sec === 'skills' ? '🛠️' : sec === 'education' ? '🎓' : sec === 'projects' ? '🚀' : sec === 'certifications' ? '🏅' : sec === 'summary' ? '👤' : '📋'} {sec}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Actions */}
                            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', paddingBottom: '20px' }}>
                                <button onClick={resetAll} className="btn btn-secondary">← Start Over</button>
                                <Link href="/interview" className="btn btn-primary">🎙️ Practice Interview</Link>
                                <Link href="/results?demo=1" className="btn btn-cyan">📊 View Results Page</Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
