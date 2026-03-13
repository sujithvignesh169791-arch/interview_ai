import { NextResponse } from 'next/server';

// ─── NLP Helpers ──────────────────────────────────────────────────────────────
const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'it', 'its', 'i', 'my', 'me', 'we', 'our', 'you', 'your', 'they',
    'their', 'this', 'that', 'these', 'those', 'not', 'can', 'could', 'would', 'should',
    'will', 'may', 'might', 'about', 'into', 'through', 'during', 'including', 'until',
    'against', 'among', 'throughout', 'despite', 'towards', 'upon', 'concerning',
    'also', 'which', 'what', 'when', 'where', 'who', 'how', 'then', 'than', 'so', 'if',
    'but', 'just', 'more', 'some', 'such', 'no', 'up', 'out', 'use', 'time', 'only',
]);

function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

function buildTF(tokens) {
    const tf = {};
    tokens.forEach(t => { tf[t] = (tf[t] || 0) + 1; });
    return tf;
}

function extractKeywords(text, topN = 50) {
    const tokens = tokenize(text);
    const tf = buildTF(tokens);
    return Object.entries(tf)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([w]) => w);
}

function jaccardSimilarity(setA, setB) {
    const a = new Set(setA);
    const b = new Set(setB);
    const intersection = [...a].filter(x => b.has(x));
    const union = new Set([...a, ...b]);
    return union.size === 0 ? 0 : intersection.length / union.size;
}

function findMatches(resumeKW, answerKW) {
    const rSet = new Set(resumeKW);
    const aSet = new Set(answerKW);
    const matched = [...aSet].filter(w => rSet.has(w));
    const missed = [...rSet].filter(w => !aSet.has(w)).slice(0, 14);
    const extra = [...aSet].filter(w => !rSet.has(w)).slice(0, 14);
    return { matched, missed, extra };
}

const EXAGGERATION_PHRASES = [
    'single-handedly', 'solely responsible', 'entirely by myself', 'alone built',
    'i alone', 'never failed', 'always succeeded', '100%', 'perfect score',
    'zero bugs', 'never made a mistake', 'flawless', 'without any help',
    'i personally built every', 'i did everything',
];

function detectExaggerations(text) {
    const lower = text.toLowerCase();
    return EXAGGERATION_PHRASES.filter(p => lower.includes(p));
}

const METRIC_REGEX = /\b\d+(?:\.\d+)?(?:\s*(?:percent|%|x|times|users?|customers?|clients?|hours?|days?|weeks?|months?|years?|points?|ms|kb|mb|gb|tb|million|billion|k|m|b|tickets?|bugs?|deploys?|releases?))?\b/gi;

function extractMetrics(text) {
    const raw = text.match(METRIC_REGEX) || [];
    return [...new Set(raw.map(m => m.trim().toLowerCase()))].filter(m => /\d/.test(m)).slice(0, 25);
}

function detectResumeSections(text) {
    const sectionHeaders = {
        experience: /\b(experience|work\s+history|employment|career)\b/i,
        skills: /\b(skills?|competencies|technical|technologies|tools)\b/i,
        education: /\b(education|academic|degree|university|college)\b/i,
        projects: /\b(projects?|portfolio|work\s+samples?|open.source)\b/i,
        certifications: /\b(certifications?|licenses?|awards?|achievements?)\b/i,
        summary: /\b(summary|objective|profile|about|overview)\b/i,
    };
    const found = {};
    for (const [sec, regex] of Object.entries(sectionHeaders)) {
        if (regex.test(text)) found[sec] = true;
    }
    return found;
}

