export const TAU = Math.PI * 2;

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];

export const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));

export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));

export const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));

export const mix = (a, b, t) => a + (b - a) * t;

export const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

export const zero = [0, 0, 0];

export const rotate = ([x, y, z], [rx, ry, rz]) =>
{
    const a = Math.cos(rx);
    const b = Math.sin(rx);
    const c = Math.cos(ry);
    const d = Math.sin(ry);
    const e = Math.cos(rz);
    const f = Math.sin(rz);
    const h = y * a - z * b;
    const k = z * a + y * b;
    const w = x * c + k * d;

    return [w * e - h * f, w * f + h * e, k * c - x * d];
};

export const transform = (p, origin, angles) => add(origin, rotate(p, angles));

export const color = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export const camera = (eye, aim, fov) =>
{
    const front = unit(sub(aim, eye));
    const right = unit(cross(front, [0, 1, 0]));
    const up = cross(right, front);

    return { eye, front, up, right, fov };
};

export function project(cam, p, aspect)
{
    const v = sub(p, cam.eye);
    const d = dot(v, cam.front);

    return [
        0.5 + (0.5 * dot(v, cam.right)) / d / cam.fov / aspect,
        0.5 - (0.5 * dot(v, cam.up)) / d / cam.fov,
        d,
    ];
}

export function eyeRay(cam, u, v, aspect)
{
    return unit(
        add(
            cam.front,
            add(scale(cam.right, (2 * u - 1) * aspect * cam.fov), scale(cam.up, (1 - 2 * v) * cam.fov))
        )
    );
}

export function rayTriangle(o, d, a, b, c)
{
    const ab = sub(b, a);
    const ac = sub(c, a);
    const h = cross(d, ac);
    const det = dot(ab, h);

    if (Math.abs(det) < 1e-9)
    {
        return Infinity;
    }

    const s = sub(o, a);
    const u = dot(s, h) / det;

    if (u < 0 || u > 1)
    {
        return Infinity;
    }

    const q = cross(s, ab);
    const v = dot(d, q) / det;

    if (v < 0 || u + v > 1)
    {
        return Infinity;
    }

    const t = dot(ac, q) / det;

    return t > 0 ? t : Infinity;
}
