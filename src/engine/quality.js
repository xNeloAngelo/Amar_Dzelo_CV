export const presets = Object.freeze({
    high: { dpr: 1.85, pixels: 3200000, shadow: 1536, mirror: 0.52, bloom: 0.36, wide: true },
    balanced: { dpr: 1.5, pixels: 2000000, shadow: 1024, mirror: 0.36, bloom: 0.25, wide: false },
    mobile: { dpr: 1, pixels: 900000, shadow: 512, mirror: 0, bloom: 0, wide: false },
});

export function settings(search = '', small = false)
{
    const query = new URLSearchParams(search);
    const requested = query.get('quality');
    const defaultPreset = small ? 'mobile' : 'balanced';
    const name = Object.hasOwn(presets, requested) ? requested : defaultPreset;
    const exposure = Number(query.get('exposure'));

    return {
        ...presets[name],
        name,
        debug: query.get('debug') === '1',
        exposure:
            Number.isFinite(exposure) && exposure > 0 ? Math.min(2.5, Math.max(0.35, exposure)) : 1,
    };
}

export function resolution(q, w, h, dpr = 1, limit = Infinity)
{
    if (![w, h].every((x) => Number.isFinite(x) && x > 0))
    {
        return [1, 1];
    }

    if (!Number.isFinite(dpr) || dpr <= 0)
    {
        dpr = 1;
    }

    if (!(limit > 0))
    {
        limit = 1;
    }

    const displayScale = q.shortEdge
        ? q.shortEdge / Math.min(w, h)
        : dpr * (q.wide ? 1.32 : 1);
    const pixelBudgetScale = Math.sqrt(q.pixels / (w * h));
    const dimensionLimit = Math.min(limit, q.pixels) / Math.max(w, h);
    const scale = Math.min(q.dpr, displayScale, pixelBudgetScale, dimensionLimit);

    return [w, h].map((x) => Math.max(1, Math.floor(x * scale)));
}