function detectTemporalFlags(resumeText, answerText) {
    const yearRegex = /\b(19|20)\d{2}\b/g;
    const resumeYears = [...new Set((resumeText.match(yearRegex) || []).map(Number))];
    const claimedYears = [...new Set((answerText.match(yearRegex) || []).map(Number))];
    const flags = [];
    if (resumeYears.length > 0) {
        const minYear = Math.min(...resumeYears);
        claimedYears.forEach(yr => {
            if (yr < minYear - 1) {
                flags.push(`Year ${yr} mentioned in answer is before your earliest resume entry (${minYear})`);
            }
        });
    }
    return flags;
}

// ─── Semantic category matching ───────────────────────────────────────────────
const SKILL_CATEGORIES = {
    leadership: ['led', 'lead', 'team', 'managed', 'mentor', 'coach', 'direct', 'supervise', 'head', 'founded', 'spearhead', 'drove'],
    technical: ['built', 'developed', 'architected', 'implemented', 'engineered', 'designed', 'deployed', 'integrated', 'automated', 'optimized'],
    data: ['analytics', 'data', 'insights', 'metrics', 'dashboard', 'report', 'kpi', 'sql', 'python', 'tableau', 'visualization'],
    communication: ['presented', 'communicated', 'collaborated', 'cross-functional', 'stakeholder', 'pitching', 'written', 'verbal'],
    problemsolving: ['solved', 'debugging', 'root cause', 'diagnosed', 'resolved', 'fix', 'optimized', 'improved', 'reduced', 'eliminated'],
};

function detectSkillCategories(text) {
    const lc = text.toLowerCase();
    const found = [];
    for (const [cat, words] of Object.entries(SKILL_CATEGORIES)) {
        if (words.some(w => lc.includes(w))) found.push(cat);
    }
    return found;
}

// ─── Score computation ────────────────────────────────────────────────────────
function computeConsistencyScore(jaccard, matchedCount, missedCount, exaggerations, temporalFlags) {
    let score = Math.round(jaccard * 280 + matchedCount * 2.5);
    score -= exaggerations.length * 8;
    score -= temporalFlags.length * 10;
    score -= Math.max(0, (missedCount - 5)) * 1.5;
    return Math.min(100, Math.max(0, Math.round(score)));
}

