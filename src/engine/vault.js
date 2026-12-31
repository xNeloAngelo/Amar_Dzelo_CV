import prop from './prop.generated.js';
import { makeWorld, stride } from './mesh.js';
import { TAU, zero, sub, unit, scale, add, rotate, smooth, clamp } from './math.js';
import { atlas } from './displays.js';

const black = '#0c1220';
const dark = '#192336';
const steel = '#46546a';
const metal = '#7990a3';
const silver = '#b4c8d6';
const cyan = '#36eeff';
const pink = '#ff46ec';
const violet = '#aa6bff';
const red = '#ff194c';
const orange = '#ff873d';
const white = '#cffaff';
const blue = '#578aff';
const half = Math.PI / 2;
const sides = [-1, 1];

export const vaultPos = [5.83, 2.69, 0.21],
    vaultYaw = -0.54;

export const lockCenter = add(vaultPos, rotate([0, 0, 0.27], [0, vaultYaw, 0]));
const still = { origin: zero, turn: zero, shift: zero };

function doorTurn(spin, swing)
{
    if (!spin)
    {
        return [0, swing, 0];
    }

    const axis = (v) =>
        rotate(rotate(rotate(v, [0, -vaultYaw, 0]), [0, 0, spin]), [0, vaultYaw + swing, 0]);
    const x = axis([1, 0, 0]);
    const y = axis([0, 1, 0]);
    const z = axis([0, 0, 1]);

    return [Math.atan2(y[2], z[2]), Math.asin(clamp(-x[2], -1, 1)), Math.atan2(x[1], x[0])];
}

const doorSpace = (v) => rotate(v, [0, vaultYaw, 0]);

function unlockPose(t, hub = false)
{
    const spin = smooth((t - 0.075) / 0.26) * half;
    const release = smooth((t - 0.29) / 0.14);
    const slide = smooth((t - 0.43) / 0.34);
    const swing = 1.42 * slide;

    const shift = doorSpace([
        1.89 * slide + 0.3 * Math.sin(Math.PI * slide),
        0,
        0.52 * release + 1.72 * Math.sin(swing),
    ]);

    return { origin: lockCenter, turn: doorTurn(hub ? spin : 0, swing), shift };
}

function chase(power, index, count, phase = 0, strip = false)
{
    return {
        power,
        index,
        span: (strip ? -1 : 1) * (count - 1 + clamp(phase - Math.floor(phase), 0.001, 0.999)),
    };
}

