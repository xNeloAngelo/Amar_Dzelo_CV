import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from './Language';
import { BitIcon as Icon } from './BitIcon';

import { Hud, Shortcuts } from './Hud';
import { start } from './engine/runtime';

export function GraphicsFallback({ recovering = false })
{
    const { t } = useLocale();

    return (
        <p className="fallback" role="status">
            {recovering ? (
                t.restoring
            ) : (
                <>
                    {t.fallback} <a href="#cv">{t.openCV}</a>.
                </>
            )}
        </p>
    );
}

export function Room({ show, phase, target, unlocked, arrive, children, mobile = false })
{
    const { lang, t, data, years } = useLocale();
    const label = { ...t, recruiter: t.skip, door: t.door, arcade: t.arcade + ' · ' + t.free };
    const ref = useRef(null);
    const renderer = useRef(null);
    const latest = useRef();
    const [recovering, setRecovering] = useState(false);
    const [hover, setHover] = useState('');
    const [unavailable, fail] = useState(false);
    const [view, setView] = useState(0);

    latest.current = { show, arrive };

    useLayoutEffect(() =>
    {
        if (unavailable)
        {
            return;
        }

        setView(0);
        setHover('');

        try
        {
            renderer.current = start(
                ref.current,
                {
                    view: setView,
                    hover: setHover,
                    recovering: setRecovering,
                    fail: () =>
                    {
                        setRecovering(false);
                        fail(true);
                    },
                    select: (id) => latest.current.show(id),
                    arrive: (p) => latest.current.arrive(p),
                },
                mobile
            );
        }
        catch (err)
        {
            console.error(err);
            fail(true);
        }

        return () =>
        {
            renderer.current?.dispose();
            renderer.current = null;
        };
    }, [unavailable, mobile]);

    useLayoutEffect(() =>
    {
        if (phase !== 'home')
        {
            setHover('');
        }

        renderer.current?.update(phase, target, unlocked, lang, data.projects.length, data.name, years);
    }, [phase, target, unlocked, lang, data, mobile, years]);

    useEffect(() =>
    {
        if (!unavailable || phase === 'home' || phase === 'screen')
        {
            return;
        }

        const id = setTimeout(() => latest.current.arrive(phase), 180);

        return () => clearTimeout(id);
    }, [unavailable, phase]);

    const home = phase === 'home';

    return (
        <main
            className={
                'room ' +
                (home ? 'at-home' : phase === 'out' ? 'returning' : 'moving') +
                (unavailable ? ' no-webgl' : '')
            }
        >
            <div className="stage">
                <canvas className="world" ref={ref} aria-label={t.canvas} />
                {(recovering || (unavailable && home)) && <GraphicsFallback recovering={recovering} />}
                {home && hover && (
                    <div className="hover-tag">
                        <Icon
                            name={
                                hover === 'recruiter'
                                    ? 'skip'
                                    : hover === 'arcade'
                                      ? 'pad'
                                      : unlocked.includes(hover)
                                        ? 'check'
                                        : 'lock'
                            }
                            size={16}
                        />
                        {label[hover]}
                    </div>
                )}
                {children}
            </div>
            {home && (
                <>
                    <Hud count={unlocked.length} show={show} />
                    {!unavailable && !recovering && (
                        <div className="pan" role="group" aria-label={t.drag}>
                            <button
                                aria-label={t.leftView}
                                disabled={view === -1}
                                onClick={() => renderer.current?.pan(-1)}
                            >
                                <Icon name="left" size={24} />
                            </button>
                            <span aria-hidden="true">
                                {[-1, 0, 1].map((i) => (
                                    <i key={i} className={i === view ? 'here' : ''} />
                                ))}
                            </span>
                            <button
                                aria-label={t.rightView}
                                disabled={view === 1}
                                onClick={() => renderer.current?.pan(1)}
                            >
                                <Icon name="right" size={24} />
                            </button>
                        </div>
                    )}
                    {(!mobile || unavailable) && <Shortcuts show={show} unlocked={unlocked} />}
                </>
            )}
        </main>
    );
}
