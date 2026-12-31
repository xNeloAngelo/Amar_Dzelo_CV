import React from 'react';
import { Language, useLocale } from './Language';
import { Icon } from './Ui';
import { BitIcon } from './BitIcon';
import { cvFiles } from './cvFiles';

function Contacts({ Symbol = Icon })
{
    const { data } = useLocale();

    return (
        <address>
            <a href={'mailto:' + data.email}>
                <Symbol name="mail" />
                {data.email}
            </a>
            <a href={'tel:' + data.phone.replaceAll(' ', '')}>
                <Symbol name="phone" />
                {data.phone}
            </a>
            <a
                href={'https://www.linkedin.com/in/' + data.linkedin + '/'}
                target="_blank"
                rel="noreferrer"
            >
                <Symbol name="link" />
                LinkedIn · Amar Dželo
            </a>
            <span>
                <Symbol name="pin" />
                {data.location}
            </span>
        </address>
    );
}

function Education()
{
    const { data } = useLocale();

    return data.education.map((e) => (
        <article key={e.school}>
            <small>{e.date}</small>
            <h4>{e.subject}</h4>
            <p>{e.school}</p>
            {e.graduation && <p>{[e.graduation, e.thesis].filter(Boolean).join(' ')}</p>}
        </article>
    ));
}

export function Content({ id })
{
    const { data, t } = useLocale();

    switch (id)
    {
        case 'projects':
            return (
                <div className="projects">
                    {data.projects.map((p) => (
                        <article key={p.title}>
                            {p.date && <small>{p.date}</small>}
                            <h4>{p.title}</h4>
                            <small>{p.tools.join(' · ')}</small>
                            <p>{p.detail}</p>
                        </article>
                    ))}
                </div>
            );
        case 'experience':
            return data.experience.map((job) => (
                <article className="experience" key={job.employer + job.date}>
                    <small>{job.date}</small>
                    <h4>{job.title}</h4>
                    <strong>
                        {job.employer} · {job.location}
                    </strong>
                    <ul>
                        {job.tasks.map((t) => (
                            <li key={t}>{t}</li>
                        ))}
                    </ul>
                </article>
            ));
        case 'skills':
            return (
                <div className="skills">
                    {data.skills.map(({ name, tools }) => (
                        <article key={name}>
                            <h4>{name}</h4>
                            <p>{tools.join(', ')}</p>
                        </article>
                    ))}
                </div>
            );
        case 'about':
            return (
                <div className="bio">
                    <h4>
                        {data.name} <span>{data.role}</span>
                    </h4>
                    <p>{data.intro}</p>
                    <h3>
                        <BitIcon name="cap" size={23} />
                        {t.education}
                    </h3>
                    <Education />
                </div>
            );
        case 'contact':
            return (
                <div className="directory">
                    <h4>
                        {data.name}
                        <span>{data.role}</span>
                    </h4>
                    <Contacts Symbol={BitIcon} />
                </div>
            );
    }
}

export function Resume({ back })
{
    const { data, t, lang } = useLocale();
    const download = cvFiles[lang] || cvFiles.en;

    return (
        <main className="resume">
            <nav aria-label={t.cv}>
                <button onClick={back}>
                    <Icon name="vault" />
                    {t.back}
                </button>
                <Language />
                {lang !== 'en' && <button onClick={() => window.print()}>{t.print}</button>}
                <a
                    href={download}
                    download={lang === 'bs' ? 'Amar-Dzelo-CV-BS.pdf' : 'Amar-Dzelo-CV.pdf'}
                >
                    <Icon name="download" size={18} />
                    {t.download}
                </a>
            </nav>
            <div className="paper">
                <header>
                    <div>
                        <h1 tabIndex="-1">{data.name}</h1>
                        <h2>{data.role}</h2>
                    </div>
                    <Contacts />
                </header>
                <p className="summary">{data.intro}</p>
                <div className="columns">
                    <section>
                        <h3>{t.experience}</h3>
                        <Content id="experience" />
                        <h3>{t.selected}</h3>
                        <Content id="projects" />
                    </section>
                    <aside>
                        <h3>{t.technical}</h3>
                        <Content id="skills" />
                        <h3>{t.education}</h3>
                        <Education />
                    </aside>
                </div>
            </div>
        </main>
    );
}
