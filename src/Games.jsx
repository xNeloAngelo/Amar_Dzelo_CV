import React, { useState, useRef, useEffect } from 'react';
import { sound } from './audio';
import { useLocale } from './Language';
import { boards } from './Boards';
import { Pixel, Sprite } from './Pixel';
import { levels, points, rank, read, save, scores, validTag } from './arcade';

const colors = {
    projects: '#50e9ff',
    experience: '#ff80bd',
    skills: '#a5f663',
    about: '#c099ff',
    contact: '#ffbe55',
};

const digits = (n) => String(n).padStart(6, '0');

export function Arcade({ play })
{
    const { t, modules } = useLocale();
    const [best] = useState(() => modules.map((m) => scores(m.id)[0].score));

    return (
        <div className="cabinet">
            <header>
                <Sprite id="alien" />
                <h2>
                    <Pixel>{t.arcade}</Pixel>
                </h2>
                <b>{t.free}</b>
            </header>
            <div className="game-list">
                {modules.map((m, i) => (
                    <button key={m.id} style={{ '--accent': colors[m.id] }} onClick={() => play(m)}>
                        <Sprite id={m.id} />
                        <Pixel>{m.game}</Pixel>
                        <small>
                            {t.best} {digits(best[i])}
                        </small>
                        <b>▶ {t.play}</b>
                    </button>
                ))}
            </div>
            <footer>★ {t.chooseGame} ★</footer>
        </div>
    );
}

function Scores({ rows, tag, change, close })
{
    const { t } = useLocale();
    const [draft, edit] = useState(tag);

    return (
        <aside className="ranks" aria-label={t.local}>
            <div>
                <Sprite id="cup" />
                <Pixel>{t.top}</Pixel>
            </div>
            <ol>
                {rows.map(({ tag: name, score }, i) => (
                    <li key={name} className={name === tag ? 'mine' : ''}>
                        <span>{String(i + 1).padStart(2, '0')}</span>
                        <b>{name}</b>
                        <span>{digits(score)}</span>
                    </li>
                ))}
            </ol>
            <label>
                {t.tag}
                <input
                    maxLength={4}
                    value={draft}
                    autoComplete="off"
                    spellCheck="false"
                    pattern="[A-Z0-9]{4}"
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                    {
                        const value = e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, '')
                            .slice(0, 4);

                        edit(value);

                        if (validTag(value))
                        {
                            change(value);
                        }
                    }}
                    onBlur={() => edit(tag)}
                    onKeyDown={(e) =>
                    {
                        if (e.key === 'Enter')
                        {
                            e.target.blur();
                        }
                    }}
                />
            </label>
            <small>{t.local}</small>
            <button className="key leaderboard-toggle" onClick={close}>
                {t.close}
            </button>
        </aside>
    );
}

