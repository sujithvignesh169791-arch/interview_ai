import { NextResponse } from 'next/server';

/**
 * In-memory progress store (per server instance).
 * In production, replace Map with a DB (Supabase, Postgres, etc.).
 * Key: sessionId string  →  Value: progress object
 */
const progressStore = new Map();

// ─── XP / Level helpers ───────────────────────────────────────────────────────
const XP_PER_COURSE = 40;
const MILESTONES_DEFS = [
    { id: 'first_course', xp: 50, title: 'First Step', desc: 'Complete your first course', icon: '🎯' },
    { id: 'phase1_done', xp: 150, title: 'Foundation Complete', desc: 'Finish all Phase 1 courses', icon: '🌱' },
    { id: 'phase2_done', xp: 300, title: 'Developer', desc: 'Finish all Phase 2 courses', icon: '⚡' },
    { id: 'skill_mastered', xp: 200, title: 'Skill Mastered', desc: 'Complete all 3 courses in one skill area', icon: '⭐' },
    { id: 'all_courses', xp: 500, title: 'Roadmap Complete', desc: 'Complete all courses on the roadmap', icon: '🏆' },
    { id: 'streak_7', xp: 100, title: '7-Day Streak', desc: 'Study 7 days in a row', icon: '🔥' },
];

const SKILL_DOMAINS = ['communication', 'structure', 'confidence', 'technical', 'leadership', 'problemsolving'];

// Phase-to-courseId map (must stay in sync with generate route)
const PHASE_COURSE_IDS = {
    1: ['c1', 's1', 'co1', 't1', 'l1', 'p1'],
    2: ['c2', 's2', 'co2', 't2', 'l2', 'p2'],
    3: ['c3', 's3', 'co3', 't3', 'l3', 'p3'],
};

// Skills → course IDs
const SKILL_COURSE_IDS = {
    communication: ['c1', 'c2', 'c3'],
    structure: ['s1', 's2', 's3'],
    confidence: ['co1', 'co2', 'co3'],
    technical: ['t1', 't2', 't3'],
    leadership: ['l1', 'l2', 'l3'],
    problemsolving: ['p1', 'p2', 'p3'],
};

function computeLevel(xp) {
    if (xp >= 800) return { level: 5, title: 'Interview Expert', nextXP: null };
    if (xp >= 500) return { level: 4, title: 'Interview Pro', nextXP: 800 };
    if (xp >= 280) return { level: 3, title: 'Skilled Candidate', nextXP: 500 };
    if (xp >= 120) return { level: 2, title: 'Rising Candidate', nextXP: 280 };
    return { level: 1, title: 'Beginner', nextXP: 120 };
}

function evaluateMilestones(completedIds) {
    const idSet = new Set(completedIds);
    const milestones = [];

    for (const m of MILESTONES_DEFS) {
        let unlocked = false;
        if (m.id === 'first_course') unlocked = completedIds.length >= 1;
        if (m.id === 'phase1_done') unlocked = PHASE_COURSE_IDS[1].every(id => idSet.has(id));
        if (m.id === 'phase2_done') unlocked = PHASE_COURSE_IDS[2].every(id => idSet.has(id));
        if (m.id === 'all_courses') unlocked = [...Object.values(PHASE_COURSE_IDS)].flat().every(id => idSet.has(id));
        if (m.id === 'skill_mastered') unlocked = Object.values(SKILL_COURSE_IDS).some(ids => ids.every(id => idSet.has(id)));
        milestones.push({ ...m, unlocked });
    }
    return milestones;
}

function buildProgressSummary(completedCourseIds, activityLog = []) {
    const completedIds = completedCourseIds || [];
    const xp = completedIds.length * XP_PER_COURSE;
    const levelInfo = computeLevel(xp);
    const milestones = evaluateMilestones(completedIds);

    // Per-skill progress
    const skillProgress = {};
    for (const [skill, ids] of Object.entries(SKILL_COURSE_IDS)) {
        const doneCount = ids.filter(id => completedIds.includes(id)).length;
        skillProgress[skill] = {
            total: ids.length,
            completed: doneCount,
            percent: Math.round((doneCount / ids.length) * 100),
        };
    }

    // Per-phase progress
    const phaseProgress = {};
    for (const [phase, ids] of Object.entries(PHASE_COURSE_IDS)) {
        const doneCount = ids.filter(id => completedIds.includes(id)).length;
        phaseProgress[phase] = {
            total: ids.length,
            completed: doneCount,
            percent: Math.round((doneCount / ids.length) * 100),
            complete: doneCount === ids.length,
        };
    }

    const totalCourses = Object.values(PHASE_COURSE_IDS).flat().length;
    const overallPercent = Math.round((completedIds.length / totalCourses) * 100);

    return {
        completedCourseIds: completedIds,
        completedCount: completedIds.length,
        totalCourses,
        overallPercent,
        xp,
        level: levelInfo.level,
        levelTitle: levelInfo.title,
        nextLevelXP: levelInfo.nextXP,
        milestones,
        unlockedMilestones: milestones.filter(m => m.unlocked).map(m => m.id),
        skillProgress,
        phaseProgress,
        lastUpdated: new Date().toISOString(),
        activityLog: activityLog.slice(-50), // keep last 50 events
    };
}

// ─── GET: fetch progress ──────────────────────────────────────────────────────
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId') || 'default';

    const stored = progressStore.get(sessionId);

    if (!stored) {
        // Return empty progress state
        const empty = buildProgressSummary([]);
        return NextResponse.json({ success: true, data: { ...empty, sessionId } });
    }

    const summary = buildProgressSummary(stored.completedCourseIds, stored.activityLog);
    return NextResponse.json({ success: true, data: { ...summary, sessionId } });
}

// ─── POST: save progress ──────────────────────────────────────────────────────
export async function POST(request) {
    try {
        const body = await request.json();
        const { sessionId = 'default', completedCourseIds, action, courseId } = body;

        // Load existing
        const existing = progressStore.get(sessionId) || { completedCourseIds: [], activityLog: [] };
        let updatedIds = [...(Array.isArray(completedCourseIds) ? completedCourseIds : existing.completedCourseIds)];
        const activityLog = [...existing.activityLog];

        // Handle single toggle action
        if (action === 'complete' && courseId) {
            if (!updatedIds.includes(courseId)) {
                updatedIds.push(courseId);
                activityLog.push({ action: 'complete', courseId, timestamp: new Date().toISOString() });
            }
        } else if (action === 'uncomplete' && courseId) {
            updatedIds = updatedIds.filter(id => id !== courseId);
            activityLog.push({ action: 'uncomplete', courseId, timestamp: new Date().toISOString() });
        } else if (action === 'reset') {
            updatedIds = [];
            activityLog.push({ action: 'reset', timestamp: new Date().toISOString() });
        }

        // Persist
        progressStore.set(sessionId, { completedCourseIds: updatedIds, activityLog });

        const summary = buildProgressSummary(updatedIds, activityLog);
        return NextResponse.json({ success: true, data: { ...summary, sessionId } });

    } catch (err) {
        console.error('[API /roadmap/progress] POST error:', err.message);
        return NextResponse.json({ error: 'Failed to save progress', details: err.message }, { status: 500 });
    }
}

// ─── DELETE: clear progress ───────────────────────────────────────────────────
export async function DELETE(request) {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId') || 'default';
    progressStore.delete(sessionId);
    return NextResponse.json({ success: true, message: `Progress cleared for session ${sessionId}` });
}