// ─── Main analysis ────────────────────────────────────────────────────────────
function analyzeConsistency(resumeText, interviewAnswers) {
    if (!resumeText || resumeText.trim().length < 50) {
        throw new Error('Resume text too short (minimum 50 characters)');
    }
    if (!Array.isArray(interviewAnswers) || interviewAnswers.length === 0) {
        throw new Error('At least one interview answer is required');
    }

    const resumeKW = extractKeywords(resumeText, 70);
    const resumeMetrics = extractMetrics(resumeText);
    const resumeSections = detectResumeSections(resumeText);
    const resumeSkillCategories = detectSkillCategories(resumeText);

    const checkResults = interviewAnswers
        .filter(e => e && e.answer && e.answer.trim().length >= 15)
        .map((entry, idx) => {
            const ansKW = extractKeywords(entry.answer, 35);
            const { matched, missed, extra } = findMatches(resumeKW, ansKW);
            const jaccard = jaccardSimilarity(resumeKW, ansKW);
            const ansMetrics = extractMetrics(entry.answer);
            const sharedMetrics = ansMetrics.filter(m => resumeMetrics.includes(m));
            const newMetrics = ansMetrics.filter(m => !resumeMetrics.includes(m));
            const exaggerationFlags = detectExaggerations(entry.answer);
            const temporalFlags = detectTemporalFlags(resumeText, entry.answer);
            const answerSkillCategories = detectSkillCategories(entry.answer);
            const missingCategories = resumeSkillCategories.filter(c => !answerSkillCategories.includes(c));

            const score = computeConsistencyScore(jaccard, matched.length, missed.length, exaggerationFlags, temporalFlags);

            let consistencyLabel, consistencyColor;
            if (score >= 75) { consistencyLabel = 'High Consistency'; consistencyColor = '#10b981'; }
            else if (score >= 45) { consistencyLabel = 'Moderate Consistency'; consistencyColor = '#f59e0b'; }
            else { consistencyLabel = 'Low Consistency'; consistencyColor = '#f87171'; }

            const flags = [];
            if (exaggerationFlags.length > 0) {
                flags.push({ type: 'warning', msg: `Potential exaggeration detected: "${exaggerationFlags[0]}" — ensure this is substantiated by your resume` });
            }
            if (newMetrics.length > 2) {
                flags.push({ type: 'info', msg: `${newMetrics.length} quantified claims in this answer not found on your resume — add them to strengthen it` });
            }
            if (missed.length > 8) {
                flags.push({ type: 'warning', msg: `${missed.length} resume keywords missing from this answer — weave them naturally into your response` });
            }
            if (temporalFlags.length > 0) {
                temporalFlags.forEach(tf => flags.push({ type: 'error', msg: tf }));
            }
            if (missingCategories.length > 0) {
                flags.push({ type: 'info', msg: `Skill categories from resume not reflected: ${missingCategories.join(', ')}` });
            }
            if (score >= 75 && sharedMetrics.length > 0) {
                flags.push({ type: 'success', msg: `Great — consistent use of ${sharedMetrics.length} metric(s) from your resume` });
            }
            if (score >= 75 && exaggerationFlags.length === 0) {
                flags.push({ type: 'success', msg: 'No exaggeration detected — your claims are well-grounded' });
            }

            return {
                idx,
                question: entry.question || `Answer ${idx + 1}`,
                answer: entry.answer,
                score,
                consistencyLabel,
                consistencyColor,
                matched: matched.slice(0, 18),
                missed: missed.slice(0, 14),
                extra: extra.slice(0, 10),
                ansMetrics,
                sharedMetrics,
                newMetrics: newMetrics.slice(0, 10),
                flags,
                wordCount: entry.answer.trim().split(/\s+/).length,
                skillCategoriesPresent: answerSkillCategories,
            };
        });

    if (checkResults.length === 0) {
        throw new Error('No valid answers found (each answer must be at least 15 characters)');
    }

    const overallScore = Math.round(
        checkResults.reduce((s, r) => s + r.score, 0) / checkResults.length
    );

    const topMatches = [...new Set(checkResults.flatMap(r => r.matched))].slice(0, 18);
    const topGaps = [...new Set(checkResults.flatMap(r => r.missed))].slice(0, 16);
    const allNewMetrics = [...new Set(checkResults.flatMap(r => r.newMetrics))].slice(0, 12);
    const allFlags = checkResults.flatMap(r => r.flags);

    const resumeMetricsMissedInAnswers = resumeMetrics
        .filter(m => !checkResults.some(r => r.ansMetrics.includes(m)))
        .slice(0, 8);

    // ── Recommendations ─────────────────────────────────────────────────────────
    const recommendations = [];
    if (overallScore < 40) {
        recommendations.push({ priority: 'high', icon: '🚨', title: 'Critical Gap', text: 'Your answers have very low alignment with your resume. Anchor every answer to a specific role, project, or achievement listed in your experience section.' });
    } else if (overallScore < 60) {
        recommendations.push({ priority: 'medium', icon: '⚠️', title: 'Moderate Gaps', text: 'Some alignment exists but key resume content is missing from your answers. Deliberately reference your most impactful projects and measurable results.' });
    } else if (overallScore >= 75) {
        recommendations.push({ priority: 'low', icon: '✅', title: 'Strong Alignment', text: 'Your answers align well with your resume — interviewers will perceive a coherent professional narrative. Maintain this consistency in real interviews.' });
    }
    if (topGaps.length > 5) {
        recommendations.push({ priority: 'high', icon: '🔑', title: 'Missing Keywords', text: `Resume keywords not appearing in your answers: "${topGaps.slice(0, 6).join('", "')}" — weave these naturally into your responses.` });
    }
    if (allNewMetrics.length > 0) {
        recommendations.push({ priority: 'medium', icon: '📊', title: 'Update Your Resume', text: `You cited metrics in answers (${allNewMetrics.slice(0, 4).join(', ')}) not yet on your resume. Add them — quantified achievements are 3× more impactful to recruiters.` });
    }
    if (resumeMetricsMissedInAnswers.length > 0) {
        recommendations.push({ priority: 'high', icon: '💡', title: 'Use Your Own Data', text: `Your resume has quantified achievements (${resumeMetricsMissedInAnswers.slice(0, 3).join(', ')}) not referenced in any answer — use them to back up your claims.` });
    }
    if (checkResults.some(r => r.flags.some(f => f.type === 'warning' && f.msg.includes('xaggeration')))) {
        recommendations.push({ priority: 'high', icon: '⚠️', title: 'Watch Exaggerations', text: 'Language like "single-handedly" or "100% perfect" can undermine credibility unless your resume explicitly backs it. Use "I led", "I drove", or "I contributed significantly" instead.' });
    }

    // ── Skill gap report ─────────────────────────────────────────────────────────
    const skillGaps = Object.keys(SKILL_CATEGORIES).map(cat => {
        const resumeHas = resumeSkillCategories.includes(cat);
        const answersHas = checkResults.some(r => r.skillCategoriesPresent.includes(cat));
        return { category: cat, resumeHas, answersHas, gap: resumeHas && !answersHas };
    }).filter(sg => sg.resumeHas || sg.answersHas);

    return {
        overallScore,
        grade: overallScore >= 75 ? 'Strong Alignment' : overallScore >= 45 ? 'Partial Alignment' : 'Weak Alignment',
        answersAnalyzed: checkResults.length,
        checkResults,
        topMatches,
        topGaps,
        allNewMetrics,
        allFlags,
        recommendations,
        resumeSections,
        resumeKeywordsCount: resumeKW.length,
        resumeMetrics,
        resumeMetricsMissedInAnswers,
        skillGaps,
        metadata: {
            analysisVersion: '2.0',
            timestamp: new Date().toISOString(),
            resumeWordCount: resumeText.trim().split(/\s+/).length,
            totalAnswerWords: checkResults.reduce((s, r) => s + r.wordCount, 0),
        },
    };
}

