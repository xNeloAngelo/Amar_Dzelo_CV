import React, { useEffect, useRef } from 'react';
import { Language, useLocale } from './Language';
import { BitIcon as Icon } from './BitIcon';

export function VaultDialog({ close, ...props })
{
    const { t } = useLocale();
    const ref = useRef();

    useEffect(() =>
    {
        const el = ref.current;

        el.showModal();

        return () => el.close();
    }, []);

    return (
        <dialog
            aria-labelledby="dialog-title"
            ref={ref}
            onClick={(e) =>
            {
                if (e.target === ref.current)
                {
                    close();
                }
            }}
            onCancel={(e) =>
            {
                e.preventDefault();
                close();
            }}
        >
            <div className="shell">
                <button className="close icon-btn" aria-label={t.close} onClick={close}>
                    <Icon name="close" />
                </button>
                <Language />
                <DialogContent {...props} close={close} />
            </div>
        </dialog>
    );
}

function DialogContent({ modal, mobile, unlocked, close, show, reset })
{
    const { t, modules } = useLocale();

    if (modal === 'help')
    {
        return (
            <>
                <div className="kicker">
                    <Icon name="vault" />
                    {t.guide}
                </div>
                <h2 id="dialog-title">{t.help}</h2>
                <p>{t.guide1}</p>
                <p>{t.guide2}</p>
                <p>{t.guide3}</p>
                <div className="actions">
                    <button className="primary" onClick={close}>
                        {t.explore}
                    </button>
                    <button className="outline red" onClick={() => show('recruiter')}>
                        {t.recruiter}
                    </button>
                    {unlocked.length > 0 && (
                        <button className="text-action" onClick={() => show('reset')}>
                            {t.reset}
                        </button>
                    )}
                </div>
            </>
        );
    }

    if (modal === 'reset')
    {
        return (
            <>
                <div className="kicker">
                    <Icon name="reset" />
                    {t.settings}
                </div>
                <h2 id="dialog-title">{t.reset}?</h2>
                <p>{t.resetText}</p>
                <div className="actions">
                    <button className="outline" onClick={close}>
                        {t.cancel}
                    </button>
                    <button className="outline red" onClick={reset}>
                        {t.reset}
                    </button>
                </div>
            </>
        );
    }

    return (
        <>
            <div className="kicker">
                <Icon name="lock" />
                {unlocked.length} / 5 {t.unlocked}
            </div>
            <h2 id="dialog-title">{t.locked}</h2>
            <p>{t.lockedText}</p>
            {!mobile && (
                <div className="choices">
                    {modules.map((m) => (
                        <button key={m.id} onClick={() => show(m.id)}>
                            <Icon name={m.icon} size={24} />
                            <span>{m.name}</span>
                            <Icon name={unlocked.includes(m.id) ? 'check' : 'lock'} size={18} />
                        </button>
                    ))}
                </div>
            )}
            <div className="actions">
                <button className="outline red" onClick={() => show('recruiter')}>
                    <Icon name="skip" size={16} />
                    {t.recruiter}
                </button>
                {unlocked.length > 0 && (
                    <button className="text-action" onClick={() => show('reset')}>
                        {t.reset}
                    </button>
                )}
            </div>
        </>
    );
}
