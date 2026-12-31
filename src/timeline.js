export function careerTimeline({ education, experience })
{
    const schools = education.map(({ subject, school, date, graduation }) => ({
        title: subject,
        place: school,
        date,
        graduation,
        kind: 'education',
    }));

    const jobs = experience.map(({ title, employer, location, date, tasks }) => ({
        title,
        place: [employer, location].filter(Boolean).join(' · '),
        date,
        tasks,
        kind: 'experience',
    }));

    return [...schools, ...jobs]
        .map((point) => ({ ...point, year: point.date.match(/\d{4}/)?.[0] }))
        .sort((a, b) => Number(a.year) - Number(b.year));
}
