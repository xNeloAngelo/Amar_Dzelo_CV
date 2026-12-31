export const tracks = {
    music: './audio/music.mp3',
    select: './audio/select.mp3',
    boot: './audio/boot.mp3',
    life: './audio/life.mp3',
    over: './audio/over.mp3',
    unlock: './audio/unlock.mp3',
};

const preference = 'cv-vault.muted';
const clips = new Map();
const voices = new Map();
let music;
let context;
let muted = false;
let inRoom = false;
let activated = false;
const listeners = new Set();

try
{
    muted = globalThis.localStorage?.getItem(preference) === 'yes';
}
catch
{}

export function isMuted()
{
    return muted || !activated;
}

export function subscribeSound(listener)
{
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function notifyListeners()
{
    for (const listener of listeners)
    {
        listener();
    }
}

function loadCue(name)
{
    if (!clips.has(name))
    {
        const decoded = fetch(tracks[name])
            .then((response) =>
            {
                if (!response.ok)
                {
                    throw new Error('Missing audio cue');
                }

                return response.arrayBuffer();
            })
            .then((bytes) => context.decodeAudioData(bytes))
            .catch(() =>
            {
                clips.delete(name);
                return null;
            });

        clips.set(name, decoded);
    }

    return clips.get(name);
}

function stopVoice(name)
{
    const voice = voices.get(name);

    if (voice)
    {
        if (voice.level)
        {
            const now = context.currentTime;

            voice.level.gain.setValueAtTime(1, now);
            voice.level.gain.linearRampToValueAtTime(0, now + 0.012);
            voice.source.stop(now + 0.012);
        }
        else
        {
            voice.source?.stop();
        }
        voices.delete(name);
    }
}

function syncPlayback()
{
    if (!activated || muted || document.hidden || !inRoom)
    {
        music?.pause();

        for (const name of voices.keys())
        {
            if (name !== 'unlock' || muted || document.hidden)
            {
                stopVoice(name);
            }
        }

        return;
    }

    if (!music)
    {
        music = new Audio(tracks.music);
        music.loop = true;
    }

    if (music.paused)
    {
        music.play().catch(() => {});
    }

    try
    {
        if (!context)
        {
            const AudioEngine = window.AudioContext || window.webkitAudioContext;
            context = new AudioEngine();

            for (const name of Object.keys(tracks))
            {
                if (name !== 'music')
                {
                    loadCue(name);
                }
            }
        }

        if (context.state !== 'running')
        {
            context.resume().catch(() => {});
        }
    }
    catch
    {}
}

export function toggleSound()
{
    muted = !isMuted();
    activated = true;

    try
    {
        localStorage.setItem(preference, muted ? 'yes' : 'no');
    }
    catch
    {}

    syncPlayback();

    if (!muted)
    {
        sound();
    }

    notifyListeners();
}

export function setRoomAudio(active)
{
    inRoom = active;
    syncPlayback();
}

export function listenForAudio()
{
    function activate(event)
    {
        if (!inRoom || event.target?.closest?.('.sound-control') || event.repeat)
        {
            return;
        }

        if (!activated)
        {
            activated = true;
            notifyListeners();
        }

        syncPlayback();
    }

    const gestures = ['pointerup', 'keydown', 'click'];

    for (const event of gestures)
    {
        window.addEventListener(event, activate, true);
    }

    document.addEventListener('visibilitychange', syncPlayback);

    return () =>
    {
        for (const event of gestures)
        {
            window.removeEventListener(event, activate, true);
        }

        document.removeEventListener('visibilitychange', syncPlayback);
        setRoomAudio(false);
    };
}

function tone(hz, pad)
{
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const now = context.currentTime;
    const end = now + (pad ? 0.3 : 0.34);

    oscillator.frequency.setValueAtTime(pad ? hz : 520, now);
    oscillator.frequency.exponentialRampToValueAtTime(pad ? hz : 1130, end);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(0.14, now + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    envelope.connect(context.destination);
    oscillator.connect(envelope);

    return oscillator;
}

export async function sound(name = 'select', hz)
{
    if (!context || muted || !inRoom || document.hidden)
    {
        return;
    }

    stopVoice(name);
    const voice = {};
    voices.set(name, voice);

    const pitched = name === 'pad' || name === 'pass';
    const buffer = pitched ? null : await loadCue(name);

    if (voices.get(name) !== voice)
    {
        return;
    }

    if (pitched)
    {
        voice.source = tone(hz, name === 'pad');
    }
    else if (buffer)
    {
        voice.source = context.createBufferSource();
        voice.source.buffer = buffer;
        voice.level = context.createGain();
        voice.source.connect(voice.level).connect(context.destination);
    }
    else
    {
        voices.delete(name);
        return;
    }

    voice.source.onended = () =>
    {
        if (voices.get(name) === voice)
        {
            voices.delete(name);
        }
    };

    voice.source.start();

    if (pitched)
    {
        voice.source.stop(context.currentTime + 0.35);
    }
}

export function stopBoot()
{
    stopVoice('boot');
}