// ─── Route Handlers ───────────────────────────────────────────────────────────
export async function POST(request) {
    try {
        const body = await request.json();
        const { resumeText, interviewAnswers } = body;

        if (!resumeText || typeof resumeText !== 'string') {
            return NextResponse.json({ error: 'resumeText is required and must be a string' }, { status: 400 });
        }
        if (!Array.isArray(interviewAnswers) || interviewAnswers.length === 0) {
            return NextResponse.json({ error: 'interviewAnswers must be a non-empty array' }, { status: 400 });
        }

        const result = analyzeConsistency(resumeText, interviewAnswers);
        return NextResponse.json({ success: true, data: result });

    } catch (err) {
        console.error('[API /consistency] Error:', err.message);
        if (err.message.includes('too short') || err.message.includes('required') || err.message.includes('valid')) {
            return NextResponse.json({ error: err.message }, { status: 400 });
        }
        return NextResponse.json({ error: 'Internal analysis error', details: err.message }, { status: 500 });
    }
}

export async function GET() {
    return NextResponse.json({
        endpoint: 'POST /api/consistency',
        description: 'Resume vs Interview Consistency Analyzer',
        version: '2.0',
        body: {
            resumeText: 'string (required, min 50 chars)',
            interviewAnswers: 'array of { question?: string, answer: string } (required, min 1 item)',
        },
        returns: {
            overallScore: 'number 0-100',
            grade: 'string',
            checkResults: 'per-answer breakdown with score, matched/missed keywords, flags',
            recommendations: 'prioritized AI recommendations',
            skillGaps: 'skill category gap analysis',
        },
    });
}
