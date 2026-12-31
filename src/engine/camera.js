import { clamp, smooth, blend, scale, add, mix, rotate, camera } from './math.js';
import { lockCenter, vaultYaw } from './vault.js';

export const clipPlanes = [0.23, 52];

export const flight = 1380,
    loading = 980;

export function homeCamera(aspect, point = [0, 0])
{
    const [x, y] = point;

    if (aspect <= 1.2)
    {
        const u = clamp(x, -1, 1);
        const side = Math.abs(u);
        const origin = [u * (u < 0 ? 3.62 : 1.65), 4.05, 11];
        const target = [u * (u < 0 ? 3.13 : 4.68), 2.086, 0];
        const fov = mix(Math.max(0.445, 0.188 / aspect), Math.max(0.48, 0.263 / aspect), side);

        return { origin, target, fov };
    }

    const fov = clamp(0.786 / aspect, 0.444, 0.669);
    const pan = aspect < 1.25 ? (1.25 - aspect) * 0.82 : 0;
    const origin = [x * 0.94, 4.05 - 0.305 * y, 11 + 0.19 * Math.abs(x)];
    const target = [x * (pan * 8.5 - 0.22), 2.086 - 0.055 * y, 0];

    return { origin, target, fov };
}

export function dock(screen, aspect)
{
    const ratio = screen.w / screen.h;
    const extent = aspect < 1.12 ? 0.934 : clamp((aspect / ratio) * 0.915, 0.78, 0.875);
    const fov = 0.381;
    const dist = screen.h / (2 * extent * fov);

    return {
        origin: add(screen.origin, scale(screen.normal, dist)),
        target: screen.origin,
        fov,
        extent,
        width: (ratio * extent) / aspect,
    };
}

export function sceneCamera(world, aspect, state)
{
    const { point, target, travel, exit, t } = state;
    const home = homeCamera(aspect, point);
    let { origin, target: look, fov } = home;

    if (target && travel > 0)
    {
        const end = dock(world.screens[target], aspect);
        const k = smooth(travel);
        const lift = Math.sin(k * Math.PI);

        origin = add(blend(origin, end.origin, k), [0, lift * 0.68, lift * 0.35]);
        look = blend(look, end.target, smooth(travel * 1.19));
        fov = mix(fov, end.fov, k);
    }

    if (exit)
    {
        const centered = add(lockCenter, rotate([0, 0.1, 4.78], [0, vaultYaw, 0]));
        const inward = add(lockCenter, rotate([0, 0, -0.77], [0, vaultYaw, 0]));
        const pan = smooth(t / 0.49);
        const through = smooth((t - 0.41) / 0.59);
        const jitter = exit === 'breach' && t > 0.25 ? 0.062 * (1 - smooth((t - 0.25) / 0.27)) : 0;

        origin = add(blend(blend(origin, centered, pan), inward, through), [
            jitter * Math.cos(t * 154),
            jitter * Math.sin(t * 131),
            0,
        ]);

        look = blend(look, add(lockCenter, rotate([0, 0, -1.25], [0, vaultYaw, 0])), smooth(t / 0.395));
        fov = mix(fov, 0.464, pan);
    }

    return camera(origin, look, fov);
}
