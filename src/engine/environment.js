export function studioProbe()
{
    const w = 88;
    const h = 88;
    const pixels = new Uint8Array(w * h * 3 * 4);

    const boxes = [
        [-0.54, 0.69, 0.48, 0.36, 0.09, 3.15, 3.5, 3.95],
        [0.55, 0.65, 0.52, 0.25, 0.065, 1.8, 2.1, 3.4],
        [-0.96, 0.08, -0.27, 0.04, 0.43, 0.12, 1.6, 2.8],
        [0.93, 0.2, -0.31, 0.048, 0.36, 2.1, 0.27, 1.2],
        [0, 0.28, -0.96, 0.43, 0.09, 0.37, 0.7, 1.2],
        [0.16, 0.01, 0.99, 0.4, 0.12, 0.69, 0.85, 1.12],
        [-0.72, 0.27, 0.64, 0.043, 0.37, 1.61, 2.14, 2.63],
        [0.81, -0.1, 0.57, 0.055, 0.26, 1.68, 1.96, 2.51],
    ];

    let index = 0;

    for (const spread of [0.018, 0.2, 0.63])
    {
        for (let j = 0; j < h; j++)
        {
            for (let i = 0; i < w; i++)
            {
                let x = ((i + 0.5) * 2) / w - 1;
                let z = ((j + 0.5) * 2) / h - 1;
                let y = 1 - Math.abs(x) - Math.abs(z);
                const fold = Math.max(0, -y);

                x -= Math.sign(x) * fold;
                z -= Math.sign(z) * fold;
                const length = Math.sqrt(x * x + y * y + z * z);

                x /= length;
                y /= length;
                z /= length;
                const sky = 0.058 + 0.24 * Math.max(0, y) + 0.044 * Math.exp(-16 * y * y);
                let red = sky * 0.64;
                let green = sky * 0.82;
                let blue = sky * 1.23;

                for (const [dx, dy, dz, s, t, R, G, B] of boxes)
                {
                    if (x * dx + y * dy + z * dz < 0.08)
                    {
                        continue;
                    }

                    const horizontal = (x * dz - z * dx) / Math.hypot(dx, dz);
                    const factor = (s * t) / ((s + spread) * (t + spread));
                    const power =
                        factor *
                        Math.exp(-((horizontal / (s + spread)) ** 4 + ((y - dy) / (t + spread)) ** 4));

                    red += R * power;
                    green += G * power;
                    blue += B * power;
                }

                for (const value of [red, green, blue])
                {
                    pixels[index++] = Math.min(255, Math.round(value * 63.75));
                }

                pixels[index++] = 255;
            }
        }
    }

    return { pixels, w, h: h * 3 };
}
