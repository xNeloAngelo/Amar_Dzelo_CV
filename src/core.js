export const modules = [
    {
        id: 'projects',
        name: 'Projects',
        game: 'Tic-Tac-Toe',
        icon: 'folder',
        glyph: 'grid',
        goal: 'Play X. Get three in a row or force a draw.',
    },
    {
        id: 'experience',
        name: 'Experience',
        game: 'Memory Grid',
        icon: 'layers',
        glyph: 'cards',
        goal: 'Flip two cards at a time. Find all pairs before you run out of turns.',
    },
    {
        id: 'skills',
        name: 'Skills',
        game: 'Lights Out',
        icon: 'cap',
        glyph: 'circuit',
        goal: 'Turn off all lights. Each press flips a cross of tiles. Hints cost points.',
    },
    {
        id: 'about',
        name: 'About',
        game: 'Signal Echo',
        icon: 'user',
        glyph: 'wave',
        goal: 'Remember the flashes. Repeat the pattern in order.',
    },
    {
        id: 'contact',
        name: 'Contact',
        game: 'Data Route',
        icon: 'mail',
        glyph: 'route',
        goal: 'Reach the envelope. Tap nearby tiles or use the arrow keys.',
    },
];

export const allIds = modules.map((m) => m.id);

export const storageKey = 'cv-vault.progress.v1';

export function loadedScreen({ free, m }, unlocked)
{
    if (free)
    {
        return m ? 'game' : 'shelf';
    }

    return unlocked.includes(m.id) ? 'info' : 'game';
}

export function afterWin(unlocked, id, free)
{
    if (free)
    {
        return { unlocked, view: 'cleared' };
    }

    if (!allIds.includes(id))
    {
        throw new Error('Unknown module');
    }

    const next = [...new Set([...unlocked, id])];

    return { unlocked: next, view: next.length === modules.length ? 'open' : 'info' };
}

export function parseProgress(raw)
{
    try
    {
        const saved = JSON.parse(raw);

        return allIds.filter((k) => Array.isArray(saved) && saved.includes(k));
    }
    catch
    {
        return [];
    }
}

export function shuffle(list)
{
    const a = [...list];

    for (let i = a.length - 1; i > 0; i--)
    {
        const j = Math.floor(Math.random() * (i + 1));

        [a[i], a[j]] = [a[j], a[i]];
    }

    return a;
}

const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];

export const winningLine = (b) => lines.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);

export function botMove(b)
{
    const free = b.flatMap((v, i) => (v ? [] : [i]));

    for (const player of ['O', 'X'])
    {
        const win = free.find((i) => winningLine(b.with(i, player)));

        if (win !== undefined)
        {
            return win;
        }
    }

    return !b[4] ? 4 : shuffle(free)[0];
}

export function touches(a, b, n)
{
    return Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
}

export const flip = (board, index) =>
    board.map((v, i) => (i === index || touches(i, index, 3) ? !v : v));

export const dark = () => Array(9).fill(false);

export const newLights = () => shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3).reduce(flip, dark());

export function hint(board)
{
    for (let mask = 1; mask < 512; mask++)
    {
        const moves = board.flatMap((_, i) => (mask & (1 << i) ? [i] : []));

        if (!moves.reduce(flip, board).some(Boolean))
        {
            return moves[0];
        }
    }
}

export const maze = ['..#...', '.#..#.', '...##.', '##..#.', '...#..', '.#...E'].join('');

export function canMove(a, b)
{
    return b >= 0 && b < maze.length && touches(a, b, 6) && maze[b] !== '#';
}
