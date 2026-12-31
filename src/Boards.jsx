import React, { useState, useEffect, useRef } from 'react';
import { winningLine, shuffle, touches } from './core';
import { cpu, symbols, pairsAt, echoAt, press, puzzle, solve, route } from './arcade';
import { Pixel, Sprite } from './Pixel';
import { sound } from './audio';
import { useLocale } from './Language';

function TicTacToe({ level, finish, fail })
{
    const { t } = useLocale();
    const [board, set] = useState(() => Array(9).fill(null));
    const line = winningLine(board);
    const waiting = board.filter(Boolean).length % 2 === 1;
    const result = line ? board[line[0]] : !board.includes(null) ? 'draw' : '';

    useEffect(() =>
    {
        if (!result && !waiting)
        {
            return;
        }

        const timer = setTimeout(
            () =>
            {
                if (result === 'O')
                {
                    fail();
                }
                else if (result)
                {
                    finish(result === 'X' ? 600 : 100);
                }
                else
                {
                    set(board.with(cpu(board, level), 'O'));
                    sound();
                }
            },
            result ? 680 : 370
        );

        return () => clearTimeout(timer);
    }, [board]);

    return (
        <>
            <div role="status">
                {result
                    ? result === 'draw'
                        ? t.draw
                        : result + ' × 3'
                    : waiting
                      ? t.thinking
                      : t.your + ' · X'}
            </div>
            <div className="board-slot">
                <div className="board tic">
                    {board.map((value, i) => (
                        <button
                            key={i}
                            className={(value || '') + (line?.includes(i) ? ' streak' : '')}
                            aria-label={t.tile + ' ' + (i + 1) + (value ? ' ' + value : '')}
                            disabled={!!value || !!result || waiting}
                            onClick={() =>
                            {
                                sound();
                                set(board.with(i, 'X'));
                            }}
                        >
                            {value && <Pixel>{value}</Pixel>}
                        </button>
                    ))}
                </div>
            </div>
        </>
    );
}

