import { NextResponse } from 'next/server';

// ─── Course Library (single source of truth on server) ─────────────────────
const SKILL_DOMAINS = [
    { id: 'communication', label: 'Communication & Clarity', icon: '🗣️', color: '#06b6d4' },
    { id: 'structure', label: 'Answer Structure (STAR)', icon: '🏗️', color: '#f59e0b' },
    { id: 'confidence', label: 'Confidence & Presence', icon: '💪', color: '#8b5cf6' },
    { id: 'technical', label: 'Technical Depth', icon: '💻', color: '#10b981' },
    { id: 'leadership', label: 'Leadership & Influence', icon: '👥', color: '#ec4899' },
    { id: 'problemsolving', label: 'Problem Solving', icon: '🧩', color: '#fb923c' },
];

const ALL_COURSES = [
    // Communication
    { id: 'c1', skill: 'communication', phase: 1, icon: '🎓', platform: 'Coursera', title: 'Communication Skills for Engineers', duration: 6, level: 'Beginner', free: true, rating: 4.8, enrolled: '120k', url: 'https://coursera.org', outcome: 'Deliver concise, confident spoken & written communication', tags: ['speaking', 'clarity', 'professional'] },
    { id: 'c2', skill: 'communication', phase: 2, icon: '🎤', platform: 'edX', title: 'Public Speaking & Executive Presence', duration: 8, level: 'Intermediate', free: true, rating: 4.7, enrolled: '85k', url: 'https://edx.org', outcome: 'Command the room and project executive-level confidence', tags: ['public-speaking', 'presence', 'executive'] },
    { id: 'c3', skill: 'communication', phase: 3, icon: '📣', platform: 'LinkedIn Learning', title: 'Storytelling for Leaders', duration: 3, level: 'Advanced', free: false, rating: 4.9, enrolled: '42k', url: 'https://linkedin.com/learning', outcome: 'Craft compelling narratives that resonate and persuade', tags: ['storytelling', 'leadership', 'persuasion'] },
    // Structure
    { id: 's1', skill: 'structure', phase: 1, icon: '⭐', platform: 'Udemy', title: 'Master the STAR Interview Method', duration: 4, level: 'Beginner', free: false, rating: 4.6, enrolled: '230k', url: 'https://udemy.com', outcome: 'Structure any behavioral answer using STAR flawlessly', tags: ['STAR', 'interview', 'behavioral'] },
    { id: 's2', skill: 'structure', phase: 2, icon: '📐', platform: 'Coursera', title: 'Structured Problem Solving Frameworks', duration: 5, level: 'Intermediate', free: true, rating: 4.5, enrolled: '67k', url: 'https://coursera.org', outcome: 'Apply McKinsey & MECE frameworks to any question', tags: ['frameworks', 'MECE', 'consulting'] },
    { id: 's3', skill: 'structure', phase: 3, icon: '🔬', platform: 'edX', title: 'Case Interview Mastery', duration: 12, level: 'Advanced', free: false, rating: 4.8, enrolled: '55k', url: 'https://edx.org', outcome: 'Crack cases at MBB-level with structured precision', tags: ['case-interview', 'MBB', 'consulting'] },
    // Confidence
    { id: 'co1', skill: 'confidence', phase: 1, icon: '🎥', platform: 'LinkedIn Learning', title: 'Video Interview Confidence & Body Language', duration: 3, level: 'Beginner', free: false, rating: 4.7, enrolled: '95k', url: 'https://linkedin.com/learning', outcome: 'Project confidence on camera with proper posture & eye contact', tags: ['video', 'body-language', 'camera'] },
    { id: 'co2', skill: 'confidence', phase: 2, icon: '🧘', platform: 'Coursera', title: 'Science of Well-Being & Confidence', duration: 7, level: 'Intermediate', free: true, rating: 4.9, enrolled: '310k', url: 'https://coursera.org', outcome: 'Build sustainable confidence through psychology-backed habits', tags: ['psychology', 'wellbeing', 'habits'] },
    { id: 'co3', skill: 'confidence', phase: 3, icon: '🏆', platform: 'Udemy', title: 'Elite Performer Mindset', duration: 5, level: 'Advanced', free: false, rating: 4.8, enrolled: '38k', url: 'https://udemy.com', outcome: 'Perform under high-stakes pressure like top 1% professionals', tags: ['mindset', 'performance', 'pressure'] },
    // Technical
    { id: 't1', skill: 'technical', phase: 1, icon: '🖥️', platform: 'edX', title: 'Computer Science Fundamentals Review', duration: 10, level: 'Beginner', free: true, rating: 4.6, enrolled: '180k', url: 'https://edx.org', outcome: 'Solidify data structures, algorithms & system concepts', tags: ['CS', 'algorithms', 'fundamentals'] },
    { id: 't2', skill: 'technical', phase: 2, icon: '⚡', platform: 'Coursera', title: 'System Design for Interviews', duration: 9, level: 'Intermediate', free: false, rating: 4.8, enrolled: '120k', url: 'https://coursera.org', outcome: 'Design scalable systems for FAANG-level interviews', tags: ['system-design', 'scalability', 'FAANG'] },
    { id: 't3', skill: 'technical', phase: 3, icon: '🔧', platform: 'LinkedIn Learning', title: 'Advanced Algorithms & Interview Prep', duration: 14, level: 'Advanced', free: false, rating: 4.7, enrolled: '77k', url: 'https://linkedin.com/learning', outcome: 'Solve hard LeetCode problems and pass any coding round', tags: ['algorithms', 'LeetCode', 'coding'] },
    // Leadership
    { id: 'l1', skill: 'leadership', phase: 1, icon: '🧠', platform: 'edX', title: 'Leadership Principles for Professionals', duration: 8, level: 'Beginner', free: true, rating: 4.7, enrolled: '140k', url: 'https://edx.org', outcome: 'Understand core leadership principles and apply them in answers', tags: ['leadership', 'principles', 'management'] },
    { id: 'l2', skill: 'leadership', phase: 2, icon: '🌐', platform: 'Coursera', title: 'Inspiring & Motivating Individuals', duration: 6, level: 'Intermediate', free: false, rating: 4.8, enrolled: '88k', url: 'https://coursera.org', outcome: "Demonstrate people leadership that wins interviewers' confidence", tags: ['motivation', 'people', 'leadership'] },
    { id: 'l3', skill: 'leadership', phase: 3, icon: '🦁', platform: 'Udemy', title: 'Strategic Leadership & Vision', duration: 7, level: 'Advanced', free: false, rating: 4.9, enrolled: '29k', url: 'https://udemy.com', outcome: 'Present a compelling leadership vision suitable for director+ roles', tags: ['strategy', 'vision', 'director'] },
    // Problem Solving
    { id: 'p1', skill: 'problemsolving', phase: 1, icon: '🔍', platform: 'Coursera', title: 'Critical Thinking & Problem Solving', duration: 5, level: 'Beginner', free: true, rating: 4.6, enrolled: '200k', url: 'https://coursera.org', outcome: 'Apply structured critical thinking to any interview question', tags: ['critical-thinking', 'problem-solving', 'logic'] },
    { id: 'p2', skill: 'problemsolving', phase: 2, icon: '📊', platform: 'edX', title: 'Data-Driven Decision Making', duration: 6, level: 'Intermediate', free: true, rating: 4.7, enrolled: '105k', url: 'https://edx.org', outcome: 'Back answers with data-driven reasoning, not gut feel', tags: ['data', 'decisions', 'analytics'] },
    { id: 'p3', skill: 'problemsolving', phase: 3, icon: '🚀', platform: 'LinkedIn Learning', title: 'Executive Problem Solving Playbook', duration: 4, level: 'Advanced', free: false, rating: 4.8, enrolled: '33k', url: 'https://linkedin.com/learning', outcome: 'Tackle ambiguous open-ended senior executive scenarios', tags: ['executive', 'ambiguity', 'senior'] },
];

