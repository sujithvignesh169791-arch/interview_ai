'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

// ─── Data: Skill Domains ─────────────────────────────────────────────────────
const SKILL_DOMAINS = [
    { id: 'communication', label: 'Communication & Clarity', icon: '🗣️', color: 'var(--accent-cyan)' },
    { id: 'structure', label: 'Answer Structure (STAR)', icon: '🏗️', color: 'var(--accent-amber)' },
    { id: 'confidence', label: 'Confidence & Presence', icon: '💪', color: 'var(--accent-violet-light)' },
    { id: 'technical', label: 'Technical Depth', icon: '💻', color: 'var(--accent-green)' },
    { id: 'leadership', label: 'Leadership & Influence', icon: '👥', color: 'var(--accent-pink)' },
    { id: 'problemsolving', label: 'Problem Solving', icon: '🧩', color: '#fb923c' },
];

// ─── Data: Full Course Library ────────────────────────────────────────────────
const ALL_COURSES = [
    // Communication
    { id: 'c1', skill: 'communication', phase: 1, icon: '🎓', platform: 'Coursera', title: 'Communication Skills for Engineers', duration: '6 hrs', level: 'Beginner', free: true, rating: 4.8, enrolled: '120k', url: '#', outcome: 'Deliver concise, confident spoken & written communication' },
    { id: 'c2', skill: 'communication', phase: 2, icon: '🎤', platform: 'edX', title: 'Public Speaking & Executive Presence', duration: '8 hrs', level: 'Intermediate', free: true, rating: 4.7, enrolled: '85k', url: '#', outcome: 'Command the room and project executive-level confidence' },
    { id: 'c3', skill: 'communication', phase: 3, icon: '📣', platform: 'LinkedIn Learning', title: 'Storytelling for Leaders', duration: '3 hrs', level: 'Advanced', free: false, rating: 4.9, enrolled: '42k', url: '#', outcome: 'Craft compelling narratives that resonate and persuade' },
    // Structure
    { id: 's1', skill: 'structure', phase: 1, icon: '⭐', platform: 'Udemy', title: 'Master the STAR Interview Method', duration: '4 hrs', level: 'Beginner', free: false, rating: 4.6, enrolled: '230k', url: '#', outcome: 'Structure any behavioral answer using STAR flawlessly' },
    { id: 's2', skill: 'structure', phase: 2, icon: '📐', platform: 'Coursera', title: 'Structured Problem Solving Frameworks', duration: '5 hrs', level: 'Intermediate', free: true, rating: 4.5, enrolled: '67k', url: '#', outcome: 'Apply McKinsey & MECE frameworks to any question' },
    { id: 's3', skill: 'structure', phase: 3, icon: '🔬', platform: 'edX', title: 'Case Interview Mastery', duration: '12 hrs', level: 'Advanced', free: false, rating: 4.8, enrolled: '55k', url: '#', outcome: 'Crack cases at MBB-level with structured precision' },
    // Confidence
    { id: 'co1', skill: 'confidence', phase: 1, icon: '🎥', platform: 'LinkedIn Learning', title: 'Video Interview Confidence & Body Language', duration: '3 hrs', level: 'Beginner', free: false, rating: 4.7, enrolled: '95k', url: '#', outcome: 'Project confidence on camera with proper posture & eye contact' },
    { id: 'co2', skill: 'confidence', phase: 2, icon: '🧘', platform: 'Coursera', title: 'Science of Well-Being & Confidence', duration: '7 hrs', level: 'Intermediate', free: true, rating: 4.9, enrolled: '310k', url: '#', outcome: 'Build sustainable confidence through psychology-backed habits' },
    { id: 'co3', skill: 'confidence', phase: 3, icon: '🏆', platform: 'Udemy', title: 'Elite Performer Mindset', duration: '5 hrs', level: 'Advanced', free: false, rating: 4.8, enrolled: '38k', url: '#', outcome: 'Perform under high-stakes pressure like top 1% professionals' },
    // Technical
    { id: 't1', skill: 'technical', phase: 1, icon: '🖥️', platform: 'edX', title: 'Computer Science Fundamentals Review', duration: '10 hrs', level: 'Beginner', free: true, rating: 4.6, enrolled: '180k', url: '#', outcome: 'Solidify data structures, algorithms & system concepts' },
    { id: 't2', skill: 'technical', phase: 2, icon: '⚡', platform: 'Coursera', title: 'System Design for Interviews', duration: '9 hrs', level: 'Intermediate', free: false, rating: 4.8, enrolled: '120k', url: '#', outcome: 'Design scalable systems for FAANG-level interviews' },
    { id: 't3', skill: 'technical', phase: 3, icon: '🔧', platform: 'LinkedIn Learning', title: 'Advanced Algorithms & Interview Prep', duration: '14 hrs', level: 'Advanced', free: false, rating: 4.7, enrolled: '77k', url: '#', outcome: 'Solve hard LeetCode problems and pass any coding round' },
    // Leadership
    { id: 'l1', skill: 'leadership', phase: 1, icon: '🧠', platform: 'edX', title: 'Leadership Principles for Professionals', duration: '8 hrs', level: 'Beginner', free: true, rating: 4.7, enrolled: '140k', url: '#', outcome: 'Understand core leadership principles and apply them in answers' },
    { id: 'l2', skill: 'leadership', phase: 2, icon: '🌐', platform: 'Coursera', title: 'Inspiring & Motivating Individuals', duration: '6 hrs', level: 'Intermediate', free: false, rating: 4.8, enrolled: '88k', url: '#', outcome: "Demonstrate people leadership that wins interviewers' confidence" },
    { id: 'l3', skill: 'leadership', phase: 3, icon: '🦁', platform: 'Udemy', title: 'Strategic Leadership & Vision', duration: '7 hrs', level: 'Advanced', free: false, rating: 4.9, enrolled: '29k', url: '#', outcome: 'Present a compelling leadership vision suitable for director+ roles' },
    // Problem Solving
    { id: 'p1', skill: 'problemsolving', phase: 1, icon: '🔍', platform: 'Coursera', title: 'Critical Thinking & Problem Solving', duration: '5 hrs', level: 'Beginner', free: true, rating: 4.6, enrolled: '200k', url: '#', outcome: 'Apply structured critical thinking to any interview question' },
    { id: 'p2', skill: 'problemsolving', phase: 2, icon: '📊', platform: 'edX', title: 'Data-Driven Decision Making', duration: '6 hrs', level: 'Intermediate', free: true, rating: 4.7, enrolled: '105k', url: '#', outcome: 'Back answers with data-driven reasoning, not gut feel' },
    { id: 'p3', skill: 'problemsolving', phase: 3, icon: '🚀', platform: 'LinkedIn Learning', title: 'Executive Problem Solving Playbook', duration: '4 hrs', level: 'Advanced', free: false, rating: 4.8, enrolled: '33k', url: '#', outcome: 'Tackle ambiguous, open-ended senior executive interview scenarios' },
];

