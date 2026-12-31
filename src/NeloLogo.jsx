import React from 'react';

const n =
    'M8 0L13 0L13 2L14 2L14 5L15 5L15 8L16 8L16 6L17 6L17 4L18 4L18 2L19 2L19 0L24 0L24 2L23 2L23 4L22 4L22 6L21 6L21 8L20 8L20 10L19 10L19 12L18 12L18 14L17 14L17 16L12 16L12 14L11 14L11 10L10 10L10 9L0 9L0 8L5 8L5 7L9 7L9 6L1 6L1 5L6 5L6 4L7 4L7 2L8 2ZM3 10L8 10L8 12L7 12L7 14L6 14L6 16L1 16L1 14L2 14L2 12L3 12Z';
const reversedE =
    'M26 0L38 0L38 2L37 2L37 4L36 4L36 6L35 6L35 8L34 8L34 10L33 10L33 12L32 12L32 14L31 14L31 16L19 16L19 15L20 15L20 14L21 14L21 12L29 12L29 10L23 10L23 8L24 8L24 7L25 7L25 6L31 6L31 5L32 5L32 4L24 4L24 2L25 2L25 1L26 1Z';
const l =
    'M40 0L45 0L45 2L44 2L44 4L43 4L43 6L42 6L42 8L41 8L41 10L40 10L40 12L44 12L44 14L43 14L43 16L33 16L33 14L34 14L34 12L35 12L35 10L36 10L36 8L37 8L37 6L38 6L38 4L39 4L39 2L40 2Z';
const o =
    'M53 0L63 0L63 1L64 1L64 4L63 4L63 6L62 6L62 8L61 8L61 10L60 10L60 12L59 12L59 14L57 14L57 15L56 15L56 16L46 16L46 15L45 15L45 12L46 12L46 10L47 10L47 8L48 8L48 6L49 6L49 4L50 4L50 2L52 2L52 1L53 1ZM54 4L54 6L53 6L53 8L52 8L52 10L51 10L51 12L55 12L55 10L56 10L56 8L57 8L57 6L58 6L58 4Z';
const wordmark = n + reversedE + l + o;

export function NeloLogo()
{
    return (
        <svg
            className="site-logo"
            role="img"
            aria-label="NƎLO"
            viewBox="-2 -2 68 22"
            shapeRendering="crispEdges"
        >
            <title>NƎLO</title>
            <g fillRule="evenodd">
                <path d={wordmark} fill="#080921" stroke="#080921" strokeWidth="3" />
                <path d={wordmark} transform="translate(0 2)" fill="#ff65c8" />
                <path d={wordmark} transform="translate(0 1)" fill="#3d247a" />
                <path d={wordmark} fill="#f1fdff" />
                <path d={reversedE} fill="#60f6ff" />
            </g>
        </svg>
    );
}
