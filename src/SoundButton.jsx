import React, { useSyncExternalStore } from 'react';
import { useLocale } from './Language';
import { BitIcon as Icon } from './BitIcon';
import { isMuted, subscribeSound, toggleSound } from './audio';

export function SoundButton()
{
    const { t } = useLocale();
    const muted = useSyncExternalStore(subscribeSound, isMuted, () => true);
    const label = muted ? t.enable : t.mute;

    return (
        <button
            className="icon-btn sound-control"
            title={label}
            aria-label={label}
            onClick={toggleSound}
        >
            <Icon name={muted ? 'silent' : 'sound'} />
        </button>
    );
}
