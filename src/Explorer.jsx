import React, { useState, useRef, useEffect } from 'react';
import { useLocale } from './Language';
import { Content } from './Resume';
import { sound } from './audio';
import { BitIcon as Icon } from './BitIcon';

const colors = ['#61e5ff', '#ff91cf', '#ffc679', '#a8a1ff', '#89efb6', '#ff936f'];
const number = (n) => String(n + 1).padStart(2, '0');

function Folder({ index, active })
{
    return (
        <svg
            className="folder-art"
            viewBox="0 0 32 25"
            aria-hidden="true"
            shapeRendering="crispEdges"
            style={{ color: colors[index % colors.length] }}
        >
            <path fill="currentColor" d="M1 2H2V1H12V2H14V3H16V4H29V5H30V23H1Z" />
            <path fill="#121b3d" d="M2 3H12V4H14V5H16V6H29V21H2Z" />
            <path fill="#a1b8dc" d="M5 5H12V6H14V7H27V16H5Z" />
            <path fill="#f0fbff" d="M4 7H25V8H27V16H4Z" />
            <path
                fill="currentColor"
                d={
                    active
                        ? 'M1 22H2V19H3V16H4V13H5V10H32V14H31V17H30V20H29V23H1Z'
                        : 'M1 9H13V10H15V11H17V10H19V9H31V22H30V23H1Z'
                }
            />
            <path fill="#08162b" opacity=".32" d="M1 21H29V23H28V24H2V23H1Z" />
            <path fill="white" opacity=".7" d="M6 11H12V12H6Z" />
            <text x="26" y="19" textAnchor="end" fill="#091a31" fontSize="8" fontFamily="VaultPixel">
                {number(index)}
            </text>
        </svg>
    );
}

function Projects()
{
    const {
        data: { projects },
        t,
    } = useLocale();

    const [at, select] = useState(null);
    const grid = useRef();
    const detail = useRef();
    const p = projects[at];

    function open(index)
    {
        select(index);
        sound();
    }

    useEffect(() =>
    {
        if (p)
        {
            detail.current.scrollTop = 0;
            detail.current.focus({ preventScroll: true });
        }
    }, [at]);

    function back()
    {
        open(null);
        grid.current.children[at].focus({ preventScroll: true });
    }

    return (
        <div
            className="desktop-os"
            onKeyDown={(e) =>
            {
                if (e.key === 'Escape' && p)
                {
                    e.stopPropagation();
                    back();
                }
            }}
        >
            <div className="os-bar">
                <Icon name="screen" size={18} />
                {t.desktop} / {t.projects}
                <span>
                    {projects.length} {t.folders}
                </span>
            </div>
            <div className="folder-grid" ref={grid} inert={!!p}>
                {projects.map((q, i) => (
                    <button key={i} onClick={() => open(i)}>
                        <Folder index={i} />
                        {q.title}
                    </button>
                ))}
            </div>
            {p && (
                <section className="file-window">
                    <div className="os-bar">
                        <button onClick={back}>
                            <Icon name="back" size={16} />
                            {t.files}
                        </button>
                        <span>
                            {number(at)} / {projects.length}
                        </span>
                        <button
                            aria-label={t.prev}
                            onClick={() => open((at + projects.length - 1) % projects.length)}
                        >
                            <Icon name="left" size={16} />
                        </button>
                        <button aria-label={t.next} onClick={() => open((at + 1) % projects.length)}>
                            <Icon name="right" size={16} />
                        </button>
                    </div>
                    <article ref={detail} tabIndex="-1" aria-live="polite">
                        <Folder active index={at} />
                        <div>
                            {p.date && <small>{p.date}</small>}
                            <h4>{p.title}</h4>
                            <div className="chips">
                                {p.tools.map((x) => (
                                    <span key={x}>{x}</span>
                                ))}
                            </div>
                            <p>{p.detail}</p>
                            {p.url && (
                                <a href={p.url} target="_blank" rel="noreferrer">
                                    <Icon name="link" size={16} /> {p.url}
                                </a>
                            )}
                        </div>
                    </article>
                </section>
            )}
        </div>
    );
}

function Timeline()
{
    const { t, timeline: points } = useLocale();
    const [selected, select] = useState(points.length - 1);
    const item = points[selected];

    return (
        <div className="timeline">
            <div className="time-rail" role="group" aria-label={t.career}>
                {points.map((p, i) => (
                    <button
                        key={i}
                        aria-pressed={selected === i}
                        onClick={() =>
                        {
                            select(i);
                            sound();
                        }}
                    >
                        <b>{p.year}</b>
                        <i />
                        <span>
                            {p.title.replace(
                                /(Software|Computer)(?=[a-z])/g,
                                '$1\u00ad'
                            )}
                        </span>
                    </button>
                ))}
            </div>
            {item && (
                <article key={item.title} aria-live="polite">
                    <small>
                        {t[item.kind]}
                        {' · '}{item.date}
                    </small>
                    <h4>{item.title}</h4>
                    <strong>{item.place}</strong>
                    {item.tasks && (
                        <ul>
                            {item.tasks.map((task) => (
                                <li key={task}>{task}</li>
                            ))}
                        </ul>
                    )}
                    {item.graduation && <p>{item.graduation}</p>}
                </article>
            )}
        </div>
    );
}

function Tree()
{
    const {
        data: { skills, projects, role },
        t,
    } = useLocale();

    const [branch, select] = useState(0);
    const [leaf, pick] = useState(0);
    const node = skills[branch];
    const tool = node?.tools[leaf];
    const related = projects.filter((p) =>
        p.tools.some((x) => x === tool || (tool === 'REST APIs' && x.includes('REST API')))
    );

    if (!node)
    {
        return null;
    }

    const x = ((branch + 0.5) * 100) / skills.length;

    return (
        <div className="tree" style={{ '--branch': colors[branch % colors.length], '--x': x + '%' }}>
            <div className="tree-root">
                <Icon name="circuit" />
                {role}
            </div>
            <div className="branches">
                {skills.map((b, i) => (
                    <button
                        key={i}
                        aria-pressed={i === branch}
                        style={{ '--color': colors[i % colors.length] }}
                        onClick={() =>
                        {
                            select(i);
                            pick(0);
                            sound();
                        }}
                    >
                        <i>
                            <Icon name={['grid', 'layers', 'mobile', 'circuit', 'star', 'cap'][i % 6]} />
                        </i>
                        {b.name}
                    </button>
                ))}
            </div>
            <div className="tree-branch">
                <b>{node.name}</b>
            </div>
            <div className="leaves">
                {node.tools.map((name, i) => (
                    <button
                        key={name}
                        aria-pressed={i === leaf}
                        onClick={() =>
                        {
                            pick(i);
                            sound();
                        }}
                    >
                        {name}
                    </button>
                ))}
            </div>
            <div className="skill-detail" aria-live="polite">
                <b>{tool}</b>
                <p>{node.details?.[tool] || node.name}</p>
                {related.length > 0 && (
                    <div className="chips">
                        {related.map((p) => (
                            <span key={p.title}>{p.title}</span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export function Explorer({ id })
{
    const Panel = { projects: Projects, experience: Timeline, skills: Tree }[id] || Content;

    return <Panel id={id} />;
}
