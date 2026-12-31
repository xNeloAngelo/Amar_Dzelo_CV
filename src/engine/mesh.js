import { TAU, zero, add, sub, unit, cross, color, transform, rayTriangle } from './math.js';

export const stride = 14;

export const tokens = [
    '',
    'projects',
    'experience',
    'skills',
    'about',
    'contact',
    'arcade',
    'recruiter',
    'door',
];

export const identity = (p) => p;

export const move =
    (pos, rot = zero) =>
    (p) =>
        transform(p, pos, rot);

export const join = (outer, inner) => (p) => outer(inner(p));

export function makeWorld(finishes = {}, retro = false)
{
    const groups = [];
    const screens = {};
    const bounds = new Map();
    let active;
    let frame = identity;
    let token = 0;

    function group(motion = null, order = 0)
    {
        active = { motion, order, vertices: [] };
        groups.push(active);
    }

    group();

    function batch(motion, fn, order = 0)
    {
        const old = active;

        group(motion, order);
        fn();
        active = old;
    }

    function scope(pos, rot, fn, id, size = 1)
    {
        const prev = frame;
        const was = token;

        frame = join(prev, (p) =>
            transform(
                p.map((n, i) => n * (typeof size === 'number' ? size : size[i])),
                pos,
                rot
            )
        );

        if (id)
        {
            token = tokens.indexOf(id);
        }

        fn();
        frame = prev;
        token = was;
    }

    function emit(v, n, col, glow, uv, mat)
    {
        active.vertices.push(...v, ...n, ...col, glow, ...uv, mat, token);
    }

    const noRun = [0, 0];
    const paint = [0.58, 0.16];

    function face(points, c, glow = 0, mat = 0, uv, worn = false)
    {
        const world = points.map(frame);
        const n = unit(cross(sub(world[1], world[0]), sub(world[2], world[0])));
        const rgb = color(c);
        const base = finishes[c] || paint;
        const finish = worn ? [Math.max(0.18, base[0] - 0.16), Math.min(0.91, base[1] + 0.29)] : base;

        if (worn)
        {
            for (let j = 0; j < 3; j++)
            {
                rgb[j] += (0.79 - rgb[j]) * 0.29;
            }
        }

        const track = typeof glow === 'object' ? glow : null;
        const power = track ? track.power : glow;

        const coords = track
            ? points.map((p) => [
                  typeof track.index === 'function' ? track.index(p) : track.index,
                  track.span,
              ])
            : uv;

        const fallback = power ? noRun : finish;

        for (let i = 2; i < world.length; i++)
        {
            for (const index of [0, i - 1, i])
            {
                emit(world[index], n, rgb, power, coords?.[index] || fallback, mat);
            }
        }
    }

    function connect(a, b, col, g = 0, mat = 0, worn = false)
    {
        a.forEach((v, i) =>
        {
            const j = (i + 1) % a.length;

            face([v, a[j], b[j], b[i]], col, g, mat, null, worn);
        });
    }

    function box(x, y, z, w, h, d, col, cut = 0, bevel = 0, g = 0, mat = 0)
    {
        const b = Math.min(bevel, d * 0.4, w * 0.24, h * 0.24);

        const loop = (depth, t) =>
        {
            const a = w / 2 - t;
            const k = h / 2 - t;
            const r = Math.min(Math.max(0, cut - 0.5 * t), a * 0.96, k * 0.96);

            return (
                r > 0
                    ? [
                          [a - r, k],
                          [-a + r, k],
                          [-a, k - r],
                          [-a, -k + r],
                          [-a + r, -k],
                          [a - r, -k],
                          [a, -k + r],
                          [a, k - r],
                      ]
                    : [
                          [a, k],
                          [-a, k],
                          [-a, -k],
                          [a, -k],
                      ]
            ).map(([u, v]) => [x + u, y + v, z + depth]);
        };

        const back = loop(-d / 2, 0);
        const front = loop(d / 2 - b, 0);

        connect(back, front, col, g, mat);
        face([...back].reverse(), col, g, mat);

        if (b)
        {
            const rim = loop(d / 2, b);

            if (rim.length === front.length)
            {
                connect(front, rim, col, g, mat, !!token && !g);
            }
            else
            {
                connect(front, loop(d / 2, 0), col, g, mat);
            }

            face(rim.length === front.length ? rim : loop(d / 2, 0), col, g, mat);
        }
        else
        {
            face(front, col, g, mat);
        }
    }

    function beam(a, b, w, col, g = 0)
    {
        const v = sub(b, a);
        const length = Math.hypot(...v);
        const rot = [0, Math.atan2(-v[2], Math.hypot(v[0], v[1])), Math.atan2(v[1], v[0])];

        scope(
            a.map((x, i) => (x + b[i]) / 2),
            rot,
            () => box(0, 0, 0, length, w, w, col, 0, 0, g)
        );
    }

    function ring(x, y, z, outer, inner, depth, c, g = 0, steps = 48, start = 0, sweep = TAU)
    {
        if (retro)
        {
            const facets = outer >= 1 ? 24 : outer >= 0.28 ? 12 : 8;
            steps = Math.min(steps, Math.max(1, Math.round(facets * sweep / TAU)));
        }

        const p = (i, r, h) => [
            x + Math.cos(start + (i * sweep) / steps) * r,
            y + Math.sin(start + (i * sweep) / steps) * r,
            z + h,
        ];

        const lo = -depth / 2;
        const hi = depth / 2;

        for (let i = 0; i < steps; i++)
        {
            const j = i + 1;

            face([p(i, outer, lo), p(j, outer, lo), p(j, outer, hi), p(i, outer, hi)], c, g);

            if (inner)
            {
                face([p(j, inner, lo), p(i, inner, lo), p(i, inner, hi), p(j, inner, hi)], c, g);
                face([p(i, outer, hi), p(j, outer, hi), p(j, inner, hi), p(i, inner, hi)], c, g);
                face([p(i, outer, lo), p(i, inner, lo), p(j, inner, lo), p(j, outer, lo)], c, g);
            }
            else
            {
                face([p(i, outer, hi), p(j, outer, hi), p(i, 0, hi)], c, g);
                face([p(j, outer, lo), p(i, outer, lo), p(i, 0, lo)], c, g);
            }
        }

        if (sweep < TAU)
        {
            for (const i of [0, steps])
            {
                face([p(i, outer, lo), p(i, inner, lo), p(i, inner, hi), p(i, outer, hi)], c, g);
            }
        }
    }

    function plane(x, y, z, w, h, uv, mat = 1, id = null)
    {
        const pts = [
            [x - w / 2, y - h / 2, z],
            [x + w / 2, y - h / 2, z],
            [x + w / 2, y + h / 2, z],
            [x - w / 2, y + h / 2, z],
        ];

        const [l, t, r, b] = uv;

        face(pts, '#ffffff', 0, mat, [
            [l, b],
            [r, b],
            [r, t],
            [l, t],
        ]);

        if (id)
        {
            const origin = frame([x, y, z]);

            screens[id] = {
                origin,
                normal: sub(frame([x, y, z + 1]), origin),
                w,
                h,
                points: pts.map(frame),
            };
        }
    }

    function background(fn)
    {
        const current = active;

        fn();
        const offset = current.vertices.length;

        current.background = offset;
    }

    function finish()
    {
        groups.sort((a, b) => a.order - b.order);

        for (const group of groups)
        {
            const v = group.vertices;
            const k = group.background;
            const a = (group.vertices = new Float32Array(v.length));

            if (k)
            {
                a.set(v.slice(k));
                a.set(v.slice(0, k), v.length - k);
            }
            else
            {
                a.set(v);
            }

            for (let i = 0; i < a.length; i += stride * 3)
            {
                const id = a[i + 13];

                if (!id)
                {
                    continue;
                }

                if (!bounds.has(id))
                {
                    bounds.set(id, {
                        min: [Infinity, Infinity, Infinity],
                        max: [-Infinity, -Infinity, -Infinity],
                        list: [],
                    });
                }

                const s = bounds.get(id);

                s.list.push([a, i]);

                for (let j = 0; j < 3; j++)
                {
                    for (let k = 0; k < 3; k++)
                    {
                        const x = a[i + j * stride + k];

                        s.min[k] = Math.min(x, s.min[k]);
                        s.max[k] = Math.max(x, s.max[k]);
                    }
                }
            }
        }

        return {
            groups,
            screens,
            pick,
            triangles: groups.reduce((n, g) => n + g.vertices.length / stride / 3, 0),
        };
    }

    function pick(eye, dir)
    {
        let best = Infinity;
        let result = '';

        for (const [id, { min, max, list }] of bounds)
        {
            let lo = 0;
            let hi = best;

            for (let k = 0; k < 3; k++)
            {
                const s = (min[k] - eye[k]) / (dir[k] || 1e-12);
                const t = (max[k] - eye[k]) / (dir[k] || 1e-12);

                lo = Math.max(lo, Math.min(s, t));
                hi = Math.min(hi, Math.max(s, t));
            }

            if (hi < lo)
            {
                continue;
            }

            for (const [a, i] of list)
            {
                const v = (k) => a.subarray(i + k * stride, i + k * stride + 3);
                const t = rayTriangle(eye, dir, v(0), v(1), v(2));

                if (t < best)
                {
                    best = t;
                    result = tokens[id];
                }
            }
        }

        return result;
    }

    return { background, scope, batch, box, beam, ring, plane, face, finish, local: (p) => frame(p) };
}
