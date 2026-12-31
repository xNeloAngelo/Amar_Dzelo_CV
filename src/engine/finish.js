let cached;

export function finishMaps()
{
    if (cached)
    {
        return cached;
    }

    const bytes = new Uint8ClampedArray(512 * 512 * 4);
    let seed = 413;

    function noise()
    {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

        return seed / 4294967296 - 0.5;
    }

    const feet = [
        [0, 3.79, 1.41, 1.42],
        [-3.17, 0.91, 1.34, 0.86],
        [0.01, 0.07, 1.49, 0.84],
        [3.08, 0.86, 1.33, 0.84],
        [-4.31, 3.74, 0.84, 0.79],
        [3.72, 3.46, 0.68, 0.62],
        [-1.62, 2.19, 0.48, 0.5],
        [5.83, 0.2, 2.22, 1.16],
    ];

    const wall = [
        [-3.2, 2.88, 1.5, 1.05, 0.05, 1.42, 2.25],
        [0.01, 2.84, 1.73, 1.03, 1.83, 0.12, 1.21],
        [3.06, 2.9, 1.48, 1.02, 0.06, 1.24, 2.1],
        [-4.4, 2.13, 0.98, 0.86, 1.8, 0.52, 0.09],
        [-5.96, 3.96, 1.53, 2.1, 0.08, 0.68, 1.25],
        [0, 1.43, 1.04, 0.59, 2, 0.05, 0.19],
        [5.49, 2.79, 1.96, 1.89, 0.49, 0.81, 2.05],
        [5.36, 2.62, 0.78, 0.69, 2.6, 0.04, 0.17],
        [-3.45, 6.04, 1.12, 1.25, 0.08, 1.32, 2.14],
        [3.45, 6.04, 1.12, 1.25, 1.68, 0.12, 1.12],
    ];

    const floor = [
        [-3.15, 1.55, 1.58, 1.14, 0, 0.93, 1.92],
        [3.16, 1.48, 1.64, 1.22, 0.02, 1.1, 1.99],
        [0, 0.8, 1.86, 1.18, 1.56, 0.04, 1.05],
        [0, 3.89, 1.86, 1.83, 1.23, 0.025, 0.58],
        [-4.18, 4.14, 0.95, 0.86, 2.13, 0.59, 0.07],
        [5.06, 1.08, 2.17, 0.91, 1.34, 0.07, 0.23],
    ];

    function radial(list, deck)
    {
        return list.map((a) =>
        {
            const xy = new Float32Array(512);

            for (let i = 0; i < 256; i++)
            {
                const u = (i - 6) / 244;

                xy[i] = ((u * 18 - 9 - a[0]) / a[2]) ** 2;
                xy[256 + i] = ((u * (deck ? 13 : 6.5) - (deck ? 2 : 0) - a[1]) / a[3]) ** 2;
            }

            return { xy, r: a[4], g: a[5], b: a[6] };
        });
    }

    const pools = [radial(wall, false), radial(floor, true)];
    const shadows = radial(feet, true);

    for (let k = 0; k < 2; k++)
    {
        for (let j = 0; j < 256; j++)
        {
            const y = ((j - 6) / 244) * (k ? 13 : 6.5) - (k ? 2 : 0);
            const streak = noise();
            const spots = pools[k];
            const band = Math.sin(j * 0.49) * 0.28 + Math.sin(j * 0.135) * 0.26;
            let brush = 0;

            for (let i = 0; i < 256; i++)
            {
                const x = ((i - 6) / 244) * 18 - 9;
                const p = 4 * (512 * j + 256 * k + i);
                let r = 0.155;
                let g = 0.207;
                let b = 0.31;
                let ao = 1;

                for (let m = 0; m < spots.length; m++)
                {
                    const spot = spots[m];
                    const d = 1 + 2.2 * (spot.xy[i] + spot.xy[j + 256]);
                    const f = 1 / (d * d);

                    r += spot.r * f;
                    g += spot.g * f;
                    b += spot.b * f;
                }

                if (k)
                {
                    for (let m = 0; m < shadows.length; m++)
                    {
                        const a = shadows[m].xy;

                        ao *= Math.min(1, 0.085 + Math.max(0, a[i] + a[256 + j] - 0.64) * 0.76);
                    }

                    const path = 0.9 / (1 + ((Math.abs(x) - 2.34) * 7) ** 2);

                    if (x < 0)
                    {
                        g += path;
                    }
                    else
                    {
                        r += path;
                    }

                    b += path;
                }
                else
                {
                    ao = 0.56 + 0.44 * Math.min(1, Math.max(0, y * 1.58), Math.abs(6.23 - y) * 2.8);
                    ao *= 1 - 0.32 / (1 + ((Math.abs(x) - 4.09) * 5) ** 2);
                }

                bytes[p] = 64 * r;
                bytes[p + 1] = 64 * g;
                bytes[p + 2] = 64 * b;
                bytes[p + 3] = 255 * ao;
                const t = p + 4 * 512 * 256;
                const u = Math.min(i, 255 - i) - 6;
                const v = Math.min(j, 255 - j) - 6;

                brush = brush * 0.88 + noise() * 0.45;
                const grit = noise();
                const grain = streak + brush + band * 0.52;
                let nx = grit * 13;
                let ny = grain * 24;
                let shade = 151 + grain * 53 + grit * 18;
                let wear = 115 + grain * 83;

                if (k)
                {
                    const edge = Math.min(u, v);
                    const d = (u - 13) ** 2 + (v - 13) ** 2;
                    const lip = edge < 2 ? 79 : edge < 5 ? -51 : edge === 8 ? -42 : edge === 9 ? 33 : 0;

                    nx += u <= v ? lip : 0;
                    ny += v <= u ? lip : 0;

                    if (edge < 2 || edge === 8)
                    {
                        shade *= 0.19;
                    }

                    if (edge >= 2 && edge < 5)
                    {
                        shade += 69;
                        wear = 238;
                    }

                    if (d < 31)
                    {
                        nx = (u - 13) * 17;
                        ny = (v - 13) * 17;
                        shade = d > 17 || u === v ? 32 : 189;
                        wear = 194;
                    }

                    if (i >= 128)
                    {
                        nx = -nx;
                    }

                    if (j >= 128)
                    {
                        ny = -ny;
                    }
                }
                else if (Math.abs(brush) > 0.54)
                {
                    ny *= 2.7;
                    wear += 75;
                    shade += 37;
                }

                bytes[t] = 128 + nx;
                bytes[t + 1] = 128 + ny;
                bytes[t + 2] = shade;
                bytes[t + 3] = wear;
            }
        }
    }

    cached = new Uint8Array(bytes.buffer);

    return cached;
}
