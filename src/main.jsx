import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { parseProgress, storageKey, afterWin, loadedScreen } from './core';
import { Resume } from './Resume';
import { Terminal } from './Terminal';
import { VaultDialog } from './VaultDialog';
import { Room } from './Room';
import { sound, listenForAudio, setRoomAudio, stopBoot } from './audio';
import { loading } from './engine/camera.js';
import { LanguageProvider, useLocale } from './Language';
import './room.css';
import './panels.css';
import './resume.css';
import './terminal.css';
import './explorer.css';
import './arcade.css';

const mobileLayout = window.matchMedia(
    '(pointer: coarse), (max-width: 760px), (max-aspect-ratio: 6/5)'
);

function App()
{
    const [mobile, setMobile] = useState(mobileLayout.matches);

    useEffect(() =>
    {
        const update = () => setMobile(mobileLayout.matches);

        mobileLayout.addEventListener('change', update);

        return () => mobileLayout.removeEventListener('change', update);
    }, []);

    const { t, modules, data } = useLocale();

    const [unlocked, setUnlocked] = useState(() =>
    {
        try
        {
            return parseProgress(localStorage.getItem(storageKey));
        }
        catch
        {
            return [];
        }
    });

    const [modal, setModal] = useState('');
    const [phase, setPhase] = useState('home');
    const [station, setStation] = useState(null);
    const [cv, setCV] = useState(location.hash === '#cv');
    const target = station?.free ? 'arcade' : station?.m?.id || '';

    useEffect(listenForAudio, []);
    useEffect(() => setRoomAudio(!cv), [cv]);

    useEffect(() =>
    {
        function route()
        {
            setCV(location.hash === '#cv');
            setModal('');
            setStation(null);
            setPhase('home');
            window.scrollTo(0, 0);
        }

        window.addEventListener('hashchange', route);

        return () => window.removeEventListener('hashchange', route);
    }, []);

    useEffect(() =>
    {
        document.title = data.name + ' · ' + (cv ? data.role : t.title);
    }, [cv, data, t]);

    useEffect(() =>
    {
        if (phase !== 'screen' || station?.kind !== 'boot')
        {
            return;
        }

        sound('boot');
        const kind = loadedScreen(station, unlocked);
        const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : loading;

        const job = setTimeout(() =>
        {
            setStation({ ...station, kind });
        }, time);

        return () =>
        {
            clearTimeout(job);
            stopBoot();
        };
    }, [station, phase, unlocked]);

    function enter()
    {
        location.hash = 'cv';
        setCV(true);
        window.scrollTo(0, 0);
    }

    function back()
    {
        history.replaceState(null, '', location.pathname + location.search);
        setStation(null);
        setPhase('home');
        setCV(false);
        window.scrollTo(0, 0);
    }

    function close()
    {
        sound();
        setModal('');
    }

    function reveal(mode)
    {
        setModal('');
        setStation(null);
        setPhase(mode);
        sound('unlock');
    }

    function show(id)
    {
        if (phase !== 'home')
        {
            return;
        }

        if (id === 'recruiter')
        {
            return reveal('breach');
        }

        if (id === 'door' && unlocked.length === 5)
        {
            return reveal('open');
        }

        const selectedModule = modules.find((module) => module.id === id);
        const freePlay = id === 'arcade';

        sound();

        if (selectedModule || freePlay)
        {
            setModal('');
            setStation({ kind: 'boot', m: selectedModule, free: freePlay });
            setPhase('in');
        }
        else
        {
            setModal(id);
        }
    }

    function arrive(completedPhase)
    {
        if (completedPhase !== phase)
        {
            return;
        }

        if (completedPhase === 'in')
        {
            setPhase('screen');
        }
        else if (completedPhase === 'out')
        {
            if (station?.final)
            {
                reveal('open');
            }
            else
            {
                setPhase('home');
                setStation(null);
            }
        }
        else if (completedPhase === 'open' || completedPhase === 'breach')
        {
            enter();
        }
    }

    function complete(id, claim = false)
    {
        if (station.practice)
        {
            if (!claim)
            {
                setStation({ ...station, kind: 'info', practice: false });
            }

            return;
        }

        const { unlocked: next, view } = afterWin(unlocked, id, station.free);

        if (view === 'cleared')
        {
            return;
        }

        setUnlocked(next);

        try
        {
            localStorage.setItem(storageKey, JSON.stringify(next));
        }
        catch
        {}

        setStation({ ...station, kind: claim ? 'game' : 'info', final: view === 'open' });
    }

    function resetProgress()
    {
        setUnlocked([]);

        try
        {
            localStorage.removeItem(storageKey);
        }
        catch
        {}

        close();
    }

    if (cv)
    {
        return <Resume back={back} />;
    }

    return (
        <>
            <Room {...{ show, unlocked, target, phase, arrive, mobile }}>
                {phase === 'screen' && station && (
                    <Terminal
                        {...{ station, unlocked, change: setStation, complete }}
                        close={() =>
                        {
                            sound();
                            setPhase('out');
                        }}
                    />
                )}
            </Room>
            {modal && (
                <VaultDialog
                    key={modal}
                    modal={modal}
                    mobile={mobile}
                    unlocked={unlocked}
                    show={show}
                    close={close}
                    reset={resetProgress}
                />
            )}
        </>
    );
}

function mount()
{
    createRoot(document.getElementById('root')).render(
        <LanguageProvider>
            <App />
        </LanguageProvider>
    );
}

if (document.fonts)
{
    document.fonts.load('100px VaultPixel').then(mount, mount);
}
else
{
    mount();
}