// ─── Role-based priority weights ──────────────────────────────────────────────
const ROLE_WEIGHTS = {
    'Software Engineer': { communication: 0.7, structure: 0.8, confidence: 0.6, technical: 0.3, leadership: 0.6, problemsolving: 0.5 },
    'Data Scientist': { communication: 0.65, structure: 0.7, confidence: 0.55, technical: 0.25, leadership: 0.55, problemsolving: 0.35 },
    'Product Manager': { communication: 0.5, structure: 0.55, confidence: 0.45, technical: 0.6, leadership: 0.35, problemsolving: 0.45 },
    'UI/UX Designer': { communication: 0.55, structure: 0.65, confidence: 0.55, technical: 0.65, leadership: 0.6, problemsolving: 0.5 },
    'Marketing Manager': { communication: 0.45, structure: 0.6, confidence: 0.5, technical: 0.7, leadership: 0.45, problemsolving: 0.55 },
    'Business Analyst': { communication: 0.6, structure: 0.5, confidence: 0.55, technical: 0.6, leadership: 0.5, problemsolving: 0.45 },
};

const DEFAULT_WEIGHTS = { communication: 0.6, structure: 0.65, confidence: 0.55, technical: 0.5, leadership: 0.55, problemsolving: 0.5 };

// ─── Seniority phase unlocking ────────────────────────────────────────────────
const SENIORITY_PHASES = {
    'Entry Level (0-2 yrs)': [1],
    'Mid Level (2-5 yrs)': [1, 2],
    'Senior Level (5-10 yrs)': [1, 2, 3],
    'Leadership (10+ yrs)': [1, 2, 3],
};