export function Game({ module: m, free, complete, goBack })
{
    const { t } = useLocale();
    const Board = boards[m.id];
    const [level, setLevel] = useState(1);
    const [lives, setLives] = useState(3);
    const [score, setScore] = useState(0);
    const [round, next] = useState(0);
    const [status, set] = useState('live');
    const [show, showScores] = useState(false);
    const [tag, setTag] = useState(() => (validTag(read('player')) ? read('player') : 'P1AY'));
    const game = useRef(null);

    useEffect(() =>
    {
        if (!show)
        {
            return;
        }

        const observer = new ResizeObserver(() =>
        {
            if (game.current?.querySelector('footer .leaderboard-toggle').offsetWidth === 0)
            {
                showScores(false);
            }
        });

        observer.observe(game.current);
        game.current.querySelector('.ranks .key').focus({ preventScroll: true });

        return () => observer.disconnect();
    }, [show]);

    const [rows, setRows] = useState(() => scores(m.id));
    const before = useRef(null);
    const start = useRef(0);
    const ended = useRef(false);

    useEffect(() =>
    {
        start.current = performance.now();
        ended.current = false;
    }, [round]);

    function finish(bonus)
    {
        if (ended.current)
        {
            return;
        }

        ended.current = true;
        const total = score + points(level, bonus, (performance.now() - start.current) / 1000);

        before.current = scores(m.id);
        const player = read('player');
        const list = rank(before.current, { tag: validTag(player) ? player : tag, score: total });

        save(m.id, list);
        setRows(list);
        setScore(total);
        set(level === levels ? 'won' : 'cleared');
        sound('pass');

        if (!free && level === 1)
        {
            complete(m.id, true);
        }
    }

    function rename(value)
    {
        save('player', value);
        setTag(value);

        if (before.current && score > 0)
        {
            const list = rank(before.current, { tag: value, score });

            save(m.id, list);
            setRows(list);
        }
    }

    function fail()
    {
        if (ended.current)
        {
            return;
        }

        ended.current = true;
        setLives(lives - 1);
        set(lives === 1 ? 'over' : 'lost');
        sound(lives === 1 ? 'over' : 'life');
    }

    function begin(restart)
    {
        if (restart)
        {
            setLevel(1);
            setLives(3);
            setScore(0);
        }
        else if (status === 'cleared')
        {
            setLevel(level + 1);
        }

        before.current = null;
        next(round + 1);
        set('live');
        sound();
    }

    const live = status === 'live';
    const success = status === 'cleared' || status === 'won';

    return (
        <div
            ref={game}
            className={'game' + (show ? ' show-scores' : '')}
            style={{ '--accent': colors[m.id] }}
            onKeyDown={(e) =>
            {
                if (show && e.key === 'Escape')
                {
                    e.stopPropagation();
                    showScores(false);
                }
            }}
        >
            <header>
                <Sprite id={m.id} />
                <h2>
                    <Pixel>{m.game}</Pixel>
                </h2>
                <b>{free ? t.free : m.name}</b>
            </header>
            <div className="hud-strip">
                <span>
                    {t.level}{' '}
                    <b>
                        0{level}/{levels}
                    </b>
                </span>
                <span>
                    {t.score} <b>{digits(score)}</b>
                </span>
                <span aria-label={t.lives + ' ' + lives}>
                    {Array.from({ length: 3 }, (_, i) => (
                        <i className={i >= lives ? 'spent' : ''} key={i}>
                            <Sprite id="B" />
                        </i>
                    ))}
                </span>
            </div>
            <section className="arena" inert={show}>
                {live ? (
                    <>
                        <p className="goal">{m.goal}</p>
                        <div className="playfield">
                            <Board key={round} blocked={show} {...{ level, finish, fail }} />
                        </div>
                    </>
                ) : (
                    <div className="result" role="status">
                        <Sprite id={success ? 'cup' : 'alien'} />
                        <Pixel>{t[status]}</Pixel>
                        <b>
                            {t.score} {digits(score)}
                        </b>
                        {score > 0 && !free && (
                            <button className="key visit" onClick={() => complete(m.id)}>
                                ▶ {t.read} · {m.name}
                            </button>
                        )}
                        <button
                            className="key advance"
                            onClick={() => begin(status === 'over' || status === 'won')}
                        >
                            {status === 'cleared'
                                ? t.nextLevel
                                : status === 'lost'
                                  ? t.again
                                  : t.restart}{' '}
                            ▶
                        </button>
                    </div>
                )}
            </section>
            <Scores rows={rows} tag={tag} change={rename} close={() => showScores(false)} />
            <footer inert={show}>
                <button className="key" onClick={goBack}>
                    ◀ {free ? t.allGames : t.back}
                </button>
                <button className="key leaderboard-toggle" onClick={() => showScores(!show)}>
                    {t.top}
                </button>
                {live && (
                    <button className="key" onClick={() => begin(true)}>
                        {t.restart}
                    </button>
                )}
            </footer>
        </div>
    );
}
