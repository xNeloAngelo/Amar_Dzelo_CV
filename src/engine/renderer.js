import { finishMaps } from './finish.js';
import {
    sceneVertex,
    sceneFragment,
    shadowVertex,
    shadowFragment,
    fullVertex,
    blurFragment,
    composeFragment,
} from './shaders.js';
import { tokens, stride } from './mesh.js';
import { zero, smooth } from './math.js';
import { sceneCamera, clipPlanes } from './camera.js';
import { settings } from './quality.js';
import { studioProbe } from './environment.js';

const modelLayout = [
    ['position', 3],
    ['normal', 3],
    ['rgb', 3],
    ['emission', 1],
    ['tex', 2],
    ['kind', 1],
    ['control', 1],
];

const still = { shift: zero, turn: zero, origin: zero };

export function passes(world, w, h, state, q = settings(), refreshShadow = true)
{
    const { exit, t, travel, hover, target, time } = state;
    const cam = sceneCamera(world, w / h, state);
    const { eye, right, up, front, fov } = cam;

    const common = {
        eye,
        right,
        up,
        front,
        lens: [(w / h) * fov, fov],
        size: [w, h],
        time,
        travel,
        clip: clipPlanes,
        exposure: q.exposure,
        texel: 1 / q.shadow,
        focus: tokens.indexOf(target),
        hover: tokens.indexOf(hover),
        blast: exit === 'breach' ? Math.exp(-Math.abs(t - 0.262) * 25) : 0,
    };

    const draws = world.groups.map((g) => (g.motion ? g.motion(state) : still));
    const steps = [];
    const inputs = { atlas: 'atlas', probe: 'probe', shadowMap: 'shadow' };
    const whiteout = exit ? smooth((t - 0.69) / 0.268) : 0;

    if (refreshShadow)
    {
        steps.push({ prog: 'shadow', out: 'shadow', inputs: {}, params: {}, draws });
    }

    if (q.mirror)
    {
        steps.push({
            prog: 'scene',
            out: 'mirror',
            inputs: { ...inputs, reflection: 'atlas' },
            params: { ...common, mirror: -1, whiteout: 0 },
            draws,
        });
    }

    steps.push({
        prog: 'scene',
        out: q.bloom ? 'color' : 'window',
        inputs: q.mirror ? { ...inputs, reflection: 'mirror' } : inputs,
        params: { ...common, mirror: 1, whiteout: q.bloom ? 0 : whiteout },
        draws,
    });

    if (q.bloom)
    {
        const blur = (i, o, dx, dy, bright = 0) =>
            steps.push({
                prog: 'blur',
                out: o,
                inputs: { image: i },
                params: { dir: [dx / w, dy / h], bright },
            });

        blur('color', 'temp', 1.65, 0, 1);
        blur('temp', 'bloom', 0, 2.6);

        if (q.wide)
        {
            blur('bloom', 'temp', 7, 0);
            blur('temp', 'halo', 0, 7);
        }

        steps.push({
            prog: 'compose',
            out: 'window',
            inputs: { image: 'color', glare: 'bloom', ...(q.wide ? { wide: 'halo' } : {}) },
            params: { whiteout },
        });
    }

    return { cam, steps };
}

export function ranges(groups, draws)
{
    const result = [];
    let start = 0;

    for (let i = 0; i < groups.length; i++)
    {
        const count = groups[i].vertices.length / stride;
        const pose = draws[i];
        const last = result.at(-1);

        if (pose.shift[1] > -19)
        {
            if (
                last &&
                last.start + last.count === start &&
                ['turn', 'shift', 'origin'].every((k) => pose[k].every((v, j) => v === last.pose[k][j]))
            )
            {
                last.count += count;
            }
            else
            {
                result.push({ start, count, pose });
            }
        }

        start += count;
    }

    return result;
}