// ─── Generate personalized roadmap ────────────────────────────────────────────
function generateRoadmap({ role, seniority, skillScores }) {
    const weights = ROLE_WEIGHTS[role] || DEFAULT_WEIGHTS;
    const allowedPhases = SENIORITY_PHASES[seniority] || [1, 2, 3];

    // Compute gap-weighted priority for each skill
    const skillPriorities = SKILL_DOMAINS.map(domain => {
        const score = skillScores[domain.id] ?? 60;
        const gap = Math.max(0, 100 - score);          // how much improvement needed
        const roleWeight = weights[domain.id] ?? 0.5;  // how important for this role
        const priority = gap * roleWeight;              // higher = more urgent
        return { ...domain, currentScore: score, gap, roleWeight, priority };
    }).sort((a, b) => b.priority - a.priority);

    // Pick courses, respecting phase unlocking and ordering by priority
    const selectedCourses = [];
    const seenIds = new Set();

    for (const skillInfo of skillPriorities) {
        const skillCourses = ALL_COURSES
            .filter(c => c.skill === skillInfo.id && allowedPhases.includes(c.phase))
            .sort((a, b) => a.phase - b.phase);
        for (const course of skillCourses) {
            if (!seenIds.has(course.id)) {
                seenIds.add(course.id);
                selectedCourses.push({
                    ...course,
                    durationFormatted: `${course.duration} hrs`,
                    skillLabel: skillInfo.label,
                    skillColor: skillInfo.color,
                    skillIcon: skillInfo.icon,
                    skillPriority: skillInfo.priority,
                    currentSkillScore: skillInfo.currentScore,
                });
            }
        }
    }

    // Group by phase
    const byPhase = {};
    for (const course of selectedCourses) {
        if (!byPhase[course.phase]) byPhase[course.phase] = [];
        byPhase[course.phase].push(course);
    }

    const phases = Object.entries(byPhase).map(([phase, courses]) => ({
        phase: parseInt(phase),
        label: phase === '1' ? 'Foundation' : phase === '2' ? 'Development' : 'Mastery',
        desc: phase === '1' ? 'Build your core skills' : phase === '2' ? 'Deepen & apply your skills' : 'Achieve expert-level performance',
        icon: phase === '1' ? '🌱' : phase === '2' ? '⚡' : '🏆',
        color: phase === '1' ? '#06b6d4' : phase === '2' ? '#f59e0b' : '#10b981',
        courses,
        totalHours: courses.reduce((s, c) => s + c.duration, 0),
        freeCount: courses.filter(c => c.free).length,
    }));

    // Recommendations section
    const topGaps = skillPriorities.slice(0, 3).filter(s => s.currentScore < 70);
    const recommendations = topGaps.map(s => ({
        skill: s.label,
        icon: s.icon,
        score: s.currentScore,
        suggestion: s.currentScore < 40
            ? `Critical gap — prioritize ${s.label} immediately. Your score of ${s.currentScore}% needs urgent attention for a ${role} role.`
            : s.currentScore < 60
                ? `Important gap — ${s.label} at ${s.currentScore}% is below the expected bar for ${seniority}. Start Phase 1 courses now.`
                : `Developing gap — ${s.label} at ${s.currentScore}% is functional but improving it will differentiate you.`,
        priority: s.currentScore < 40 ? 'critical' : s.currentScore < 60 ? 'high' : 'medium',
    }));

    return {
        role,
        seniority,
        skillScores,
        skillPriorities: skillPriorities.map(({ id, label, icon, color, currentScore, gap, priority }) => ({
            id, label, icon, color, currentScore, gap, priority: Math.round(priority),
        })),
        phases,
        allCourses: selectedCourses,
        totalCourses: selectedCourses.length,
        totalHours: selectedCourses.reduce((s, c) => s + c.duration, 0),
        freeCoursesCount: selectedCourses.filter(c => c.free).length,
        paidCoursesCount: selectedCourses.filter(c => !c.free).length,
        recommendations,
        allowedPhases,
        metadata: {
            generatedAt: new Date().toISOString(),
            version: '2.0',
            coursesAvailable: ALL_COURSES.length,
        },
    };
}

// ─── Route Handlers ───────────────────────────────────────────────────────────
export async function POST(request) {
    try {
        const body = await request.json();
        const { role, seniority, skillScores } = body;

        if (!role || typeof role !== 'string') {
            return NextResponse.json({ error: 'role is required' }, { status: 400 });
        }
        if (!skillScores || typeof skillScores !== 'object') {
            return NextResponse.json({ error: 'skillScores must be an object { skillId: number }' }, { status: 400 });
        }

        // Validate and clamp scores
        const validatedScores = {};
        for (const domain of SKILL_DOMAINS) {
            const raw = skillScores[domain.id];
            validatedScores[domain.id] = typeof raw === 'number'
                ? Math.min(100, Math.max(0, Math.round(raw)))
                : 50; // default
        }

        const roadmap = generateRoadmap({
            role,
            seniority: seniority || 'Mid Level (2-5 yrs)',
            skillScores: validatedScores,
        });

        return NextResponse.json({ success: true, data: roadmap });

    } catch (err) {
        console.error('[API /roadmap/generate] Error:', err.message);
        return NextResponse.json({ error: 'Failed to generate roadmap', details: err.message }, { status: 500 });
    }
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role') || 'Software Engineer';
    const seniority = searchParams.get('seniority') || 'Mid Level (2-5 yrs)';

    // Default 50% scores when called via GET
    const skillScores = {};
    for (const d of SKILL_DOMAINS) skillScores[d.id] = 50;

    try {
        const roadmap = generateRoadmap({ role, seniority, skillScores });
        return NextResponse.json({ success: true, data: roadmap });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