export function geometry({ wallSelector = true, retro = false } = {})
{
    const world = makeWorld({
        [black]: [0.62, 0.11],
        [dark]: [0.46, 0.32],
        [steel]: [0.39, 0.65],
        [metal]: [0.29, 0.82],
        [silver]: [0.19, 0.92],
        '#27304b': [0.34, 0.46],
    }, retro);

    const { box, scope, beam, batch, plane, ring, local } = world;

    function line(x, y, z, w, h, col, power = 1.2, d = 0.023)
    {
        const length = Math.max(w, h, d);

        if (typeof power === 'number' && length > 0.31)
        {
            const axis = length === w ? 0 : length === h ? 1 : 2;
            const mid = [x, y, z][axis];
            const steps = Math.max(3, Math.round(length * 4));

            power = chase(
                power,
                (p) => steps * (0.5 + (p[axis] - mid) / length),
                steps + 1,
                x * 0.11 + y * 0.18 + z * 0.09,
                true
            );
        }

        box(x, y, z, w, h, d, col, 0, 0, power);
    }

    const tube = (x, y, z, r, h, col, g = 0, segments = 28, inner = 0) =>
        scope([x, y, z], [-half, 0, 0], () => ring(0, 0, 0, r, inner, h, col, g, segments));

    function vents(x, y, z, w, n, dy = 0.079)
    {
        for (let i = 0; i < n; i++)
        {
            box(x, y + i * dy, z, w, dy * 0.53, 0.029, black, 0.012);
        }
    }

    function bolts(x, y, z, w, h, r = 0.031)
    {
        for (const i of sides)
        {
            for (const j of sides)
            {
                ring(x + (i * w) / 2, y + (j * h) / 2, z, r, 0, 0.023, metal, 0, 6);
            }
        }
    }

    function leds(x, y, z, n, col, step = 0.09, phase = 0)
    {
        for (let i = 0; i < n; i++)
        {
            line(x + i * step, y, z, step * 0.65, 0.043, col, chase(1.24, i, n, phase));
        }
    }

    function buildShell()
    {
        world.background(() =>
        {
            const width = retro ? 2 : 26;
            const depth = retro ? 2 : 22;

            for (let x = -13; x < 13; x += width)
            {
                for (let z = 14; z > -8; z -= depth)
                {
                    world.face(
                        [
                            [x, 0, z],
                            [x + width, 0, z],
                            [x + width, 0, z - depth],
                            [x, 0, z - depth],
                        ],
                        '#27304b',
                        0,
                        2
                    );
                }
            }

            box(0, 6.6, 3, 25, 0.4, 25, black);
            box(0, 3.16, -1.65, 23, 6.5, 0.36, dark);

            for (let i = -4; i <= 4; i++)
            {
                const x = i * 2.6;

                box(x, 3.31, -1.38, 2.58, 5.8, 0.14, i % 2 ? '#16243c' : '#131f37', 0.12, 0.035);
                box(x, 0.25, -1.27, 2.56, 0.38, 0.23, steel, 0.07, 0.04);

                for (const y of [0.67, 5.96])
                {
                    bolts(x, y, -1.293, 2.27, 0.12);
                }
            }

            for (let row = 0; row < 6; row++)
            {
                const z = -0.6 + row * 1.93;

                box(0, 6.31, z, 17, 0.24, 1.87, steel, 0.11, 0.045);
                box(0, 6.145, z - 0.83, 17, 0.18, 0.23, black, 0.02, 0.032);

                for (const k of sides)
                {
                    box(k * 5.8, 6.11, z, 1.1, 0.36, 1.91, dark, 0.1, 0.045);
                    box(k * 2.98, 6.135, z, 0.29, 0.24, 1.89, metal, 0.05, 0.032);
                    box(k * 3.43, 6.16, z, 0.43, 0.19, 1.84, black);

                    line(
                        k * 3.43,
                        6.047,
                        z,
                        0.12,
                        0.038,
                        k === 1 ? pink : cyan,
                        chase(1.19, row, 6, k * 0.14, true),
                        1.42
                    );
                }

                box(0, 6.12, z, 4.77, 0.18, 0.72, dark, 0.05, 0.035);
                box(0, 6, z, 3.37, 0.12, 0.39, black);
                line(0, 5.93, z, 2.82, 0.058, row % 2 ? pink : blue, 1.34, 0.16);
            }

            for (const k of sides)
            {
                box(k * 8.68, 3, 3, 0.45, 7, 22, dark);

                for (let i = 0; i < 6; i++)
                {
                    const z = 0.36 + 1.97 * i;

                    box(k * 8.29, 3.1, z, 0.45, 6.1, 1.88, steel, 0.2, 0.038);
                    box(k * 8, 3.2, z, 0.15, 5.4, 1.43, black, 0.07, 0.02);
                }

                const x = 4.085 * k;

                box(x, 3.14, -1, 0.48, 6.1, 0.62, black, 0.13, 0.04);

                for (let i = 0; i < 4; i++)
                {
                    box(x, 0.84 + i * 1.51, -0.646, 0.41, 1.44, 0.23, steel, 0.05, 0.028);
                    box(x, 0.84 + i * 1.51, -0.51, 0.32, 1.22, 0.065, dark, 0.04);

                    line(
                        x,
                        1.31 + i * 1.51,
                        -0.464,
                        0.206,
                        0.046,
                        k === 1 ? pink : cyan,
                        chase(1.45, i, 4, k * 0.23)
                    );

                    vents(x, 0.37 + i * 1.51, -0.465, 0.22, 3, 0.06);
                }

                for (let i = 0; i < 4; i++)
                {
                    tube(
                        k * (3.52 + i * 0.098),
                        3.22,
                        -1.02,
                        0.037,
                        5.45,
                        i % 2 ? steel : black,
                        0,
                        10
                    );

                    box(k * 3.66, 1.2 + i * 1.175, -0.97, 0.5, 0.105, 0.16, steel, 0.025);
                }

                for (let i = 0; i < 2; i++)
                {
                    beam(
                        [k * (3.96 - i * 0.26), 5.26, -1.02],
                        [k * (3.22 - i * 0.26), 6, -1.02],
                        0.12,
                        metal
                    );
                }

                for (let j = 0; j < 5; j++)
                {
                    const z = 2.1 + j * 0.79;

                    box(k * 2.336, 0.002, z, 0.087, 0.009, 0.68, steel);

                    line(
                        k * 2.336,
                        0.009,
                        z,
                        0.055,
                        0.011,
                        k === 1 ? pink : cyan,
                        chase(1.11, j, 5, k * 0.09),
                        0.367
                    );
                }

                for (let i = 0; i < 4; i++)
                {
                    box(k * 5.35, 0.012, 1.88 + i * 2.82, 0.32, 0.026, 2.74, black);

                    line(
                        k * 5.35,
                        0.029,
                        1.88 + i * 2.82,
                        0.061,
                        0.015,
                        k < 0 ? cyan : pink,
                        chase(0.96, i, 4, 0.29 * k, true),
                        2.64
                    );

                    for (let j = 0; j < 6; j++)
                    {
                        box(k * 5.35, 0.039, 1 + i * 2.82 + j * 0.24, 0.29, 0.02, 0.062, steel);
                    }
                }
            }

            for (const y of [0.42, 5.74])
            {
                box(0, y, -1.15, 7.9, 0.21, 0.33, steel, 0.055, 0.034);
            }
        });
    }

    function buildWall()
    {
        box(0, 4.74, -1.205, 6.84, 1.57, 0.19, dark, 0.14, 0.04);
        plane(0, 4.73, -1.096, 6.66, 1.48, atlas.title, 3);

        for (const k of sides)
        {
            line(k * 3.32, 4.71, -1.062, 0.023, 0.9, blue, 0.62);
        }

        if (wallSelector)
        {
            scope([-6.035, 3.972, 0.37], [0, 0.46, 0], () =>
            {
                box(0, -0.45, -0.54, 3.72, 6.14, 0.7, dark, 0.28, 0.09);
                box(0, 0, -0.11, 3.36, 3.64, 0.27, black, 0.18, 0.044);

                for (const k of sides)
                {
                    line(k * 1.61, 0, 0.069, 0.028, 3.17, blue, 0.62);
                }

                ['projects', 'experience', 'skills', 'about', 'contact'].forEach((id, i) =>
                {
                    scope(
                        [0, 1.32 - i * 0.66, 0],
                        zero,
                        () =>
                        {
                            box(0, 0, 0.105, 3.12, 0.63, 0.24, metal, 0.098, 0.035);
                            box(0, 0, 0.24, 3.04, 0.56, 0.058, dark, 0.053, 0.012);
                            plane(-0.01, 0, 0.274, 2.92, 0.504, atlas[id + 'Tab']);
                            line(-1.49, 0, 0.281, 0.026, 0.41, cyan, chase(1.05, i, 5, 0.38));
                            line(0, -0.278, 0.274, 2.88, 0.015, cyan, chase(0.65, i, 5, 0.38, true));
                        },
                        id
                    );
                });

                for (const k of sides)
                {
                    box(k * 1.61, 2.07, -0.14, 0.21, 1.01, 0.4, steel, 0.04, 0.026);
                }
            });
        }
    }

    function display(id, x, y, z, w, h, accent)
    {
        box(x, y, z - 0.154, w + 0.22, h + 0.24, 0.27, black, 0.091, 0.032);
        box(x, y, z - 0.028, w + 0.166, h + 0.164, 0.115, metal, 0.08, 0.022, 0, 5);
        box(x, y, z + 0.047, w + 0.105, h + 0.114, 0.067, dark, 0.051, 0.014);
        plane(x, y, z + 0.088, w, h, atlas[id], 1, id);

        for (const k of sides)
        {
            line(x, y + k * (h / 2 + 0.016), z + 0.093, w + 0.028, 0.017, accent, 1.32);
            line(x + k * (w / 2 + 0.016), y, z + 0.093, 0.017, h + 0.018, accent, 1.22);

            for (const j of sides)
            {
                line(x + j * (w / 2 - 0.055), y + k * (h / 2 + 0.029), z + 0.097, 0.11, 0.015, white);
                line(x + j * (w / 2 + 0.026), y + k * (h / 2 - 0.052), z + 0.097, 0.014, 0.1, white);
            }
        }

        for (const k of sides)
        {
            box(x + k * (w * 0.5 + 0.069), y, z + 0.038, 0.057, h * 0.44, 0.055, steel, 0.011, 0.009);

            for (const j of sides)
            {
                box(
                    x + k * (w * 0.5 - 0.077),
                    y + j * (h * 0.5 + 0.066),
                    z + 0.038,
                    0.217,
                    0.04,
                    0.047,
                    silver,
                    0.009,
                    0.006
                );
            }
        }

        plane(x, y - h * 0.5 - 0.062, z + 0.063, 0.336, 0.043, atlas.plate, 3);
        leds(x - w * 0.142, y + h * 0.5 + 0.097, z + 0.03, 5, accent, w * 0.067, w * 0.39);
    }

    function desk(id, x, z, yaw, w, hue)
    {
        scope(
            [x, 0, z],
            [0, yaw, 0],
            () =>
            {
                const width = w + 0.04;

                box(0, 0.13, -0.19, width, 0.24, 1.21, black, 0.085, 0.06);
                box(0, 0.91, -0.18, width * 0.93, 1.49, 1.04, steel, 0.14, 0.055);
                box(0, 0.93, 0.354, width * 0.79, 1.16, 0.093, dark, 0.076, 0.031);
                box(-0.165, 0.82, 0.414, width * 0.49, 0.79, 0.1, black, 0.07, 0.026);
                box(-0.165, 0.75, 0.47, width * 0.43, 0.42, 0.021, steel, 0.035);
                vents(-0.165, 0.611, 0.495, w * 0.354, 4);
                line(-0.18, 1.092, 0.488, w * 0.32, 0.081, hue);
                leds(-0.46, 1.356, 0.414, 8, blue, 0.09, 0.4 + yaw);
                box(w * 0.286, 0.863, 0.424, w * 0.138, 0.78, 0.118, steel, 0.043, 0.025);
                line(w * 0.286, 1.086, 0.497, 0.08, 0.157, orange, 1.04);

                for (const k of sides)
                {
                    box(k * w * 0.45, 0.948, 0.356, 0.172, 1.48, 0.21, black, 0.045, 0.023);
                    line(k * w * 0.45, 0.513, 0.469, 0.025, 0.568, hue, 0.57);
                }

                plane(w * 0.286, 0.81, 0.488, w * 0.106, 0.21, atlas.vent, 3);
                box(0, 1.65, -0.02, w + 0.35, 0.27, 1.32, metal, 0.106, 0.041);
                box(0, 1.604, 0.666, w + 0.217, 0.115, 0.055, black, 0.03);
                line(0, 1.61, 0.7, w * 0.52, 0.035, hue, 1.34);

                scope([0, 1.855, 0.026], [0.205, 0, 0], () =>
                {
                    box(0, 0, 0, w + 0.285, 0.185, 1.155, dark, 0.05, 0.03);
                    box(-w * 0.138, 0.097, 0, w * 0.591, 0.033, 0.751, black);

                    for (let i = 0; i < 3; i++)
                    {
                        for (let j = 0; j < 9; j++)
                        {
                            box(
                                -w * 0.391 + j * 0.064 * w,
                                0.132,
                                -0.19 + i * 0.175,
                                w * 0.052,
                                0.063,
                                0.13,
                                j === 8 ? hue : metal,
                                0,
                                0.008,
                                j === 8 ? chase(0.81, i, 3, 0.58 + yaw) : 0
                            );
                        }
                    }

                    for (let i = 0; i < 3; i++)
                    {
                        tube(
                            w * 0.24 + i * 0.091 * w,
                            0.141,
                            0.133,
                            0.076,
                            0.079,
                            [hue, red, orange][i],
                            chase(0.8, i, 3, 0.36 + yaw, true),
                            12
                        );
                    }

                    for (let i = 0; i < 4; i++)
                    {
                        line(
                            w * 0.219 + i * 0.065 * w,
                            0.129,
                            -0.229,
                            0.08,
                            0.039,
                            hue,
                            chase(1.19, i, 4, yaw + 0.12),
                            0.193
                        );
                    }
                });

                box(0, 2.36, -0.447, 0.51, 1.04, 0.341, steel, 0.058, 0.018);
                display(id, 0, 2.905, -0.244, w, w * 0.558, hue);
                bolts(0, 0.93, 0.397, w * 0.73, 1.03);
            },
            id
        );
    }

    function buildWorkstations()
    {
        desk('projects', -3.172, 1.075, 0.247, 2.213, cyan);
        desk('experience', 0.01, 0.24, 0, 2.544, pink);
        desk('skills', 3.065, 1.003, -0.263, 2.138, cyan);
    }

    function buildContactTerminal()
    {
        scope(
            [-1.62, 0, 2.19],
            [0, 0.195, 0],
            () =>
            {
                box(0, 0.097, 0, 0.71, 0.169, 0.765, steel, 0.042, 0.022);
                box(0, 0.799, 0, 0.448, 1.51, 0.412, dark, 0.048, 0.02);
                plane(0, 0.801, 0.212, 0.19, 0.452, atlas.vent, 3);
                box(0, 1.338, 0, 0.83, 0.306, 0.55, steel, 0.051, 0.025);
                leds(-0.187, 1.32, 0.281, 5, cyan, 0.09, 0.28);
                display('contact', 0, 1.903, 0.079, 0.822, 0.54, blue);
                line(0, 1.506, 0.317, 0.575, 0.046, cyan);
            },
            'contact'
        );
    }

    function buildAboutTerminal()
    {
        scope(
            [3.72, 0, 3.46],
            [0, -0.42, 0],
            () =>
            {
                box(0, 0.08, 0, 1.067, 0.15, 0.917, metal, 0.042, 0.033);
                box(0, 0.355, 0, 0.72, 0.468, 0.662, dark, 0.051, 0.027);

                for (const sign of sides)
                {
                    line(0.264 * sign, 0.35, 0.341, 0.04, 0.249, sign === 1 ? pink : orange);
                }

                tube(0, 0.933, 0, 0.206, 0.933, steel);

                for (let j = 0; j < 4; j++)
                {
                    tube(0, 0.618 + j * 0.101, 0, 0.237, 0.05, black);
                }

                tube(0, 1.237, 0, 0.359, 0.225, metal);
                box(0, 1.761, -0.066, 1.158, 1.018, 0.815, dark, 0.16, 0.064);
                display('about', 0, 1.791, 0.389, 0.926, 0.665, cyan);

                for (const k of sides)
                {
                    box(k * 0.587, 1.755, 0, 0.151, 0.735, 0.658, steel, 0.039, 0.024);
                    line(k * 0.604, 1.793, 0.351, 0.049, 0.37, pink);
                    beam([k * 0.166, 0.874, 0], [k * 0.519, 1.363, 0], 0.092, metal);
                }

                box(0, 2.301, 0, 0.866, 0.147, 0.721, steel, 0.045, 0.027);
                line(0, 2.296, 0.394, 0.576, 0.059, pink, 1.65);
            },
            'about'
        );
    }

    function buildArcade()
    {
        scope(
            [-4.315, 0, 3.742],
            [0, 0.438, 0],
            () =>
            {
                box(0, 1.307, -0.125, 1.395, 2.586, 1.038, dark, 0.079, 0.046);
                box(0, 0.617, 0.244, 1.33, 1.232, 0.76, steel, 0.051, 0.024);
                box(0, 0.687, 0.643, 1.12, 1.085, 0.065, black, 0.058);
                box(0, 0.712, 0.71, 0.462, 0.58, 0.096, steel, 0.05, 0.019);

                for (const k of sides)
                {
                    box(k * 0.11, 0.769, 0.776, 0.119, 0.21, 0.079, dark, 0.015);
                    line(k * 0.11, 0.802, 0.827, 0.07, 0.049, orange);
                    box(k * 0.689, 1.333, -0.031, 0.105, 2.653, 1.12, black, 0.036, 0.017);
                    line(k * 0.697, 1.742, 0.54, 0.033, 1.535, orange, 0.887);
                    box(k * 0.745, 1.646, -0.12, 0.042, 1.04, 0.599, steel, 0.011);
                }

                display('arcade', 0, 1.918, 0.423, 1.099, 0.739, orange);
                box(0, 2.548, 0.089, 1.529, 0.475, 1.274, metal, 0.053, 0.028);
                plane(0, 2.541, 0.735, 1.321, 0.312, atlas.marquee);
                line(0, 2.737, 0.732, 1.364, 0.027, orange);

                scope([0, 1.309, 0.674], [0.163, 0, 0], () =>
                {
                    box(0, 0, 0, 1.497, 0.205, 0.694, steel, 0.039, 0.026);
                    box(0, 0.104, 0, 1.319, 0.054, 0.564, black, 0.023);
                    tube(-0.423, 0.195, 0.063, 0.033, 0.15, silver);
                    tube(-0.423, 0.274, 0.063, 0.086, 0.106, red, 0.53, 18);
                    tube(-0.423, 0.329, 0.063, 0.054, 0.017, red, 1.23, 18);

                    for (let i = 0; i < 6; i++)
                    {
                        tube(
                            0.068 + (i % 3) * 0.195,
                            0.16,
                            -0.11 + Math.floor(i / 3) * 0.22,
                            0.079,
                            0.073,
                            [blue, orange, red, cyan, pink, orange][i],
                            chase(0.82, i, 6, 0.31, true),
                            16
                        );
                    }

                    line(0, -0.007, 0.359, 1.342, 0.031, orange);
                });
            },
            'arcade',
            0.872
        );
    }

    function buildRecruiterConsole()
    {
        scope(
            [0, 0, 3.786],
            zero,
            () =>
            {
                tube(0, 0.069, 0, 1.605, 0.12, black, 0, 12);
                tube(0, 0.153, 0, 1.469, 0.058, dark, 0, 12);
                tube(0, 0.19, 0, 1.43, 0.035, pink, 0.85, 12, 1.407);
                tube(0, 0.203, 0, 1.376, 0.046, steel, 0, 12);
                box(0, 0.63, 0, 2.102, 0.847, 1.862, dark, 0.093, 0.055);
                box(0, 0.244, 0, 2.128, 0.045, 1.907, metal, 0.096, 0.01);
                box(0, 0.854, 0, 2.292, 0.565, 1.982, steel, 0.106, 0.042);
                box(0, 0.861, 1.006, 2.053, 0.429, 0.09, black, 0.059);
                plane(0, 0.866, 1.057, 1.839, 0.33, atlas.recruit);

                for (const k of sides)
                {
                    line(k * 0.984, 0.864, 1.056, 0.031, 0.236, red, 1.5);
                    box(k * 1.149, 0.859, 0, 0.055, 0.408, 1.642, black);

                    for (let i = 0; i < 6; i++)
                    {
                        box(
                            k * 1.189,
                            0.879,
                            i * 0.209 - 0.63,
                            0.04,
                            0.173,
                            0.084,
                            cyan,
                            0,
                            0,
                            chase(1.19, i, 6, k * 0.21)
                        );
                    }

                    vents(k * 0.683, 0.369, 0.934, 0.467, 3, 0.056);

                    for (let m = 0; m < 4; m++)
                    {
                        line(
                            k * (0.088 + m * 0.087),
                            0.433,
                            0.939,
                            0.041,
                            0.096,
                            cyan,
                            chase(1.12, k < 0 ? 3 - m : m + 4, 8, 0.16)
                        );
                    }
                }

                box(0, 1.181, 0, 2.418, 0.177, 2.062, black, 0.057, 0.039);
                box(0, 1.294, 0, 2.341, 0.082, 2.012, metal, 0.039, 0.021);
                box(0, 1.349, 0, 2.294, 0.069, 1.975, dark, 0.033);
                line(0, 1.288, 1.022, 2.241, 0.026, pink, 1.51);

                for (const k of sides)
                {
                    box(k * 0.827, 0.337, 0.985, 0.144, 0.17, 0.019, metal, 0.015, 0.006);
                    plane(k * 0.82, 1.182, 1.038, 0.575, 0.081, atlas.caution, 3);
                    plane(k * 0.87, 0.588, 0.953, 0.178, 0.067, atlas.vent, 3);
                }

                plane(0, 1.177, 1.038, 0.625, 0.074, atlas.plate, 3);
                bolts(0, 0.864, 1.064, 1.976, 0.346, 0.027);

                for (const k of sides)
                {
                    for (let i = 0; i < 5; i++)
                    {
                        box(k * 0.951, 1.394, i * 0.251 - 0.529, 0.181, 0.041, 0.172, steel, 0.014);

                        line(
                            k * 0.951,
                            1.419,
                            i * 0.251 - 0.529,
                            0.101,
                            0.018,
                            cyan,
                            chase(1.23, i, 5, 0.12 * k),
                            0.058
                        );
                    }
                }

                tube(0, 1.423, 0, 0.775, 0.103, black, 0, 56);
                tube(0, 1.501, 0, 0.699, 0.081, metal, 0, 60);
                tube(0, 1.547, 0, 0.699, 0.014, silver, 0, 56, 0.669);
                tube(0, 1.562, 0, 0.662, 0.056, pink, 1.31, 60, 0.612);
                tube(0, 1.567, 0, 0.606, 0.071, black, 0, 56);
                tube(0, 1.601, 0, 0.535, 0.021, metal, 0, 48, 0.505);
                const center = local([0, 1.495, 0]);

                batch(
                    ({ time }) => ({ origin: center, turn: [0, time * 0.42, 0], shift: zero }),
                    () =>
                    {
                        for (let i = 0; i < 36; i++)
                        {
                            scope([0, 1.495, 0], [0, (i * TAU) / 36, 0], () =>
                                box(
                                    0.741,
                                    0,
                                    0,
                                    0.063,
                                    0.036,
                                    0.034,
                                    i % 6 ? metal : cyan,
                                    0,
                                    0,
                                    i % 6 ? 0 : chase(1.16, i / 6, 6, 0.2)
                                )
                            );
                        }
                    },
                    -1
                );

                batch(
                    ({ exit, t }) => ({
                        ...still,
                        shift: [0, exit === 'breach' ? -0.198 * smooth(t * 9) : 0, 0],
                    }),
                    () =>
                    {
                        tube(0, 1.723, 0, 0.505, 0.3, '#e70628', 0.46, 64);
                        tube(0, 1.864, 0, 0.505, 0.059, '#ff1741', 0.89, 64);
                        tube(0, 1.914, 0, 0.481, 0.046, '#ff1632', 0.96, 64);
                        tube(0, 1.945, 0, 0.43, 0.021, '#ff1632', 0.94, 64);
                        tube(0, 1.963, 0, 0.357, 0.012, '#ffb0b7', 1.03, 52, 0.344);
                    }
                );
            },
            'recruiter',
            [0.889, 1, 0.889]
        );
    }

    function buildVaultDoor()
    {
        scope(
            vaultPos,
            [0, vaultYaw, 0],
            () =>
            {
                for (const sign of sides)
                {
                    box(sign * 2.06, 0, -0.38, 0.426, 5.65, 0.907, dark, 0.129, 0.048);
                    box(sign * 1.943, 0, 0.131, 0.137, 4.682, 0.239, metal, 0.039, 0.019, 0, 5);
                    line(sign * 1.93, 0.43, 0.26, 0.056, 1.618, sign === 1 ? pink : blue, 0.73);

                    for (let i = 0; i < 4; i++)
                    {
                        box(
                            sign * 1.948,
                            -1.91 + i * 1.259,
                            0.272,
                            0.308,
                            0.243,
                            0.162,
                            steel,
                            0.039,
                            0.023
                        );
                    }

                    for (let j = 0; j < 2; j++)
                    {
                        beam(
                            [sign * (1.842 - j * 0.111), 1.494, 0.001],
                            [sign * (1.086 - j * 0.131), 2.396, 0.001],
                            0.163,
                            metal
                        );
                    }
                }

                box(0, 2.75, -0.324, 4.44, 0.794, 0.905, dark, 0.135, 0.041);
                box(0, -2.425, -0.217, 4.124, 0.396, 0.863, steel, 0.067, 0.025);

                for (const k of sides)
                {
                    line(k * 0.879, -2.344, 0.233, 1.328, 0.074, red, 1.61);
                }

                box(0, 2.224, 0.042, 2.176, 0.385, 0.438, steel, 0.063, 0.028);
                plane(0, 2.222, 0.266, 1.957, 0.264, atlas.door);
                line(0, 2.472, 0.251, 1.117, 0.082, pink, 2.2);

                for (const k of sides)
                {
                    plane(k * 1.58, -2.416, 0.223, 0.61, 0.095, atlas.caution, 3);
                    plane(k * 1.932, -0.87, 0.258, 0.102, 0.277, atlas.vent, 3);
                }

                ring(0, 0, -0.6, 2.438, 1.595, 0.421, black, 0, 64);
                ring(0, 0, -0.29, 1.984, 1.575, 0.292, steel, 0, 64);
                ring(0, 0, -0.081, 1.891, 1.751, 0.201, black, 0, 72);
                ring(0, 0, 0.018, 1.739, 1.657, 0.195, silver, 0, 72);
                ring(0, 0, 0.071, 1.669, 1.61, 0.072, blue, 1.17, 72);
                ring(0, 0, -0.56, 1.625, 0, 0.03, '#dafaff', 1.23, 64);

                for (let i = 0; i < 5; i++)
                {
                    ring(
                        0,
                        0,
                        -0.509 + i * 0.079,
                        1.59 - i * 0.006,
                        1.565 - i * 0.006,
                        0.036,
                        '#91eaff',
                        0.97,
                        40
                    );
                }

                for (let i = 0; i < 24; i++)
                {
                    scope([0, 0, 0], [0, 0, (TAU * i) / 24], () =>
                    {
                        box(1.819, 0, 0.066, 0.157, 0.062, 0.14, i % 3 ? metal : steel, 0.008);

                        if (i % 3 === 0)
                        {
                            line(1.817, 0, 0.153, 0.099, 0.038, cyan, chase(1.02, i / 3, 8, 0.24));
                        }
                    });
                }

                for (let i = 0; i < 5; i++)
                {
                    const start = (i * TAU) / 5 + 0.032;

                    ring(0, 0, 0.129, 1.738, 1.697, 0.021, blue, 0.42, 12, start, TAU / 5 - 0.064);

                    batch(
                        ({ done }) =>
                            done.includes(['projects', 'experience', 'skills', 'about', 'contact'][i])
                                ? still
                                : { ...still, shift: [0, -20, 0] },
                        () =>
                        {
                            ring(
                                0,
                                0,
                                0.145,
                                1.745,
                                1.69,
                                0.023,
                                '#4bffd0',
                                1.89,
                                12,
                                start,
                                TAU / 5 - 0.064
                            );
                        },
                        -2
                    );
                }

                const motion =
                    (a, i, hub = false) =>
                    ({ exit, t }) =>
                    {
                        if (!exit)
                        {
                            return still;
                        }

                        if (exit === 'open')
                        {
                            return unlockPose(t, hub);
                        }

                        if (hub)
                        {
                            const lift = smooth((t - 0.23) / 0.16);
                            const away = smooth((t - 0.3) / 0.34);

                            return {
                                origin: lockCenter,
                                turn: doorTurn(half * away, 0),
                                shift: doorSpace([3.1 * away, 2.85 * away, 0.82 * lift + 1.85 * away]),
                            };
                        }

                        const u = clamp((t - 0.257) / 0.607);

                        const vec = rotate(
                            [
                                Math.cos(a) * (3.19 + (i % 4) * 0.6) * u,
                                Math.sin(a) * 3.86 * u - 4.5 * u * u,
                                (1.8 + (i % 5) * 0.6) * u,
                            ],
                            [0, vaultYaw, 0]
                        );

                        return {
                            origin: localPivot(a),
                            turn: [((i % 3) - 1) * u * 4, u * (i % 2 ? 4 : -4), u * 3],
                            shift: vec,
                        };
                    };

                const localPivot = (a) => add(lockCenter, doorSpace([Math.cos(a), Math.sin(a), 0]));

                for (let i = 0; i < 16; i++)
                {
                    const a = (i * TAU) / 16;
                    const s = TAU / 16 - 0.003;

                    batch(motion(a, i), () =>
                    {
                        ring(
                            0,
                            0,
                            0.067,
                            1.603,
                            0.316,
                            0.309,
                            i % 2 ? dark : steel,
                            0,
                            6,
                            a - s / 2,
                            s
                        );

                        ring(
                            0,
                            0,
                            0.251,
                            1.572,
                            1.3,
                            0.151,
                            i % 4 === 0 ? metal : steel,
                            0,
                            6,
                            a - s / 2,
                            s
                        );

                        ring(
                            0,
                            0,
                            0.329,
                            1.455,
                            1.406,
                            0.069,
                            i % 2 ? metal : silver,
                            0,
                            6,
                            a - s / 2,
                            s
                        );

                        ring(0, 0, 0.271, 1.287, 1.197, 0.165, black, 0, 6, a - s / 2, s);

                        for (let j = -1; j <= 1; j++)
                        {
                            scope(zero, [0, 0, a + j * 0.103], () =>
                            {
                                box(1.354, 0, 0.332, j === 0 ? 0.068 : 0.037, 0.014, 0.014, silver);
                            });
                        }

                        scope(zero, [0, 0, a], () =>
                        {
                            if (i % 2)
                            {
                                ring(0.979, 0, 0.237, 0.084, 0.053, 0.025, metal, 0, 12);
                                ring(0.979, 0, 0.236, 0.052, 0, 0.026, black, 0, 6);
                                ring(0.979, 0, 0.246, 0.037, 0, 0.024, silver, 0, 6);
                            }

                            if (i % 2 === 0)
                            {
                                box(0.932, 0, 0.352, 0.846, 0.193, 0.161, black, 0.032, 0.021);
                                box(0.952, 0, 0.456, 0.806, 0.114, 0.096, metal, 0.023, 0.018);
                            }

                            if (i % 4 === 0)
                            {
                                box(1.242, 0, 0.457, 0.536, 0.287, 0.22, metal, 0.059, 0.028);
                                box(1.22, 0, 0.585, 0.366, 0.19, 0.048, steel, 0.015);

                                line(
                                    1.32,
                                    0,
                                    0.613,
                                    0.044,
                                    0.141,
                                    red,
                                    chase(1.33, i / 4, 4, 0.19, true)
                                );
                            }

                            ring(1.514, 0.12, 0.338, 0.039, 0, 0.043, black, 0, 8);
                        });
                    });
                }

                batch(motion(0.8, 17, true), () =>
                {
                    ring(0, 0, 0.364, 0.654, 0, 0.298, metal);
                    ring(0, 0, 0.526, 0.571, 0, 0.162, black);
                    ring(0, 0, 0.607, 0.474, 0.446, 0.081, red, 1.42);
                    ring(0, 0, 0.642, 0.364, 0, 0.162, '#6c153f');
                    ring(0, 0, 0.746, 0.235, 0, 0.056, red, 1.13);
                    ring(0, 0, 0.789, 0.124, 0, 0.043, '#ff97a5', 1.74);

                    for (let i = 0; i < 8; i++)
                    {
                        scope(zero, [0, 0, (TAU * i) / 8], () =>
                            box(0.386, 0, 0.695, 0.113, 0.059, 0.105, metal, 0.01)
                        );
                    }
                });
            },
            'door'
        );
    }

    buildShell();
    buildWall();
    buildWorkstations();
    buildContactTerminal();
    buildAboutTerminal();
    buildArcade();
    buildRecruiterConsole();
    buildVaultDoor();

    const result = world.finish();

    if (prop)
    {
        const bytes = Uint8Array.from(atob(prop.mesh), (c) => c.charCodeAt(0));
        const vertices = new Float32Array(bytes.buffer);
        const index = result.groups.findIndex((group) => !group.motion);

        result.groups.splice(index, 0, { motion: null, vertices });
        result.triangles += vertices.length / (stride * 3);
        result.image = prop.image;
    }

    return result;
}