export function createRenderer(gl, world, q = settings())
{
    const resources = [];

    const dispose = () =>
    {
        while (resources.length)
        {
            resources.pop()();
        }
    };

    try
    {
        return initialize(gl, world, q, resources, dispose);
    }
    catch (error)
    {
        dispose();
        throw error;
    }
}

function initialize(gl, world, q, resources, dispose)
{
    const stats = { draws: 0, buffers: 0, textures: 0, triangles: 0, targets: 0 };

    function link(vs, fs, layout)
    {
        const p = gl.createProgram();

        resources.push(() => gl.deleteProgram(p));

        for (const [type, source] of [
            [gl.VERTEX_SHADER, vs],
            [gl.FRAGMENT_SHADER, fs],
        ])
        {
            const s = gl.createShader(type);

            gl.shaderSource(s, source);
            gl.compileShader(s);
            gl.attachShader(p, s);
            gl.deleteShader(s);

            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
            {
                throw new Error(gl.getShaderInfoLog(s));
            }
        }

        gl.linkProgram(p);

        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        {
            throw new Error(gl.getProgramInfoLog(p));
        }

        const u = {};

        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++)
        {
            const { name } = gl.getActiveUniform(p, i);

            u[name] = gl.getUniformLocation(p, name);
        }

        let offset = 0;

        const attributes = layout
            .map(([name, n]) =>
            {
                const a = { loc: gl.getAttribLocation(p, name), n, offset };

                offset += n * 4;

                return a;
            })
            .filter((a) => a.loc >= 0);

        return { p, u, attributes };
    }

    const defines =
        (q.retro ? '#define RETRO\n' : '') +
        (q.mirror ? '#define PLANAR\n' : '') + (q.wide ? '#define WIDE\n#define SOFT\n' : '');

    const progs = {
        scene: link(defines + sceneVertex, defines + sceneFragment, modelLayout),
        shadow: link(shadowVertex, shadowFragment, modelLayout),
    };

    if (q.bloom)
    {
        progs.blur = link(fullVertex, blurFragment, [['point', 2]]);
        progs.compose = link(fullVertex, defines + composeFragment, [['point', 2]]);
    }

    function buffer()
    {
        const b = gl.createBuffer();

        stats.buffers++;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        resources.push(() => gl.deleteBuffer(b));

        return b;
    }

    const quad = q.bloom ? buffer() : null;

    if (quad)
    {
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }

    const mesh = buffer();

    gl.bufferData(
        gl.ARRAY_BUFFER,
        world.groups.reduce((sum, g) => sum + g.vertices.byteLength, 0),
        gl.STATIC_DRAW
    );

    let offset = 0;

    for (const { vertices } of world.groups)
    {
        gl.bufferSubData(gl.ARRAY_BUFFER, offset, vertices);
        offset += vertices.byteLength;
    }

    function texture(filter = gl.LINEAR)
    {
        const t = gl.createTexture();

        stats.textures++;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        resources.push(() => gl.deleteTexture(t));

        return t;
    }

    const targets = { window: { fbo: null }, atlas: { tex: texture() }, probe: { tex: texture() } };
    const probe = studioProbe();

    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        probe.w,
        probe.h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        probe.pixels
    );

    const shapes = { shadow: 1 };

    if (q.mirror)
    {
        shapes.mirror = q.mirror;
    }

    if (q.bloom)
    {
        Object.assign(shapes, { color: 1, temp: q.bloom, bloom: q.bloom });
    }

    if (q.wide)
    {
        shapes.halo = q.bloom;
    }

    stats.targets = Object.keys(shapes).length;

    for (const key in shapes)
    {
        const fbo = gl.createFramebuffer();
        const depth = ['mirror', 'color', 'shadow'].includes(key) ? gl.createRenderbuffer() : null;

        targets[key] = { fbo, depth, tex: texture(key === 'shadow' ? gl.NEAREST : gl.LINEAR) };

        resources.push(() =>
        {
            gl.deleteFramebuffer(fbo);

            if (depth)
            {
                gl.deleteRenderbuffer(depth);
            }
        });
    }

    function updateAtlas(canvas)
    {
        gl.bindTexture(gl.TEXTURE_2D, targets.atlas.tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);

        gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            1536,
            1536,
            512,
            512,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            finishMaps()
        );

        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, q.retro ? gl.NEAREST : gl.LINEAR);
        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            q.retro ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR
        );
    }

    function resize(width, height)
    {
        targets.window.w = width;
        targets.window.h = height;

        for (const [key, frac] of Object.entries(shapes))
        {
            const t = targets[key];
            const w = key === 'shadow' ? q.shadow : Math.max(1, Math.round(width * frac));
            const h = key === 'shadow' ? q.shadow : Math.max(1, Math.round(height * frac));

            if (t.w === w && t.h === h)
            {
                continue;
            }

            t.w = w;
            t.h = h;
            gl.bindTexture(gl.TEXTURE_2D, t.tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);

            if (t.depth)
            {
                gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth);
                gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

                gl.framebufferRenderbuffer(
                    gl.FRAMEBUFFER,
                    gl.DEPTH_ATTACHMENT,
                    gl.RENDERBUFFER,
                    t.depth
                );
            }

            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
            {
                throw new Error('Unable to allocate render target');
            }
        }
    }

    let lastShadow;

    function draw(state)
    {
        const shadowKey = state.exit ? null : state.done.join(',');

        const { cam, steps } = passes(
            world,
            targets.window.w,
            targets.window.h,
            state,
            q,
            shadowKey === null || lastShadow !== shadowKey
        );

        lastShadow = shadowKey;
        const batches = ranges(world.groups, steps[0].draws);

        stats.draws = stats.triangles = 0;

        for (const { prog, out, inputs, params, draws } of steps)
        {
            const target = targets[out];
            const { p, u, attributes } = progs[prog];

            gl.useProgram(p);
            gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
            gl.viewport(0, 0, target.w, target.h);

            if (prog === 'shadow')
            {
                gl.clearColor(1, 1, 1, 1);
            }
            else
            {
                gl.clearColor(0.011, 0.023, 0.055, 0);
            }

            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            let unit = 0;

            for (const name in inputs)
            {
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, targets[inputs[name]].tex);
                gl.uniform1i(u[name], unit++);
            }

            function uniforms(values)
            {
                for (const name in values)
                {
                    const value = values[name];

                    if (u[name] == null)
                    {
                        continue;
                    }

                    if (typeof value === 'number')
                    {
                        gl.uniform1f(u[name], value);
                    }
                    else if (value.length === 2)
                    {
                        gl.uniform2fv(u[name], value);
                    }
                    else
                    {
                        gl.uniform3fv(u[name], value);
                    }
                }
            }

            uniforms(params);
            gl.bindBuffer(gl.ARRAY_BUFFER, draws ? mesh : quad);

            for (const { loc, n, offset } of attributes)
            {
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc, n, gl.FLOAT, false, draws ? stride * 4 : 0, offset);
            }

            if (prog === 'scene')
            {
                gl.enable(gl.CULL_FACE);
                gl.frontFace(out === 'mirror' ? gl.CW : gl.CCW);
            }
            else
            {
                gl.disable(gl.CULL_FACE);
            }

            if (draws)
            {
                gl.enable(gl.DEPTH_TEST);

                for (const { pose, start, count } of batches)
                {
                    uniforms(pose);
                    gl.drawArrays(gl.TRIANGLES, start, count);
                    stats.triangles += count / 3;
                    stats.draws++;
                }
            }
            else
            {
                gl.disable(gl.DEPTH_TEST);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                stats.triangles++;
                stats.draws++;
            }

            for (const { loc } of attributes)
            {
                gl.disableVertexAttribArray(loc);
            }
        }

        return cam;
    }

    return { updateAtlas, resize, draw, stats, dispose };
}
