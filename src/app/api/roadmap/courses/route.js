import { NextResponse } from 'next/server';

const ALL_COURSES = [
    { id: 'c1', skill: 'communication', phase: 1, icon: '🎓', platform: 'Coursera', title: 'Communication Skills for Engineers', duration: 6, level: 'Beginner', free: true, rating: 4.8, enrolled: '120k' },
    { id: 'c2', skill: 'communication', phase: 2, icon: '🎤', platform: 'edX', title: 'Public Speaking & Executive Presence', duration: 8, level: 'Intermediate', free: true, rating: 4.7, enrolled: '85k' },
    { id: 'c3', skill: 'communication', phase: 3, icon: '📣', platform: 'LinkedIn Learning', title: 'Storytelling for Leaders', duration: 3, level: 'Advanced', free: false, rating: 4.9, enrolled: '42k' },
    { id: 's1', skill: 'structure', phase: 1, icon: '⭐', platform: 'Udemy', title: 'Master the STAR Interview Method', duration: 4, level: 'Beginner', free: false, rating: 4.6, enrolled: '230k' },
    { id: 's2', skill: 'structure', phase: 2, icon: '📐', platform: 'Coursera', title: 'Structured Problem Solving Frameworks', duration: 5, level: 'Intermediate', free: true, rating: 4.5, enrolled: '67k' },
    { id: 's3', skill: 'structure', phase: 3, icon: '🔬', platform: 'edX', title: 'Case Interview Mastery', duration: 12, level: 'Advanced', free: false, rating: 4.8, enrolled: '55k' },
    { id: 'co1', skill: 'confidence', phase: 1, icon: '🎥', platform: 'LinkedIn Learning', title: 'Video Interview Confidence & Body Language', duration: 3, level: 'Beginner', free: false, rating: 4.7, enrolled: '95k' },
    { id: 'co2', skill: 'confidence', phase: 2, icon: '🧘', platform: 'Coursera', title: 'Science of Well-Being & Confidence', duration: 7, level: 'Intermediate', free: true, rating: 4.9, enrolled: '310k' },
    { id: 'co3', skill: 'confidence', phase: 3, icon: '🏆', platform: 'Udemy', title: 'Elite Performer Mindset', duration: 5, level: 'Advanced', free: false, rating: 4.8, enrolled: '38k' },
    { id: 't1', skill: 'technical', phase: 1, icon: '🖥️', platform: 'edX', title: 'Computer Science Fundamentals Review', duration: 10, level: 'Beginner', free: true, rating: 4.6, enrolled: '180k' },
    { id: 't2', skill: 'technical', phase: 2, icon: '⚡', platform: 'Coursera', title: 'System Design for Interviews', duration: 9, level: 'Intermediate', free: false, rating: 4.8, enrolled: '120k' },
    { id: 't3', skill: 'technical', phase: 3, icon: '🔧', platform: 'LinkedIn Learning', title: 'Advanced Algorithms & Interview Prep', duration: 14, level: 'Advanced', free: false, rating: 4.7, enrolled: '77k' },
    { id: 'l1', skill: 'leadership', phase: 1, icon: '🧠', platform: 'edX', title: 'Leadership Principles for Professionals', duration: 8, level: 'Beginner', free: true, rating: 4.7, enrolled: '140k' },
    { id: 'l2', skill: 'leadership', phase: 2, icon: '🌐', platform: 'Coursera', title: 'Inspiring & Motivating Individuals', duration: 6, level: 'Intermediate', free: false, rating: 4.8, enrolled: '88k' },
    { id: 'l3', skill: 'leadership', phase: 3, icon: '🦁', platform: 'Udemy', title: 'Strategic Leadership & Vision', duration: 7, level: 'Advanced', free: false, rating: 4.9, enrolled: '29k' },
    { id: 'p1', skill: 'problemsolving', phase: 1, icon: '🔍', platform: 'Coursera', title: 'Critical Thinking & Problem Solving', duration: 5, level: 'Beginner', free: true, rating: 4.6, enrolled: '200k' },
    { id: 'p2', skill: 'problemsolving', phase: 2, icon: '📊', platform: 'edX', title: 'Data-Driven Decision Making', duration: 6, level: 'Intermediate', free: true, rating: 4.7, enrolled: '105k' },
    { id: 'p3', skill: 'problemsolving', phase: 3, icon: '🚀', platform: 'LinkedIn Learning', title: 'Executive Problem Solving Playbook', duration: 4, level: 'Advanced', free: false, rating: 4.8, enrolled: '33k' },
];

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const skill = searchParams.get('skill');
        const phase = searchParams.get('phase');
        const free = searchParams.get('free');
        const level = searchParams.get('level');
        const platform = searchParams.get('platform');
        const search = searchParams.get('search')?.toLowerCase();

        let courses = [...ALL_COURSES];

        if (skill) courses = courses.filter(c => c.skill === skill);
        if (phase) courses = courses.filter(c => c.phase === parseInt(phase));
        if (free) courses = courses.filter(c => c.free === (free === 'true'));
        if (level) courses = courses.filter(c => c.level.toLowerCase() === level.toLowerCase());
        if (platform) courses = courses.filter(c => c.platform.toLowerCase().includes(platform.toLowerCase()));
        if (search) courses = courses.filter(c =>
            c.title.toLowerCase().includes(search) ||
            c.platform.toLowerCase().includes(search) ||
            c.skill.toLowerCase().includes(search)
        );

        return NextResponse.json({
            success: true,
            data: {
                courses,
                total: courses.length,
                filters: { skill, phase, free, level, platform, search },
                stats: {
                    totalAvailable: ALL_COURSES.length,
                    freeCount: courses.filter(c => c.free).length,
                    paidCount: courses.filter(c => !c.free).length,
                    totalHours: courses.reduce((s, c) => s + c.duration, 0),
                    byPhase: {
                        1: courses.filter(c => c.phase === 1).length,
                        2: courses.filter(c => c.phase === 2).length,
                        3: courses.filter(c => c.phase === 3).length,
                    },
                },
            },
        });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to fetch courses', details: err.message }, { status: 500 });
    }
}
