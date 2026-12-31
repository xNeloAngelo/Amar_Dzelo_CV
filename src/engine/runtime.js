import { strings } from '../locale.js';
import { retro } from './edition.js';
import { retroSettings } from './retro.js';
import { settings, resolution } from './quality.js';
import { createRenderer } from './renderer.js';
import { geometry } from './vault.js';
import { paint } from './displays.js';
import { eyeRay, clamp } from './math.js';
import { sceneCamera, dock, flight } from './camera.js';

export const duration = (phase) => ({ in: flight, out: 1050, open: 2600, breach: 2190 })[phase] || 0;

export function progress(state, phase, elapsed, reduce)
{
    const value = clamp(elapsed / (reduce ? 1 : duration(phase) || 1));

    if (phase === 'in')
    {
        state.travel = value;
    }
    else if (phase === 'out')
    {
        state.travel = 1 - value;
    }
    else
    {
        state.travel = phase === 'screen' ? 1 : 0;
    }

    state.exit = phase === 'breach' || phase === 'open' ? phase : '';
    state.t = state.exit ? value : 0;

    return value;
}

export function start(canvas, callbacks, mobile = false)
{
    const preset = settings(
        globalThis.location?.search,
        globalThis.matchMedia?.('(pointer: coarse), (max-width: 760px)')?.matches
    );

    const q = retro ? retroSettings(preset) : preset;

    const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: true,
        preserveDrawingBuffer: false,
        powerPreference: q.name === 'high' ? 'high-performance' : 'default',
    });

    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048)
    {
        throw new Error('WebGL is unavailable');
    }

    const limit = Math.min(
        gl.getParameter(gl.MAX_TEXTURE_SIZE),
        gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)
    );

    canvas.classList.toggle('retro', retro);
    const world = geometry({ wallSelector: !mobile, retro });
    const atlas = document.createElement('canvas');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    const state = {
        time: 0,
        point: [0, 0],
        target: '',
        hover: '',
        travel: 0,
        exit: '',
        t: 0,
        done: [],
    };

    let renderer = createRenderer(gl, world, q);
    let phase = 'home';
    let started = 0;
    let finished = false;
    let frame = 0;
    let prev = 0;
    let first = true;
    let drag = null;
    let move = [0, 0];
    let lastMouse = null;
    const idleMs = 1000 / { mobile: 12, balanced: 18, high: 24 }[q.name];
    let idleTimer = 0;
    let lastTick = 0;
    let ambient = false;
    let portrait = false;
    let view = 0;

    function settle(next)
    {
        view = clamp(next, -1, 1);
        callbacks.view?.(view);
        move = [view, 0];

        if (reduce.matches)
        {
            state.point = move;
        }

        wake();
    }

    function pan(direction)
    {
        if (portrait && phase === 'home' && !lost)
        {
            settle(view + direction);
        }
    }

    let visible = true;
    let hasSize = false;
    let lost = false;
    let disposed = false;
    let restoreTimer;
    let pausedAt = null;
    let cam = sceneCamera(world, canvas.width / canvas.height, state);
    const debug = q.debug ? document.createElement('output') : null;

    if (debug)
    {
        debug.className = 'telemetry';
        debug.setAttribute('aria-live', 'off');
        canvas.parentElement.append(debug);
    }

    let samples = 0;
    let total = 0;
    let lastMs = 0;
    let spikes = 0;
    let peak = 0;

    function report(dt, active)
    {
        if (dt)
        {
            samples++;
            total += dt;

            if (dt > 1000 / 30)
            {
                spikes++;
                peak = Math.max(peak, dt);
            }
        }

        if (!active || total >= 500)
        {
            const { draws, triangles, textures, buffers, targets } = renderer.stats;

            if (samples)
            {
                lastMs = total / samples;
            }

            const ms = lastMs.toFixed(1);
            const fps = lastMs ? (1000 / lastMs).toFixed(1) : '0';
            const t = strings[state.lang || 'en'];

            const label =
                (retro ? 'PS1 · ' : '') +
                q.name +
                (active ? '' : ' · ' + t.idle) +
                ' · ' +
                fps +
                ' FPS · ' +
                ms +
                ' ms · ' +
                draws +
                ' ' +
                t.draws +
                ' · ' +
                triangles +
                ' ' +
                t.triangles +
                ' · ' +
                textures +
                ' ' +
                t.textures +
                ' · ' +
                buffers +
                ' VBO · ' +
                targets +
                ' RT · ' +
                spikes +
                ' ' +
                t.spikes +
                ' >33.3 ms · max ' +
                peak.toFixed(1) +
                ' ms';

            debug.textContent = label;
            console.debug('[CV Vault]', label);
            total = samples = 0;
        }
    }

    function fail(error)
    {
        if (disposed)
        {
            return;
        }

        if (error)
        {
            console.error(error);
        }

        dispose();
        callbacks.fail();
    }

    function wake()
    {
        if (disposed || lost || !visible || document.hidden || !hasSize || frame)
        {
            return;
        }

        clearTimeout(idleTimer);
        frame = requestAnimationFrame(loop);
    }

    function suspend()
    {
        if (pausedAt === null)
        {
            pausedAt = performance.now();
        }

        clearTimeout(idleTimer);
        lastTick = 0;
        ambient = false;
        cancelAnimationFrame(frame);
        frame = 0;
        prev = 0;
        total = samples = 0;
    }

    function visibility()
    {
        if (document.hidden || !visible || lost || !hasSize)
        {
            return suspend();
        }

        if (pausedAt !== null)
        {
            started += performance.now() - pausedAt;
        }

        pausedAt = null;
        wake();
    }

    function resize()
    {
        if (disposed || lost)
        {
            return;
        }

        const { clientWidth: w, clientHeight: h } = canvas;

        if (w && h && portrait !== w / h <= 1.2)
        {
            portrait = w / h <= 1.2;
            drag = lastMouse = null;
            state.point = [0, 0];
            settle(0);
        }

        const initialized = hasSize;

        hasSize = !!(w && h);

        if (!hasSize)
        {
            return suspend();
        }

        const [width, height] = resolution(q, w, h, devicePixelRatio, limit);

        if (initialized && canvas.width === width && canvas.height === height)
        {
            return;
        }

        if (canvas.width !== width || canvas.height !== height)
        {
            canvas.width = width;
            canvas.height = height;
        }

        try
        {
            renderer.resize(width, height);
        }
        catch (error)
        {
            fail(error);

            return;
        }

        place();
        visibility();
    }

    function place()
    {
        if (!world.screens[state.target])
        {
            return;
        }

        const { width, extent } = dock(world.screens[state.target], canvas.width / canvas.height);
        const root = canvas.parentElement;

        root.style.setProperty('--dw', Math.min(0.984, width * 0.996) * 100 + '%');
        root.style.setProperty('--dh', extent * 0.996 * 100 + '%');
    }

    let propImage;

    function upload()
    {
        if (propImage)
        {
            atlas.getContext('2d').drawImage(propImage, 1424, 0, 608, 352);
        }

        if (!lost)
        {
            renderer.updateAtlas(atlas);
        }

        wake();
    }

    if (world.image)
    {
        const image = new Image();

        image.onload = () =>
        {
            if (disposed)
            {
                return;
            }

            propImage = image;
            upload();
        };

        image.src = world.image;
    }

    function update(p, target, done, lang = 'en', folders, name, years)
    {
        if (disposed)
        {
            return;
        }

        if (state.done !== done || state.lang !== lang || state.name !== name || state.years !== years || first)
        {
            state.years = years;
            state.name = name;
            state.lang = lang;
            state.done = done;
            first = false;

            try
            {
                paint(atlas, done, lang, folders, name, years);
                upload();
            }
            catch (error)
            {
                fail(error);

                return;
            }
        }

        if (p === phase && target === state.target)
        {
            return;
        }

        state.target = target;
        phase = p;
        started = pausedAt ?? performance.now();
        finished = false;

        if (p !== 'home')
        {
            state.hover = '';
            drag = null;
            lastMouse = null;
            canvas.style.cursor = 'default';
        }

        place();
        wake();
    }

    function pick(e)
    {
        const rect = canvas.getBoundingClientRect();

        const ray = eyeRay(
            cam,
            (e.clientX - rect.left) / rect.width,
            (e.clientY - rect.top) / rect.height,
            rect.width / rect.height
        );

        return world.pick(cam.eye, ray);
    }

    function hover(id)
    {
        if (state.hover === id)
        {
            return;
        }

        state.hover = id;
        wake();
        canvas.style.cursor = id ? 'pointer' : 'grab';
        callbacks.hover(id);
    }

    const onMove = (e) =>
    {
        if (phase !== 'home' || !cam || lost)
        {
            return;
        }

        wake();

        if (drag)
        {
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;

            if (drag.moved || Math.hypot(dx, dy) > 6)
            {
                drag.moved = true;

                if (portrait)
                {
                    move = [clamp(view - dx / (canvas.clientWidth * 0.78), -1, 1), 0];
                }
                else
                {
                    move = [
                        clamp(drag.from[0] - (dx / canvas.clientWidth) * 2.6, -1.36, 1.36),
                        clamp(drag.from[1] + (dy / canvas.clientHeight) * 2, -1.45, 1.45),
                    ];
                }

                hover('');
                canvas.style.cursor = 'grabbing';
            }
        }
        else if (e.pointerType !== 'touch')
        {
            const rect = canvas.getBoundingClientRect();

            move = [
                ((e.clientX - rect.left) / rect.width - 0.5) * 0.89,
                ((e.clientY - rect.top) / rect.height - 0.5) * 0.86,
            ];

            if (portrait)
            {
                move = [view, 0];
            }
            else if (reduce.matches)
            {
                move = [0, 0];
            }

            lastMouse = e;
        }
    };

    const down = (e) =>
    {
        if (lost || phase !== 'home' || e.button !== 0 || !cam)
        {
            return;
        }

        canvas.setPointerCapture?.(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, from: [...move], moved: false };
    };

    const up = (e) =>
    {
        if (lost || !drag || phase !== 'home')
        {
            return;
        }

        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        const moved = drag.moved || Math.hypot(dx, dy) > 6;
        const hit = !moved && pick(e);

        if (moved && portrait)
        {
            const swipe =
                Math.abs(dx) > Math.min(72, canvas.clientWidth * 0.14) && Math.abs(dx) > Math.abs(dy);

            settle(view - (swipe ? Math.sign(dx) : 0));
        }
        else if (moved)
        {
            move = [0, 0];
            wake();
        }

        drag = null;
        canvas.style.cursor = 'grab';

        if (hit)
        {
            callbacks.select(hit);
        }
    };

    const leave = () =>
    {
        if (!drag)
        {
            wake();
            hover('');
            lastMouse = null;
            move = [portrait ? view : 0, 0];
        }
    };

    const cancel = () =>
    {
        drag = null;
        leave();
    };

    function onLost(e)
    {
        e.preventDefault();
        lost = true;
        suspend();
        cancel();
        callbacks.recovering?.(true);
        clearTimeout(restoreTimer);
        restoreTimer = setTimeout(() => fail(), 5000);
    }

    function onRestored()
    {
        if (disposed || !lost)
        {
            return;
        }

        clearTimeout(restoreTimer);

        try
        {
            renderer.dispose();
            renderer = createRenderer(gl, world, q);
            renderer.updateAtlas(atlas);
            lost = false;
            hasSize = false;
            resize();

            if (!disposed)
            {
                callbacks.recovering?.(false);
            }
        }
        catch (error)
        {
            fail(error);
        }
    }

    const events = {
        pointermove: onMove,
        pointerleave: leave,
        pointerdown: down,
        pointerup: up,
        pointercancel: cancel,
        webglcontextlost: onLost,
        webglcontextrestored: onRestored,
    };

    Object.entries(events).forEach(([event, fn]) => canvas.addEventListener(event, fn));
    const observer = new ResizeObserver(resize);

    const intersection =
        typeof IntersectionObserver === 'undefined'
            ? null
            : new IntersectionObserver((entries) =>
              {
                  const next = entries.at(-1).isIntersecting;

                  if (next !== visible)
                  {
                      visible = next;
                      visibility();
                  }
              });

    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('resize', resize);
    reduce.addEventListener('change', wake);
    observer.observe(canvas);
    intersection?.observe(canvas);
    resize();

    function loop(now)
    {
        frame = 0;

        if (disposed || lost || !visible || document.hidden || !hasSize)
        {
            return;
        }

        const dt = prev ? now - prev : 0;
        const running = duration(phase) > 0 && !finished;
        const moving = phase === 'home' && move.some((v, i) => Math.abs(v - state.point[i]) > 0.001);

        if (phase === 'home')
        {
            if (moving)
            {
                const follow =
                    portrait && (drag || reduce.matches) ? 1 : 1 - Math.exp(-(dt || 16) / 132);

                state.point = state.point.map((v, i) => v + (move[i] - v) * follow);
            }

            if (lastMouse && cam && !drag)
            {
                hover(pick(lastMouse));
                lastMouse = null;
            }
        }

        const k = progress(state, phase, Math.max(0, now - started), reduce.matches);

        if (lastTick && !reduce.matches)
        {
            state.time += Math.min(now - lastTick, 160) * 0.001;
        }

        lastTick = phase === 'screen' ? 0 : now;

        try
        {
            cam = renderer.draw(state);
        }
        catch (err)
        {
            if (!gl.isContextLost())
            {
                fail(err);
            }

            return;
        }

        if (k === 1 && running)
        {
            finished = true;
            callbacks.arrive(phase);
        }

        const active = moving || (running && !finished);

        if (debug && (!ambient || active || prev))
        {
            report(dt, active);
        }

        ambient = false;
        prev = active ? now : 0;

        if (active)
        {
            wake();
        }
        else if (phase === 'home' && !reduce.matches)
        {
            idleTimer = setTimeout(
                () =>
                {
                    ambient = true;
                    wake();
                },
                Math.max(0, idleMs - 8 - (performance.now() - now))
            );
        }
    }

    function dispose()
    {
        if (disposed)
        {
            return;
        }

        disposed = true;
        cancelAnimationFrame(frame);
        clearTimeout(restoreTimer);
        clearTimeout(idleTimer);
        observer.disconnect();
        intersection?.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('resize', resize);
        reduce.removeEventListener('change', wake);
        Object.entries(events).forEach(([event, fn]) => canvas.removeEventListener(event, fn));
        debug?.remove();
        renderer.dispose();
    }

    return { update, dispose, pan };
}