function Memory({ level, finish, fail })
{
    const { t } = useLocale();
    const pairs = pairsAt(level);
    const [deck] = useState(() => shuffle([...symbols.slice(0, pairs), ...symbols.slice(0, pairs)]));
    const [open, turn] = useState([]);
    const [found, match] = useState([]);
    const [left, spend] = useState(pairs * 2 + 6 - level);

    useEffect(() =>
    {
        if (open.length !== 2)
        {
            return;
        }

        const good = deck[open[0]] === deck[open[1]];

        const timer = setTimeout(
            () =>
            {
                if (good && found.length + 2 === deck.length)
                {
                    return finish((left - 1) * 60);
                }

                if (left === 1)
                {
                    return fail();
                }

                if (good)
                {
                    sound();
                    match([...found, ...open]);
                }

                spend(left - 1);
                turn([]);
            },
            good ? 280 : 880 - level * 78
        );

        return () => clearTimeout(timer);
    }, [open]);

    const cols = [4, 4, 4, 5, 6][level - 1];

    return (
        <>
            <div role="status">
                {t.pairs} {found.length / 2}/{pairs} · {t.turns} {left}
            </div>
            <div className="board-slot">
                <div
                    className="board pairs"
                    style={{ '--cols': cols, '--ratio': (cols * cols) / deck.length }}
                >
                    {deck.map((name, i) =>
                    {
                        const done = found.includes(i);
                        const up = done || open.includes(i);

                        return (
                            <button
                                key={i}
                                aria-label={t.tile + ' ' + (i + 1) + (up ? ' ' + name : '')}
                                className={done ? 'found' : up ? 'seen' : ''}
                                disabled={up || open.length === 2}
                                onClick={() =>
                                {
                                    sound();
                                    turn([...open, i]);
                                }}
                            >
                                {up ? <Sprite id={name} /> : <Pixel>?</Pixel>}
                            </button>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

function Lights({ level, finish, fail })
{
    const { t } = useLocale();
    const [{ b, n, limit }] = useState(() => puzzle(level));
    const [board, set] = useState(b);
    const [suggest, hint] = useState(-1);
    const [hints, count] = useState(0);
    const [left, spend] = useState(limit);

    function toggle(i)
    {
        const next = press(board, i);

        sound();
        set(next);
        hint(-1);
        spend(left - 1);

        if (!next.some(Boolean))
        {
            finish((left - 1) * 95 - hints * 160);
        }
        else if (left === 1)
        {
            fail();
        }
    }

    return (
        <>
            <div role="status">
                {t.lit} {board.filter(Boolean).length} · {t.turns} {left}
            </div>
            <div className="board-slot">
                <div className="board lights" style={{ '--cols': n }}>
                    {board.map((on, i) => (
                        <button
                            key={i}
                            aria-label={t.light + ' ' + (i + 1) + (suggest === i ? ', ' + t.hint : '')}
                            aria-pressed={on}
                            className={(on ? 'lit' : '') + (suggest === i ? ' suggest' : '')}
                            onClick={() => toggle(i)}
                        >
                            <i />
                        </button>
                    ))}
                </div>
            </div>
            <button
                className="key"
                disabled={suggest >= 0}
                onClick={() =>
                {
                    hint(solve(board)[0]);
                    count(hints + 1);
                }}
            >
                {t.hint}
            </button>
        </>
    );
}

function Echo({ level, finish, fail, blocked })
{
    const { t } = useLocale();
    const { length, delay } = echoAt(level);
    const [pattern] = useState(() => Array.from({ length }, () => Math.floor(Math.random() * 4)));
    const [phase, set] = useState('ready');
    const [lit, flash] = useState(-1);
    const [step, advance] = useState(0);
    const [plays, watch] = useState(0);
    const timer = useRef();

    function play(i)
    {
        flash(i);
        sound('pad', [300, 430, 530, 645][i]);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => flash(-1), delay * 0.59);
    }

    useEffect(() => () => clearTimeout(timer.current), []);

    useEffect(() =>
    {
        if (phase !== 'watch' || blocked)
        {
            return;
        }

        const timers = pattern.map((v, i) => setTimeout(() => play(v), 300 + i * delay));

        timers.push(setTimeout(() => set('repeat'), 300 + length * delay));

        return () => timers.forEach(clearTimeout);
    }, [phase, blocked]);

    function press(i)
    {
        if (phase !== 'repeat')
        {
            return;
        }

        play(i);

        if (pattern[step] !== i)
        {
            return fail();
        }

        if (step + 1 === length)
        {
            return finish(600 - (plays - 1) * 180);
        }

        advance(step + 1);
    }

    return (
        <>
            <div role="status">
                {t[phase]} · {step}/{length} {phase === 'watch' && lit >= 0 ? ' › ' + (lit + 1) : ''}
            </div>
            <div className="board-slot">
                <div className="board echo" style={{ '--cols': 2 }}>
                    {['#57eaff', '#ff75ae', '#ffd451', '#70f594'].map((color, i) => (
                        <button
                            key={i}
                            disabled={phase !== 'repeat'}
                            style={{ '--pad': color }}
                            className={lit === i ? 'lit' : ''}
                            onClick={() => press(i)}
                        >
                            <Pixel>{i + 1}</Pixel>
                        </button>
                    ))}
                </div>
            </div>
            <button
                disabled={phase === 'watch'}
                className="key"
                onClick={() =>
                {
                    advance(0);
                    set('watch');
                    watch(plays + 1);
                }}
            >
                {phase === 'ready' ? t.seq : t.repeatSeq}
            </button>
        </>
    );
}

function Route({ level, finish, fail, blocked })
{
    const { t } = useLocale();
    const [{ cells, n, limit }] = useState(() => route(level));
    const [trail, set] = useState([0]);
    const [left, spend] = useState(limit);
    const pos = trail.at(-1);
    const dirs = { Left: -1, Up: -n, Down: n, Right: 1 };

    function valid(to)
    {
        return !!cells[to] && cells[to] !== '#' && touches(pos, to, n);
    }

    function move(to)
    {
        if (!valid(to))
        {
            return;
        }

        set(trail.includes(to) ? trail.slice(0, trail.indexOf(to) + 1) : [...trail, to]);
        sound();
        spend(left - 1);

        if (cells[to] === 'E')
        {
            finish((left - 1) * 65);
        }
        else if (left === 1)
        {
            fail();
        }
    }

    useEffect(() =>
    {
        function keys(e)
        {
            if (blocked || e.target.closest('input,select') || !e.key.startsWith('Arrow'))
            {
                return;
            }

            const delta = dirs[e.key.slice(5)];

            if (delta)
            {
                e.preventDefault();
                move(pos + delta);
            }
        }

        window.addEventListener('keydown', keys);

        return () => window.removeEventListener('keydown', keys);
    }, [trail, blocked]);

    return (
        <>
            <div role="status">
                {t.turns} {left}
            </div>
            <div className="board-slot">
                <div className="board maze" style={{ '--cols': n }}>
                    {cells.map((v, i) => (
                        <button
                            key={i}
                            disabled={!valid(i)}
                            aria-label={
                                t.row +
                                ' ' +
                                (Math.floor(i / n) + 1) +
                                ' ' +
                                t.column +
                                ' ' +
                                ((i % n) + 1) +
                                (v === 'E' ? ' ' + t.destination : '')
                            }
                            className={
                                pos === i
                                    ? 'current'
                                    : v === '#'
                                      ? 'wall'
                                      : v === 'E'
                                        ? 'end'
                                        : trail.includes(i)
                                          ? 'trail'
                                          : ''
                            }
                            onClick={() => move(i)}
                        >
                            {pos === i ? <i /> : v === 'E' ? <Sprite id="contact" /> : null}
                        </button>
                    ))}
                </div>
            </div>
            <div className="pad">
                {Object.entries(dirs).map(([dir, delta], i) => (
                    <button
                        key={dir}
                        className="key"
                        aria-label={t[dir]}
                        onClick={() => move(pos + delta)}
                    >
                        {'◀▲▼▶'[i]}
                    </button>
                ))}
            </div>
        </>
    );
}

export const boards = {
    projects: TicTacToe,
    experience: Memory,
    skills: Lights,
    about: Echo,
    contact: Route,
};
