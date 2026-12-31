import React from 'react';

const icons = {
    folder: (
        <path d="M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20" />
    ),
    layers: <path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5" />,
    cap: <path d="m1 9 11-6 11 6-11 6zM6 12v5q6 6 12 0v-5M22 10v7" />,
    user: (
        <>
            <circle cx="12" cy="7" r="4" />
            <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" />
        </>
    ),
    mail: (
        <>
            <rect x="2" y="4.5" width="20" height="15" rx="2" />
            <path d="m3 6 9 7 9-7" />
        </>
    ),
    sound: <path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14" />,
    silent: <path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6" />,
    lock: (
        <>
            <rect x="5" y="10" width="14" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v1.5" />
        </>
    ),
    check: <path d="m4 13 5 5L20 6" />,
    close: <path d="m5 5 14 14M19 5 5 19" />,
    bolt: <path d="M14 2 3 14h8l-1 8 11-13h-8z" />,
    cube: <path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10" />,
    star: <path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />,
    pad: (
        <path d="M9 6h6c3.5-1 5 .5 6 4l1 6c0 3-2 4-4 2l-3-3H9l-3 3c-2 2-4 1-4-2l1-6c1-3.5 2.5-5 6-4zM6 11h4M8 9v4m7-2h.3m2-2h.3" />
    ),
    reset: <path d="M4 9a8.4 8.4 0 1 1 0 6m0-11v5h5" />,
    skip: <path stroke="none" fill="currentColor" d="M3 5v14l10-7zm10 0v14l10-7z" />,
    expand: <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />,
    contract: <path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6" />,
    grid: <path d="M9 3v18m6-18v18M3 9h18M3 15h18M4 4l2 2m-2 0 2-2m12 13 3 3m-3 0 3-3" />,
    cards: (
        <>
            <rect x="10" y="7" width="11" height="14" rx="2" />
            <path d="M6 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2M15.5 11v6m-3-3h6" />
        </>
    ),
    circuit: (
        <>
            <path d="M8 2v3m8-3v3M5 8H2m3 8H2m20-8h-3m3 8h-3M8 19v3m8-3v3M10 10h4v4h-4z" />
            <rect x="5" y="5" width="14" height="14" rx="2" />
        </>
    ),
    wave: <path d="M2 12h4l3-9 5 18 3-9h5" />,
    route: (
        <>
            <circle cx="5" cy="6" r="3" />
            <circle cx="19" cy="18" r="3" />
            <path d="M8 6h10a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h10" />
        </>
    ),
    download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />,
    phone: <path d="M4 3h5l1 5-3 2q2 5 7 7l2-3 5 1v5c0 3-8 1-13-4C2 10 1 3 4 3Z" />,
    pin: (
        <>
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
        </>
    ),
    link: <path d="M9 15l6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 0 1-6-6l2-2" />,
    vault: (
        <>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v5m0 8v5M3 12h5m8 0h5" />
        </>
    ),
    up: <path d="m5 15 7-7 7 7" />,
    info: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v6m0-10v.3" />
        </>
    ),
};

export function Icon({ name, size = 21, ...props })
{
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.85"
            aria-hidden="true"
            {...props}
        >
            {icons[name]}
        </svg>
    );
}
