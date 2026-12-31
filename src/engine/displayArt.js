import { bitmap } from '../bitmaps.js';

const masks = Object.fromEntries(
    Object.entries(bitmap).map(([key, rows]) => [
        key,
        rows.split(' ').map((row) => parseInt(row, 16).toString(2).padStart(16, '0')),
    ])
);

const art = {
    folder: [
        '.WWWW......',
        'WYYYYW.....',
        'WYYYYWWWWW.',
        'WOOOOOOOOOW',
        'WWWWWWWWWWW',
        'WYYYYYYYYYO',
        'WYYYYYYYYYO',
        'WYYYYYYYYYO',
        'WYYYYYYYYYO',
        '.OOOOOOOOO.',
    ],
    cursor: [
        'WW........',
        'WBW.......',
        'WBBW......',
        'WBBBW.....',
        'WBBBBW....',
        'WBBBBBW...',
        'WBBBBBBW..',
        'WBBBBBBBW.',
        'WBBBBWWWWW',
        'WBBWBBW...',
        'WBW.WBBW..',
        'WW..WBBW..',
        '.....WW...',
    ],
    envelope: [
        '.WWWWWWWWWWWWWWWW.',
        'WWCCCCCCCCCCCCCCWW',
        'CWWBBBBBBBBBBBBWWC',
        'CCWWBBBBBBBBBBWWCC',
        'CCCWWBBBBBBBBWWCCC',
        'CCCCWWBBBBBBWWCCCC',
        'CCCCCWWBBBBWWCCCCC',
        'CCCCBBWWBBWWBBCCCC',
        'CCCBBCCWWWWCCBBCCC',
        'CCBBCCCCCCCCCCBBCC',
        'CBBCCCCCCCCCCCCBBC',
        'BBCCCCCCCCCCCCCCBB',
        '.BBBBBBBBBBBBBBBB.',
    ],
    alien: [
        '..1.....1..',
        '...1...1...',
        '..1111111..',
        '.11..1..11.',
        '11111111111',
        '1.1111111.1',
        '1.1.....1.1',
        '...11.11...',
    ],
    spark: ['..1..', '.111.', '11111', '.111.', '..1..'],
    jewel: ['..111..', '.1WWW1.', '1WW1111', '1W11111', '1111111', '.11111.', '..111..'],
};

const ink = '#080d26';
const ice = '#f4ffff';
const cyan = '#54f6ff';
const gold = '#ffde60';
const pink = '#ff75c9';
const mint = '#5affbd';
const colors = { W: ice, C: cyan, Y: gold, O: '#ff8839', B: '#2244b0' };

export const accents = [cyan, pink, mint, '#c9a0ff', gold];

export function pixelArt(context)
{
    function rect(x, y, width, height, color)
    {
        context.fillStyle = color;
        context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    }

    function sprite(key, cx, cy, scale, color = ice)
    {
        const rows = art[key] || masks[key];
        const left = cx - (rows[0].length * scale) / 2;
        const top = cy - (rows.length * scale) / 2;

        rows.forEach((row, y) =>
        {
            for (let x = 0; x < row.length; x++)
            {
                const pixel = row[x];

                if (pixel !== '.' && pixel !== '0')
                {
                    rect(left + x * scale, top + y * scale, scale, scale, colors[pixel] || color);
                }
            }
        });
    }

    function folders(count)
    {
        const total = Math.min(8, Math.max(0, count));
        const columns = Math.min(4, total);
        const rows = Math.ceil(total / columns);
        const scale = rows === 1 ? 10 : 8;

        for (let i = 0; i < total; i++)
        {
            const row = Math.floor(i / columns);
            const inRow = Math.min(columns, total - row * columns);
            const x = 328 + (i % columns - (inRow - 1) / 2) * 136;
            const y = rows === 1 ? 218 : 158 + row * 95;

            sprite('folder', x, y, scale);

            if (i === total - 1)
            {
                sprite('cursor', x + 45, y + 26, 5);
            }
        }
    }

    function timeline(years, label)
    {
        const step = 480 / Math.max(1, years.length - 1);

        if (years.length > 1)
        {
            rect(88, 205, 480, 12, pink);
        }

        years.forEach((year, i) =>
        {
            const x = years.length === 1 ? 328 : Math.round(88 + step * i);
            const up = i % 2 === 1;
            const color = i === years.length - 1 ? gold : up ? pink : cyan;

            rect(x - 4, up ? 162 : 211, 8, 49, '#c25ada');
            rect(x - 32, 179, 64, 64, ink);
            sprite('jewel', x, 211, 8, color);
            label(year, x, up ? 135 : 284, 48, 136, color);
        });
    }

    function skillTree()
    {
        rect(128, 213, 400, 12, mint);
        rect(322, 169, 12, 48, mint);

        for (const [i, glyph] of ['grid', 'circuit', 'pad'].entries())
        {
            const x = 128 + i * 200;
            const color = [cyan, mint, pink][i];

            rect(x - 6, 213, 12, 47, mint);
            rect(x - 47, 237, 94, 78, '#213062');
            rect(x - 47, 237, 94, 6, color);
            sprite(glyph, x, 277, 5, color);
        }

        sprite('star', 328, 155, 6, gold);
    }

    function contact()
    {
        sprite('envelope', 306, 145, 16);
        rect(400, 32, 84, 78, ink);
        rect(409, 41, 66, 60, '#ff426d');
        rect(437, 53, 12, 36, ice);
        rect(437, 95, 12, 6, ice);

        for (const x of [97, 515])
        {
            sprite('spark', x, 145, 11, gold);
        }
    }

    function arcade()
    {
        for (let row = 0; row < 3; row++)
        {
            for (let col = 0; col < 5; col++)
            {
                sprite('alien', 93 + col * 104, 62 + row * 72, 7, [pink, cyan, gold][row]);
            }
        }
    }

    return { rect, sprite, folders, timeline, skillTree, contact, arcade };
}
