import React, { useState, useEffect, useRef } from 'react';
import { Game, Arcade } from './Games';
import { sound } from './audio';
import { SoundButton } from './SoundButton';
import { BitIcon as Icon, sectionIcons } from './BitIcon';
import { loading } from './engine/camera.js';
import { Language, useLocale } from './Language';
import { Explorer } from './Explorer';

function Loading({ m, free, done })
{
    const { t } = useLocale();

    return (
        <div className="loading" role="status">
            <Icon name={sectionIcons[m?.id] || 'pad'} size={48} />
            <h2>{m ? m.name : t.arcade}</h2>
            <div className="load-track">
                <i style={{ animationDuration: loading + 'ms' }} />
            </div>
            <span>{done ? t.opening : free && !m ? t.boot : t.loading + ' ' + m.game}</span>
        </div>
    );
}

function CVCountdown({ finish, reading })
{
    const { t } = useLocale();
    const [seconds, setSeconds] = useState(8);

    useEffect(() =>
    {
        if (seconds === 0)
        {
            finish();

            return;
        }

        if (seconds < 0 || reading)
        {
            return;
        }

        const timer = setTimeout(() => setSeconds(seconds - 1), 1000);

        return () => clearTimeout(timer);
    }, [seconds, reading]);

    return (
        <div className="final-actions">
            {!reading && seconds > 0 && (
                <button className="text-action" onClick={() => setSeconds(-1)}>
                    {t.keep}
                </button>
            )}
            <button className="primary" onClick={finish}>
                <Icon name="vault" size={18} />
                {t.openCV} {!reading && seconds > 0 ? ' · ' + seconds + 's' : ''}
            </button>
        </div>
    );
}

export function Terminal({ station, unlocked, change, complete, close })
{
    const { t, modules } = useLocale();
    const { kind, free, final } = station;
    const m = modules.find((item) => item.id === station.m?.id);
    const [reading, setReading] = useState(false);
    const ref = useRef(null);

    useEffect(() =>
    {
        ref.current?.focus({ preventScroll: true });

        const keys = (e) =>
        {
            if (e.key === 'Escape' && !e.defaultPrevented)
            {
                close();
            }
        };

        window.addEventListener('keydown', keys);

        return () => window.removeEventListener('keydown', keys);
    }, [kind, final]);

    const shelf = () => change({ kind: 'shelf', free: true });

    const play = (m) =>
    {
        sound();
        change({ kind: 'boot', free: true, m });
    };

    const closing = final ? t.openCV : t.back;
    const pixel = kind !== 'info';
    const theme = free ? 'amber' : m?.id === 'experience' ? 'pink' : '';

    return (
        <section
            ref={ref}
            tabIndex="-1"
            data-section={m?.id}
            className={'terminal ' + theme + (pixel ? ' pixel' : ' reader')}
            aria-label={(free ? t.arcade : m?.name) + ' ' + t.display}
        >
            <SoundButton />
            <Language />
            <button className="icon-btn exit" title={closing} aria-label={closing} onClick={close}>
                <Icon name={final ? 'vault' : 'close'} />
            </button>
            <div key={kind} className={'screen-content ' + (kind === 'game' ? 'playing' : kind)}>
                {kind === 'boot' && (
                    <Loading m={m} free={free} done={!free && unlocked.includes(m.id)} />
                )}
                {kind === 'game' && (
                    <Game module={m} free={free} complete={complete} goBack={free ? shelf : close} />
                )}
                {kind === 'shelf' && <Arcade play={play} />}
                {kind === 'info' && (
                    <>
                        <header className="section-bar">
                            <Icon name={sectionIcons[m.id]} size={32} />
                            <h2>{{ experience: t.timeline, skills: t.tree }[m.id] || m.name}</h2>
                            <div className="unlock-count">
                                <Icon name="check" size={18} />
                                <span>{final ? t.allOpen : t.access}</span> {unlocked.length}/5
                            </div>
                        </header>
                        <div
                            className={'module-content ' + m.id}
                            tabIndex={0}
                            onPointerDown={() => setReading(true)}
                            onFocus={() => setReading(true)}
                            onWheel={() => setReading(true)}
                        >
                            <Explorer id={m.id} />
                        </div>
                        {final ? (
                            <CVCountdown reading={reading} finish={close} />
                        ) : (
                            <div className="actions">
                                <button className="primary" onClick={close}>
                                    <Icon name="back" size={18} />
                                    {t.back}
                                </button>
                                <button
                                    className="outline"
                                    onClick={() =>
                                        change({ m, free: false, kind: 'game', practice: true })
                                    }
                                >
                                    <Icon name="replay" size={18} />
                                    {t.replay}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}
