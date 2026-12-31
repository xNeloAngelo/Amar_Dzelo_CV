import { winningLine, shuffle, touches } from './core.js';

export const levels = 5;

export const symbols = 'ABCDEF012345'.split('');

export const pairsAt = (level) => 2 + 2 * level;

export const echoAt = (level) => ({ length: level + 2, delay: 830 - level * 85 });

export function cpu(board, level)
{
    const free = (b) => b.flatMap((v, i) => (v ? [] : [i]));
    const choices = shuffle(free(board));
    const win = choices.find((i) => winningLine(board.with(i, 'O')));

    if (win !== undefined)
    {
        return win;
    }

    if (level === 1)
    {
        return choices[0];
    }

    const block = choices.find((i) => winningLine(board.with(i, 'X')));

    if (block !== undefined)
    {
        return block;
    }

    if (level === 2)
    {
        return choices[0];
    }

    function search(b, depth, player)
    {
        if (winningLine(b))
        {
            return -10 - depth;
        }

        if (!depth || !b.includes(null))
        {
            return 0;
        }

        return Math.max(
            ...free(b).map((i) => -search(b.with(i, player), depth - 1, player === 'O' ? 'X' : 'O'))
        );
    }

    if (!board[4])
    {
        return 4;
    }

    const depth = [0, 0, 0, 1, 3, 8][level];
    const value = (i) =>
        -search(board.with(i, 'O'), depth, 'X') + (i === 4 ? 0.2 : i % 2 === 0 ? 0.1 : 0);
    const scores = choices.map(value);

    return choices[scores.indexOf(Math.max(...scores))];
}

export const press = (board, i) =>
    board.map((x, j) => (j === i || touches(i, j, Math.sqrt(board.length)) ? !x : x));

export function solve(board)
{
    const n = Math.sqrt(board.length);
    let best = null;

    for (let mask = 0; mask < 2 ** n; mask++)
    {
        const moves = [];
        let b = board;

        for (let i = 0; i < b.length; i++)
        {
            if (i < n ? mask & (1 << i) : b[i - n])
            {
                moves.push(i);
                b = press(b, i);
            }
        }

        if (!b.some(Boolean) && (!best || moves.length < best.length))
        {
            best = moves;
        }
    }

    return best;
}

export function puzzle(level)
{
    const n = [3, 3, 4, 4, 5][level - 1];
    const cost = [3, 5, 6, 7, 10][level - 1];
    const cells = Array.from({ length: n * n }, (_, i) => i);

    const board = (moves) =>
        moves.reduce(
            press,
            cells.map(() => false)
        );

    for (let i = 0; i < 24; i++)
    {
        const b = board(shuffle(cells).slice(0, cost));

        if (solve(b).length === cost)
        {
            return { b, n, limit: cost + 8 - level };
        }
    }

    const b = board(
        [
            [0, 1, 2],
            [0, 1, 2, 3, 4],
            [0, 1, 2, 3, 4, 5],
            [0, 2, 3, 4, 5, 7, 8],
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        ][level - 1]
    );

    return { b, n, limit: cost + 8 - level };
}

export function route(level)
{
    const n = level * 2 + 3;
    const cells = Array(n * n).fill('#');
    const stack = [0];
    const neighbors = (i) =>
        [i - n, i + 1, i + n, i - 1].filter((j) => j >= 0 && j < cells.length && touches(i, j, n));
    let end = 0;
    let longest = 0;

    cells[0] = '.';

    while (stack.length)
    {
        const i = stack.at(-1);
        const j = shuffle(neighbors(i))
            .map((k) => 2 * k - i)
            .find((j) => cells[j] === '#' && Math.abs((i % n) - (j % n)) <= 2);

        if (j === undefined)
        {
            stack.pop();
            continue;
        }

        cells[j] = cells[(i + j) / 2] = '.';
        stack.push(j);

        if (stack.length - 1 > longest)
        {
            longest = stack.length - 1;
            end = j;
        }
    }

    cells[end] = 'E';

    return { n, cells, limit: longest * 2 + 14 - 2 * level };
}

const tags = [
    'N3LO',
    'PANI',
    'TRAX',
    'V0LT',
    'B1TS',
    'ZETA',
    'PIX3',
    'VEXX',
    'KILO',
    'NEON',
    'PUMA',
    'RUNE',
    'K4TO',
    'AXEL',
    'DASH',
    'LUNA',
    'NOVA',
    'RYU7',
    'ZEKE',
    'K1NG',
];

export const validTag = (tag) => typeof tag === 'string' && /^[A-Z0-9]{4}$/.test(tag);

export const seed = () =>
    shuffle(tags)
        .slice(0, 10)
        .map((tag, i) => ({
            tag,
            score:
                [15800, 11400, 8750, 6440, 5090, 3400, 2450, 1400, 830, 450][i] +
                Math.floor(Math.random() * 15) * 10,
        }));

export function rank(list, entry)
{
    const map = new Map();

    for (const row of [entry, ...list])
    {
        if (
            validTag(row?.tag) &&
            Number.isSafeInteger(row.score) &&
            row.score > 0 &&
            row.score > (map.get(row.tag)?.score || 0)
        )
        {
            map.set(row.tag, row);
        }
    }

    return [...map.values()].sort((a, b) => b.score - a.score).slice(0, 10);
}

const memory = new Map();

export function save(key, value)
{
    memory.set(key, value);

    try
    {
        localStorage.setItem('cv-vault.arcade.' + key, JSON.stringify(value));
    }
    catch
    {}
}

export function read(key)
{
    try
    {
        return JSON.parse(localStorage.getItem('cv-vault.arcade.' + key)) ?? memory.get(key);
    }
    catch
    {
        return memory.get(key);
    }
}

export function scores(id)
{
    const stored = read(id);

    if (Array.isArray(stored) && rank(stored).length === 10)
    {
        return rank(stored);
    }

    const list = seed();

    save(id, list);

    return list;
}

export function points(level, bonus, seconds)
{
    return 1000 * level + Math.max(0, bonus) + Math.max(0, 500 - 10 * Math.floor(seconds));
}
