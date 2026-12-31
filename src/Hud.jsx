import React, { useState, useEffect } from 'react';
import { Language, useLocale } from './Language';
import { SoundButton } from './SoundButton';
import { BitIcon as Icon } from './BitIcon';
import { NeloLogo } from './NeloLogo';

export function Hud({ count, show })
{
    const { t, modules } = useLocale();
    const [full, setFull] = useState(false);

    useEffect(() =>
    {
        function update()
        {
            setFull(!!document.fullscreenElement);
        }

        update();
        document.addEventListener('fullscreenchange', update);

        return () => document.removeEventListener('fullscreenchange', update);
    }, []);

    return (
        <header className="hud">
            <div className="utilities">
                <Language />
                <button
                    className="progress"
                    aria-label={count + ' / 5 ' + t.unlocked + '. ' + t.progress}
                    onClick={() => show('door')}
                >
                    <span>
                        <b>{count} / 5</b> <em>{t.unlocked}</em>
                    </span>
                    <span className="meter">
                        {modules.map((m, i) => (
                            <i key={m.id} className={i < count ? 'complete' : ''} />
                        ))}
                    </span>
                </button>
                <button
                    className="icon-btn"
                    title={t.help}
                    aria-label={t.help}
                    onClick={() => show('help')}
                >
                    <Icon name="info" />
                </button>
                <SoundButton />
                {globalThis.document?.fullscreenEnabled && (
                    <button
                        className="icon-btn desktop"
                        title={full ? t.exitFull : t.full}
                        aria-label={full ? t.exitFull : t.full}
                        onClick={() =>
                        {
                            (full
                                ? document.exitFullscreen()
                                : document.documentElement.requestFullscreen()
                            ).catch(() =>
                            {});
                        }}
                    >
                        <Icon name={full ? 'contract' : 'expand'} />
                    </button>
                )}
            </div>
            <NeloLogo />
        </header>
    );
}

export function Shortcuts({ show, unlocked })
{
    const { t, modules } = useLocale();

    return (
        <nav className="shortcuts" aria-label={t.controls}>
            <div>
                {[...modules, { id: 'arcade', name: t.arcade, icon: 'pad' }].map((m) => (
                    <button
                        key={m.id}
                        className={unlocked.includes(m.id) ? 'done' : m.id}
                        onClick={() => show(m.id)}
                    >
                        <Icon name={m.icon} />
                        {m.name}
                        {m.id !== 'arcade' && (
                            <Icon name={unlocked.includes(m.id) ? 'check' : 'lock'} size={15} />
                        )}
                    </button>
                ))}
            </div>
            <button className="mobile-skip" onClick={() => show('recruiter')}>
                <Icon name="skip" size={18} />
                {t.recruiter} <span>{t.skip}</span>
            </button>
        </nav>
    );
}