const PHASE_META = [
    { phase: 1, label: 'Foundation', desc: 'Build your core skills', icon: '🌱', color: 'var(--accent-cyan)', bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.25)' },
    { phase: 2, label: 'Development', desc: 'Deepen & apply your skills', icon: '⚡', color: 'var(--accent-amber)', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' },
    { phase: 3, label: 'Mastery', desc: 'Achieve expert-level performance', icon: '🏆', color: 'var(--accent-green)', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)' },
];

const MILESTONES = [
    { id: 'first_course', icon: '🎯', title: 'First Step', desc: 'Complete your first course', xp: 50 },
    { id: 'phase1', icon: '🌱', title: 'Foundation Complete', desc: 'Finish all Phase 1 courses', xp: 150 },
    { id: 'perfect_skill', icon: '⭐', title: 'Skill Mastered', desc: 'Complete all 3 courses in one skill area', xp: 200 },
    { id: 'phase2', icon: '⚡', title: 'Developer', desc: 'Finish all Phase 2 courses', xp: 300 },
    { id: 'all_courses', icon: '🏆', title: 'Roadmap Complete', desc: 'Complete all courses on the roadmap', xp: 500 },
    { id: 'consistency', icon: '🔥', title: '7-Day Streak', desc: 'Study 7 days in a row', xp: 100 },
];

const ROLES = ['Software Engineer', 'Data Scientist', 'Product Manager', 'UI/UX Designer', 'Marketing Manager', 'Business Analyst'];
const SENIORITY = ['Entry Level (0-2 yrs)', 'Mid Level (2-5 yrs)', 'Senior Level (5-10 yrs)', 'Leadership (10+ yrs)'];

// ─── Role-based skill weight presets ─────────────────────────────────────────
const ROLE_PRESETS = {
    'Software Engineer': { communication: 65, structure: 70, confidence: 60, technical: 30, leadership: 55, problemsolving: 45 },
    'Data Scientist': { communication: 60, structure: 65, confidence: 55, technical: 25, leadership: 50, problemsolving: 35 },
    'Product Manager': { communication: 45, structure: 50, confidence: 40, technical: 60, leadership: 35, problemsolving: 40 },
    'UI/UX Designer': { communication: 50, structure: 60, confidence: 50, technical: 65, leadership: 55, problemsolving: 45 },
    'Marketing Manager': { communication: 40, structure: 55, confidence: 45, technical: 70, leadership: 40, problemsolving: 50 },
    'Business Analyst': { communication: 55, structure: 45, confidence: 50, technical: 55, leadership: 45, problemsolving: 40 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getGapColor(score) {
    if (score >= 80) return 'var(--accent-green)';
    if (score >= 60) return 'var(--accent-amber)';
    return '#f87171';
}
function getGapLabel(score) {
    if (score >= 80) return 'Strong';
    if (score >= 60) return 'Developing';
    return 'Priority Gap';
}
function totalXP(completed) {
    return completed.length * 40;
}
function getLevel(xp) {
    if (xp >= 800) return { level: 5, title: 'Interview Expert', color: 'var(--accent-green)' };
    if (xp >= 500) return { level: 4, title: 'Interview Pro', color: 'var(--accent-cyan)' };
    if (xp >= 280) return { level: 3, title: 'Skilled Candidate', color: 'var(--accent-violet-light)' };
    if (xp >= 120) return { level: 2, title: 'Rising Candidate', color: 'var(--accent-amber)' };
    return { level: 1, title: 'Beginner', color: '#94a3b8' };
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function AnimatedBar({ value, color, height = 8 }) {
    const [w, setW] = useState(0);
    useEffect(() => { const t = setTimeout(() => setW(value), 500); return () => clearTimeout(t); }, [value]);
    return (
        <div style={{ height, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${w}%`, background: color, borderRadius: 4, transition: 'width 1.1s cubic-bezier(0.4,0,0.2,1)' }} />
        </div>
    );
}

function XPBar({ xp, nextXP }) {
    const pct = Math.min(100, Math.round((xp % 160) / 1.6));
    const [w, setW] = useState(0);
    useEffect(() => { const t = setTimeout(() => setW(pct), 600); return () => clearTimeout(t); }, [pct]);
    return (
        <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
            <div style={{ height: '100%', width: `${w}%`, background: 'linear-gradient(90deg, var(--accent-violet), var(--accent-cyan))', borderRadius: 3, transition: 'width 1.4s ease', boxShadow: '0 0 8px rgba(124,58,237,0.6)' }} />
        </div>
    );
}

function CourseCard({ course, completed, onToggle }) {
    const done = completed.includes(course.id);
    const domainColor = SKILL_DOMAINS.find(d => d.id === course.skill)?.color || 'var(--accent-violet-light)';
    return (
        <div style={{
            display: 'flex', gap: 16, alignItems: 'flex-start',
            background: done ? 'rgba(16,185,129,0.06)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${done ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
            borderRadius: 14, padding: '18px 20px', transition: 'all 0.3s',
            opacity: done ? 0.85 : 1,
        }}>
            {/* Checkbox */}
            <button
                onClick={() => onToggle(course.id)}
                style={{
                    width: 28, height: 28, borderRadius: 8, border: `2px solid ${done ? 'var(--accent-green)' : 'var(--border)'}`,
                    background: done ? 'var(--accent-green)' : 'transparent', cursor: 'pointer', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                    transition: 'all 0.3s', color: '#fff',
                }}
                title={done ? 'Mark incomplete' : 'Mark complete'}
            >{done ? '✓' : ''}</button>

            {/* Icon */}
            <div style={{ width: 48, height: 48, borderRadius: 12, background: `${domainColor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0, border: `1px solid ${domainColor}33` }}>{course.icon}</div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-muted)', marginBottom: 4 }}>{course.platform}</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4, color: done ? 'var(--text-secondary)' : 'var(--text-primary)', textDecoration: done ? 'line-through' : 'none' }}>{course.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 8 }}>🎯 {course.outcome}</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>⏱ {course.duration}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>📊 {course.level}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>⭐ {course.rating}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>👥 {course.enrolled}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 100, background: course.free ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)', color: course.free ? 'var(--accent-green)' : 'var(--accent-amber)', border: `1px solid ${course.free ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}` }}>{course.free ? '✓ Free' : 'Paid'}</span>
                    {done && <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-green)' }}>+40 XP ✓</span>}
                </div>
            </div>

            {/* CTA */}
            <button style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text-secondary)', borderRadius: 10, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0, fontFamily: 'Inter, sans-serif' }}>
                {done ? '↩ Revisit' : 'View →'}
            </button>
        </div>
    );
}

function MilestoneCard({ milestone, unlocked }) {
    return (
        <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '20px 14px',
            background: unlocked ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${unlocked ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
            borderRadius: 16, transition: 'all 0.3s', opacity: unlocked ? 1 : 0.5,
        }}>
            <div style={{ fontSize: 32, marginBottom: 8, filter: unlocked ? 'none' : 'grayscale(1)', transition: 'filter 0.3s' }}>{milestone.icon}</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, color: unlocked ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{milestone.title}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.4 }}>{milestone.desc}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: unlocked ? 'var(--accent-green)' : 'var(--text-muted)' }}>{unlocked ? `+${milestone.xp} XP ✓` : `${milestone.xp} XP`}</div>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function RoadmapPage() {
    const [step, setStep] = useState('assess'); // 'assess' | 'roadmap'
    const [role, setRole] = useState('Software Engineer');
    const [seniority, setSeniority] = useState('Mid Level (2-5 yrs)');
    const [scores, setScores] = useState({
        communication: 65, structure: 50, confidence: 60, technical: 40, leadership: 70, problemsolving: 55,
    });
    const [completed, setCompleted] = useState([]);
    const [activePhase, setActivePhase] = useState('all');
    const [activeSkill, setActiveSkill] = useState('all');
    const [activeView, setActiveView] = useState('courses'); // 'courses' | 'milestones' | 'progress'
    const [loadedFromSession, setLoadedFromSession] = useState(false);
    const [generating, setGenerating] = useState(false);
    // Server-computed progress (XP, milestones, levelInfo)
    const [serverProgress, setServerProgress] = useState(null);

    // Try to load last session scores
    useEffect(() => {
        try {
            const stored = localStorage.getItem('lastSession');
            if (stored) {
                const session = JSON.parse(stored);
                const m = session.metrics || {};
                const vals = Object.values(m);
                if (vals.length > 0) {
                    const avg = (key) => vals.length ? Math.round(vals.reduce((s, x) => s + (x[key] || 0), 0) / vals.length) : 60;
                    setScores({
                        communication: avg('clarity'),
                        structure: avg('structure'),
                        confidence: avg('confidence'),
                        technical: avg('content'),
                        leadership: Math.round((avg('clarity') + avg('confidence')) / 2),
                        problemsolving: avg('content'),
                    });
                    if (session.config?.role && ROLES.includes(session.config.role)) setRole(session.config.role);
                    if (session.config?.experience && SENIORITY.includes(session.config.experience)) setSeniority(session.config.experience);
                    setLoadedFromSession(true);
                }
            }
        } catch (e) { }
        // Load saved progress from API
        fetch('/api/roadmap/progress?sessionId=default')
            .then(r => r.json())
            .then(json => {
                if (json.success) {
                    setCompleted(json.data.completedCourseIds || []);
                    setServerProgress(json.data);
                }
            })
            .catch(() => {
                // Fallback to localStorage
                try {
                    const saved = localStorage.getItem('roadmapProgress');
                    if (saved) setCompleted(JSON.parse(saved));
                } catch (e) { }
            });
    }, []);

    // Toggle course completion via API
    const toggleCourse = async (id) => {
        const isCompleting = !completed.includes(id);
        // Optimistic UI update
        setCompleted(prev => isCompleting ? [...prev, id] : prev.filter(x => x !== id));
        try {
            const res = await fetch('/api/roadmap/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: 'default',
                    action: isCompleting ? 'complete' : 'uncomplete',
                    courseId: id,
                }),
            });
            const json = await res.json();
            if (json.success) {
                setCompleted(json.data.completedCourseIds);
                setServerProgress(json.data);
            }
        } catch (e) {
            // Persist locally as fallback
            try { localStorage.setItem('roadmapProgress', JSON.stringify(completed)); } catch (_) { }
        }
    };

    // Generate roadmap via API
    const generateRoadmap = async () => {
        setGenerating(true);
        try {
            await fetch('/api/roadmap/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role, seniority, skillScores: scores }),
            });
        } catch (e) { /* non-blocking, UI still works */ }
        setGenerating(false);
        setStep('roadmap');
    };

    // Reset progress via API
    const resetProgress = async () => {
        if (!confirm('Reset all progress? This cannot be undone.')) return;
        try {
            await fetch('/api/roadmap/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId: 'default', action: 'reset' }),
            });
        } catch (e) { }
        setCompleted([]);
        setServerProgress(null);
        localStorage.removeItem('roadmapProgress');
    };

    // Derived values (use server progress when available, else compute locally)
    const sp = serverProgress;
    const xp = sp ? sp.xp : totalXP(completed);
    const levelInfo = sp
        ? { level: sp.level, title: sp.levelTitle, color: getLevel(sp.xp).color }
        : getLevel(totalXP(completed));
    const unlockedMilestones = sp ? sp.unlockedMilestones : [];
    const phase1Done = ALL_COURSES.filter(c => c.phase === 1).every(c => completed.includes(c.id));
    const phase2Done = ALL_COURSES.filter(c => c.phase === 2).every(c => completed.includes(c.id));
    const allDone = ALL_COURSES.every(c => completed.includes(c.id));

    // sorted priorities: lowest score first
    const prioritySkills = [...SKILL_DOMAINS].sort((a, b) => (scores[a.id] || 0) - (scores[b.id] || 0));

    // filter courses
    const visibleCourses = ALL_COURSES.filter(c => {
        if (activePhase !== 'all' && c.phase !== parseInt(activePhase)) return false;
        if (activeSkill !== 'all' && c.skill !== activeSkill) return false;
        return true;
    });

    const completedCount = completed.length;
    const totalCount = ALL_COURSES.length;
    const overallPct = Math.round((completedCount / totalCount) * 100);

    // ── ASSESSMENT STEP ──
    if (step === 'assess') {
        return (
            <>
                <div className="mesh-bg" />
                <nav className="navbar">
                    <div className="navbar-inner">
                        <Link href="/" className="navbar-logo"><div className="logo-icon">🤖</div>InterviewAI</Link>
                        <div className="navbar-links">
                            <Link href="/interview" className="navbar-link">Practice</Link>
                            <Link href="/dashboard" className="navbar-link">Dashboard</Link>
                            <Link href="/consistency" className="navbar-link">Consistency</Link>
                        </div>
                        <Link href="/interview" className="btn btn-primary btn-sm">🎙️ Practice Now</Link>
                    </div>
                </nav>

                <div className="page-wrapper">
                    <div style={{ maxWidth: '860px', margin: '0 auto' }}>
                        <div className="page-header animate-fade-up">
                            <div className="section-tag" style={{ display: 'inline-flex', marginBottom: 12 }}>🗺️ Learning Roadmap</div>
                            <h1 className="page-title">Your Personalized Learning Roadmap</h1>
                            <p className="page-subtitle">We&apos;ll build a custom curriculum based on your skill gaps and target role</p>
                        </div>

                        {loadedFromSession && (
                            <div className="glass-card animate-fade-up" style={{ marginBottom: 24, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', display: 'flex', gap: 14, alignItems: 'center' }}>
                                <span style={{ fontSize: 28 }}>✅</span>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Skills imported from your last session</div>
                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>We&apos;ve pre-filled your skill levels based on your most recent interview performance. Adjust below if needed.</div>
                                </div>
                            </div>
                        )}

                        {/* Role & Seniority */}
                        <div className="glass-card animate-fade-up" style={{ marginBottom: 24 }}>
                            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>🎯 Target Profile</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                                <div>
                                    <label className="form-label">Target Role</label>
                                    <select className="form-select" value={role} onChange={e => { setRole(e.target.value); const p = ROLE_PRESETS[e.target.value]; if (p) setScores(p); }}>
                                        {ROLES.map(r => <option key={r}>{r}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="form-label">Seniority Level</label>
                                    <select className="form-select" value={seniority} onChange={e => setSeniority(e.target.value)}>
                                        {SENIORITY.map(s => <option key={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Skill Sliders */}
                        <div className="glass-card animate-fade-up" style={{ marginBottom: 28 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                                <div style={{ fontSize: 16, fontWeight: 700 }}>📊 Rate Your Current Skill Levels</div>
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Drag sliders to reflect your confidence</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                                {SKILL_DOMAINS.map(domain => {
                                    const score = scores[domain.id] || 50;
                                    const label = getGapLabel(score);
                                    const color = getGapColor(score);
                                    return (
                                        <div key={domain.id}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                                    <span style={{ fontSize: 20 }}>{domain.icon}</span>
                                                    <div>
                                                        <div style={{ fontSize: 14, fontWeight: 700 }}>{domain.label}</div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
                                                    </div>
                                                </div>
                                                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 700, color, minWidth: 50, textAlign: 'right' }}>{score}%</div>
                                            </div>
                                            <input type="range" min={0} max={100} step={5} value={score}
                                                onChange={e => setScores(prev => ({ ...prev, [domain.id]: parseInt(e.target.value) }))}
                                                style={{ width: '100%', accentColor: domain.color, cursor: 'pointer', height: 6 }}
                                            />
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Beginner</span>
                                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Expert</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Preview of what will be generated */}
                        <div className="glass-card animate-fade-up" style={{ marginBottom: 28, background: 'linear-gradient(135deg, rgba(124,58,237,0.1), rgba(6,182,212,0.06))' }}>
                            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>🔮 Your Roadmap Preview</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                                {PHASE_META.map(p => {
                                    const pCourses = ALL_COURSES.filter(c => c.phase === p.phase);
                                    return (
                                        <div key={p.phase} style={{ padding: 16, background: p.bg, border: `1px solid ${p.border}`, borderRadius: 14, textAlign: 'center' }}>
                                            <div style={{ fontSize: 28, marginBottom: 6 }}>{p.icon}</div>
                                            <div style={{ fontWeight: 700, fontSize: 14, color: p.color, marginBottom: 4 }}>Phase {p.phase}: {p.label}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{pCourses.length} courses · {pCourses.reduce((s, c) => s + parseInt(c.duration), 0)} hrs total</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
                                <span className="tag tag-violet">📚 {ALL_COURSES.length} Total Courses</span>
                                <span className="tag tag-cyan">⏱ {ALL_COURSES.reduce((s, c) => s + parseInt(c.duration), 0)} Learning Hours</span>
                                <span className="tag tag-green">🏆 {MILESTONES.reduce((s, m) => s + m.xp, 0)} XP to Earn</span>
                            </div>
                        </div>

                        <div style={{ textAlign: 'center' }}>
                            <button className="btn btn-primary btn-lg" onClick={generateRoadmap} disabled={generating} style={{ minWidth: 260 }}>
                                {generating ? '⏳ Generating...' : '🚀 Generate My Roadmap →'}
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    // ── ROADMAP STEP ──
    return (
        <>
            <div className="mesh-bg" />
            <nav className="navbar">
                <div className="navbar-inner">
                    <Link href="/" className="navbar-logo"><div className="logo-icon">🤖</div>InterviewAI</Link>
                    <div className="navbar-links">
                        <Link href="/interview" className="navbar-link">Practice</Link>
                        <Link href="/dashboard" className="navbar-link">Dashboard</Link>
                        <Link href="/consistency" className="navbar-link">Consistency</Link>
                    </div>
                    <button onClick={() => setStep('assess')} className="btn btn-secondary btn-sm">← Reassess Skills</button>
                </div>
            </nav>

            <div className="page-wrapper">
                <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

                    {/* Header */}
                    <div className="page-header animate-fade-up">
                        <div className="section-tag" style={{ display: 'inline-flex', marginBottom: 12 }}>🗺️ Your Roadmap</div>
                        <h1 className="page-title">{role} Learning Path</h1>
                        <p className="page-subtitle">{seniority} · Personalized to your skill gaps</p>
                    </div>

                    {/* ── XP / Level Card ─────────────────────────────────────────── */}
                    <div className="glass-card animate-fade-up" style={{ marginBottom: 24, background: 'linear-gradient(135deg, rgba(124,58,237,0.18), rgba(6,182,212,0.1))', border: `1px solid ${levelInfo.color}30` }}>
                        <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
                            {/* Level badge */}
                            <div style={{ textAlign: 'center', minWidth: 100 }}>
                                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 48, fontWeight: 700, color: levelInfo.color, lineHeight: 1 }}>Lv.{levelInfo.level}</div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: levelInfo.color, marginTop: 4 }}>{levelInfo.title}</div>
                            </div>

                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                    <span style={{ fontSize: 14, fontWeight: 700 }}>⚡ {xp} XP earned</span>
                                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{completedCount} / {totalCount} courses</span>
                                </div>
                                <XPBar xp={xp} />
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                                    {totalCount - completedCount} courses remaining · {Math.round(((totalCount - completedCount) * (ALL_COURSES.reduce((s, c) => s + parseInt(c.duration), 0) / totalCount)))} hrs estimated
                                </div>
                            </div>

                            {/* Overall progress circle */}
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto' }}>
                                    <svg width={80} height={80} style={{ transform: 'rotate(-90deg)' }}>
                                        <circle cx={40} cy={40} r={32} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={8} />
                                        <circle cx={40} cy={40} r={32} fill="none" stroke={levelInfo.color} strokeWidth={8} strokeLinecap="round"
                                            strokeDasharray={2 * Math.PI * 32}
                                            strokeDashoffset={2 * Math.PI * 32 - (overallPct / 100) * 2 * Math.PI * 32}
                                            style={{ transition: 'stroke-dashoffset 1.4s ease' }}
                                        />
                                    </svg>
                                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, color: levelInfo.color }}>{overallPct}%</div>
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Complete</div>
                            </div>
                        </div>
                    </div>

                    {/* ── Priority Skills ──────────────────────────────────────────── */}
                    <div className="glass-card animate-fade-up" style={{ marginBottom: 24 }}>
                        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>🎯 Skill Gap Analysis — Priority Order</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            {prioritySkills.map((domain, i) => {
                                const score = scores[domain.id] || 0;
                                const color = getGapColor(score);
                                const domainCourses = ALL_COURSES.filter(c => c.skill === domain.id);
                                const doneCount = domainCourses.filter(c => completed.includes(c.id)).length;
                                const pct = Math.round((doneCount / domainCourses.length) * 100);
                                return (
                                    <div key={domain.id} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: i < 2 ? 'rgba(239,68,68,0.15)' : i < 4 ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: i < 2 ? '#f87171' : i < 4 ? 'var(--accent-amber)' : 'var(--accent-green)', flexShrink: 0 }}>{i + 1}</div>
                                        <span style={{ fontSize: 18, flexShrink: 0 }}>{domain.icon}</span>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                                <span style={{ fontSize: 13, fontWeight: 600 }}>{domain.label}</span>
                                                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{doneCount}/{domainCourses.length} done</span>
                                                    <span style={{ fontSize: 13, fontWeight: 700, color }}>{score}%</span>
                                                </div>
                                            </div>
                                            <AnimatedBar value={score} color={color} />
                                            <div style={{ marginTop: 4 }}>
                                                <AnimatedBar value={pct} color={domain.color} height={3} />
                                            </div>
                                        </div>
                                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 100, background: `${color}18`, color, border: `1px solid ${color}30`, flexShrink: 0, minWidth: 80, textAlign: 'center' }}>{getGapLabel(score)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ── Tab navigation: Courses / Milestones / Progress ──────────── */}
                    <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 28, gap: 0 }}>
                        {[['courses', '📚 Courses'], ['milestones', '🏆 Milestones'], ['progress', '📈 My Progress']].map(([key, label]) => (
                            <button key={key} onClick={() => setActiveView(key)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '12px 20px', color: activeView === key ? 'var(--accent-violet-light)' : 'var(--text-secondary)', fontWeight: activeView === key ? 700 : 500, fontFamily: 'Inter, sans-serif', fontSize: 13, borderBottom: activeView === key ? '2px solid var(--accent-violet-light)' : '2px solid transparent', transition: 'all 0.2s', marginBottom: -1, whiteSpace: 'nowrap' }}>
                                {label}
                            </button>
                        ))}
                    </div>

                    {/* ── COURSES VIEW ─────────────────────────────────────────────── */}
                    {activeView === 'courses' && (
                        <div className="animate-fade-up">
                            {/* Filters */}
                            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Phase:</span>
                                {[['all', '🌐 All'], ['1', '🌱 Foundation'], ['2', '⚡ Development'], ['3', '🏆 Mastery']].map(([val, label]) => (
                                    <button key={val} onClick={() => setActivePhase(val)} style={{ padding: '6px 14px', borderRadius: 100, border: `1px solid ${activePhase === val ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`, background: activePhase === val ? 'rgba(124,58,237,0.12)' : 'transparent', color: activePhase === val ? 'var(--accent-violet-light)' : 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif', transition: 'all 0.2s' }}>{label}</button>
                                ))}
                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginLeft: 8 }}>Skill:</span>
                                <select style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontFamily: 'Inter, sans-serif', outline: 'none', cursor: 'pointer' }} value={activeSkill} onChange={e => setActiveSkill(e.target.value)}>
                                    <option value="all">All Skills</option>
                                    {SKILL_DOMAINS.map(d => <option key={d.id} value={d.id}>{d.icon} {d.label}</option>)}
                                </select>
                                <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>{visibleCourses.filter(c => completed.includes(c.id)).length}/{visibleCourses.length} completed</span>
                            </div>

                            {/* Grouped by phase */}
                            {PHASE_META.filter(p => activePhase === 'all' || p.phase === parseInt(activePhase)).map(p => {
                                const phaseCourses = visibleCourses.filter(c => c.phase === p.phase);
                                if (!phaseCourses.length) return null;
                                const pDone = phaseCourses.filter(c => completed.includes(c.id)).length;
                                const pPct = Math.round((pDone / phaseCourses.length) * 100);
                                return (
                                    <div key={p.phase} style={{ marginBottom: 36 }}>
                                        {/* Phase header */}
                                        <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px 20px', background: p.bg, border: `1px solid ${p.border}`, borderRadius: 14, marginBottom: 16 }}>
                                            <div style={{ fontSize: 28 }}>{p.icon}</div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 18, fontWeight: 700, color: p.color }}>Phase {p.phase}: {p.label}</div>
                                                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{p.desc}</div>
                                                <AnimatedBar value={pPct} color={p.color} height={4} />
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 700, color: p.color }}>{pDone}/{phaseCourses.length}</div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>completed</div>
                                            </div>
                                            {pDone === phaseCourses.length && <span style={{ fontSize: 24 }}>🎉</span>}
                                        </div>

                                        {/* Course cards */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                            {phaseCourses.map(course => (
                                                <CourseCard key={course.id} course={course} completed={completed} onToggle={toggleCourse} />
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}

                            {visibleCourses.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-secondary)' }}>
                                    <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
                                    <div style={{ fontSize: 16, fontWeight: 600 }}>No courses match your filters</div>
                                    <button onClick={() => { setActivePhase('all'); setActiveSkill('all'); }} style={{ marginTop: 12, background: 'none', border: '1px solid var(--border)', color: 'var(--accent-violet-light)', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>Clear Filters</button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── MILESTONES VIEW ──────────────────────────────────────────── */}
                    {activeView === 'milestones' && (
                        <div className="animate-fade-up">
                            <div className="glass-card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(124,58,237,0.06))' }}>
                                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                                    <span style={{ fontSize: 40 }}>🏆</span>
                                    <div>
                                        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Achievement System</div>
                                        <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Complete milestones to earn XP and level up your profile. Unlocked: {unlockedMilestones.length}/{MILESTONES.length}</div>
                                    </div>
                                    <div style={{ marginLeft: 'auto', textAlign: 'center' }}>
                                        <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 30, fontWeight: 700, color: 'var(--accent-amber)' }}>{xp}</div>
                                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total XP</div>
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                                {MILESTONES.map(m => <MilestoneCard key={m.id} milestone={m} unlocked={unlockedMilestones.includes(m.id)} />)}
                            </div>
                        </div>
                    )}

                    {/* ── PROGRESS VIEW ─────────────────────────────────────────────── */}
                    {activeView === 'progress' && (
                        <div className="animate-fade-up">
                            {/* Summary cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                                {[
                                    { icon: '📚', label: 'Completed', value: completedCount, color: 'var(--accent-green)' },
                                    { icon: '⚡', label: 'XP Earned', value: xp, color: 'var(--accent-violet-light)' },
                                    { icon: '🏅', label: 'Milestones', value: `${unlockedMilestones.length}/${MILESTONES.length}`, color: 'var(--accent-amber)' },
                                    { icon: '📈', label: 'Completion', value: `${overallPct}%`, color: 'var(--accent-cyan)' },
                                ].map((s, i) => (
                                    <div key={i} className="glass-card" style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: 28, marginBottom: 8 }}>{s.icon}</div>
                                        <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
                                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{s.label}</div>
                                    </div>
                                ))}
                            </div>

                            {/* Per-skill progress */}
                            <div className="glass-card" style={{ marginBottom: 24 }}>
                                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>📊 Progress by Skill Area</div>
                                {SKILL_DOMAINS.map(domain => {
                                    const domainCourses = ALL_COURSES.filter(c => c.skill === domain.id);
                                    const doneCount = domainCourses.filter(c => completed.includes(c.id)).length;
                                    const pct = Math.round((doneCount / domainCourses.length) * 100);
                                    return (
                                        <div key={domain.id} style={{ marginBottom: 18 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                                <span style={{ fontSize: 13, fontWeight: 600 }}>{domain.icon} {domain.label}</span>
                                                <div style={{ display: 'flex', gap: 12 }}>
                                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{doneCount}/{domainCourses.length} courses</span>
                                                    <span style={{ fontSize: 13, fontWeight: 700, color: domain.color }}>{pct}%</span>
                                                </div>
                                            </div>
                                            <AnimatedBar value={pct} color={domain.color} />
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Per-phase progress */}
                            <div className="glass-card" style={{ marginBottom: 24 }}>
                                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>🗺️ Progress by Phase</div>
                                {PHASE_META.map(p => {
                                    const pCourses = ALL_COURSES.filter(c => c.phase === p.phase);
                                    const pDone = pCourses.filter(c => completed.includes(c.id)).length;
                                    const pPct = Math.round((pDone / pCourses.length) * 100);
                                    return (
                                        <div key={p.phase} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px', background: p.bg, border: `1px solid ${p.border}`, borderRadius: 14, marginBottom: 12 }}>
                                            <span style={{ fontSize: 28 }}>{p.icon}</span>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                                    <span style={{ fontWeight: 700, fontSize: 14, color: p.color }}>Phase {p.phase}: {p.label}</span>
                                                    <span style={{ fontSize: 13, fontWeight: 700, color: p.color }}>{pDone}/{pCourses.length}</span>
                                                </div>
                                                <AnimatedBar value={pPct} color={p.color} />
                                            </div>
                                            {pDone === pCourses.length && <span style={{ fontSize: 22 }}>✅</span>}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Reset */}
                            <div style={{ textAlign: 'center' }}>
                                <button onClick={resetProgress} style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', borderRadius: 10, padding: '10px 24px', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
                                    🗑️ Reset Progress
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', paddingTop: 24, paddingBottom: 8 }}>
                        <Link href="/interview" className="btn btn-primary">🎙️ Practice Interview</Link>
                        <Link href="/results?demo=1" className="btn btn-secondary">📊 View Results</Link>
                        <Link href="/consistency" className="btn btn-secondary">🔍 Consistency Check</Link>
                    </div>
                </div>
            </div>
        </>
    );
}
