import React from 'react';

import { bitmap } from './bitmaps.js';
export { sectionIcons } from './bitmaps.js';

const paths = Object.fromEntries(
    Object.entries(bitmap).map(([key, rows]) => [
        key,
        rows
            .split(' ')
            .map((r, y) =>
                [...parseInt(r, 16).toString(2).padStart(16, '0')]
                    .map((v, x) => (v === '1' ? 'M' + x + ' ' + y + 'h1v1h-1z' : ''))
                    .join('')
            )
            .join(''),
    ])
);

export function BitIcon({ name, size = 20 })
{
    return (
        <svg
            aria-hidden="true"
            width={size}
            height={size}
            viewBox="0 0 16 16"
            fill="currentColor"
            shapeRendering="crispEdges"
        >
            <path d={paths[name === 'reset' ? 'replay' : name]} />
        </svg>
    );
}
