import { retroVertex, retroFragment, retroMetal } from './retro.js';

const light = `
const vec3 L = vec3(-0.36, 0.8, 0.48);

vec3 lightSpace(vec3 p)
{
    vec3 q = p - vec3(0.0, 2.0, 2.6);
    return vec3(dot(q, vec3(0.8, 0.0, 0.6)), dot(q, vec3(0.48, 0.6, -0.64)), dot(q, -L)) / 21.0 + 0.5;
}
`;

const model = `
precision highp float;
attribute vec3 position;
uniform vec3 origin, shift, turn;

vec2 rot(vec2 v, float a)
{
    float s = sin(a);
    float c = cos(a);
    return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

vec3 rotate3(vec3 a)
{
    a.yz = rot(a.yz, turn.x);
    a.xz = rot(a.xz, -turn.y);
    a.xy = rot(a.xy, turn.z);
    return a;
}

vec3 world()
{
    return rotate3(position - origin) + origin + shift;
}
`;

export const shadowVertex =
    model +
    light +
    `
varying float height;

void main()
{
    vec3 p = world();
    height = p.y;
    gl_Position = vec4(lightSpace(p) * 2.0 - 1.0, 1.0);
}
`;

export const shadowFragment = `
precision highp float;
varying float height;

void main()
{

    if (height > 5.82)
    {
        discard;
    }

    float d = gl_FragCoord.z * 255.0;
    gl_FragColor = vec4(floor(d) / 255.0, fract(d), 0.0, 1.0);
}
`;

export const sceneVertex =
    model +
    `
attribute vec3 normal, rgb;
attribute float emission, kind, control;
attribute vec2 tex;
uniform vec3 eye, right, up, front;
uniform vec2 lens, clip;
uniform float mirror;

#ifdef RETRO
${retroVertex}
#endif
varying vec3 P, N;
varying vec4 color, surface, mapping;

void main()
{
    P = world();
    N = rotate3(normal);
    color = vec4(rgb, emission);
    surface = vec4(tex, kind, control);

    float deck = 1.0 - step(0.1, abs(kind - 2.0));
    vec2 metalUV = position.xy + position.z * vec2(abs(normal.x), abs(normal.y));
    mapping.xy = mix(metalUV * vec2(0.84, 0.6), position.xz / 1.56 + 0.5, deck);
    vec2 indirect = vec2(position.x / 18.0 + 0.5, mix(position.y / 6.5, (position.z + 2.0) / 13.0, deck));
    mapping.zw = (vec2(1542.0 + deck * 256.0, 1542.0) + clamp(indirect, 0.0, 1.0) * 244.0) / 2048.0;

    vec3 v = P * vec3(1.0, mirror, 1.0) - eye;
    float d = dot(v, front);
    float depth = (d * (clip.y + clip.x) - 2.0 * clip.x * clip.y) / (clip.y - clip.x);

    if (kind == 1.0 || kind == 3.0)
    {
        depth -= 0.00009 * d;
    }

    gl_Position = vec4(vec2(dot(v, right), dot(v, up)) / lens, depth, d);

    #ifdef RETRO
    shadeVertex(P, N, mapping.xy);
    #endif

    if (mirror < 0.0 && (kind == 2.0 || kind == 4.0))
    {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }
}
`;

export const sceneFragment =
    `
precision highp float;
varying vec3 P, N;
varying vec4 color, surface, mapping;
uniform vec3 eye;
uniform vec2 size;
uniform sampler2D atlas, reflection, probe, shadowMap;
uniform float time, mirror, hover, focus, travel, blast, exposure, texel, whiteout;
` +
    light +
    `
#ifdef RETRO
${retroFragment}
#endif

vec3 aces(vec3 x)
{
    x = max(x * exposure, vec3(0.0));
    return sqrt(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0));
}

float tap(vec2 uv, float depth)
{
    return step(depth, dot(texture2D(shadowMap, uv).rg, vec2(1.0, 1.0 / 255.0)));
}

float visibility(vec3 normal, float nl)
{
    vec3 q = lightSpace(P + normal * (texel * 14.0));

    if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0))))
    {
        return 1.0;
    }

    float d = q.z - texel * (0.36 + 1.2 * (1.0 - nl));
    vec2 pos = q.xy / texel - 0.5;
    vec2 uv = (floor(pos) + 0.5) * texel;
    vec2 f = fract(pos);
    vec2 h = vec2(texel, 0.0);
    float s = mix(
        mix(tap(uv, d), tap(uv + h, d), f.x),
        mix(tap(uv + h.yx, d), tap(uv + h.xx, d), f.x),
        f.y
    );

    #ifdef SOFT
    s = 0.5 * s + 0.125 * (
          tap(q.xy + 1.45 * h, d)
        + tap(q.xy - 1.45 * h, d)
        + tap(q.xy + 1.45 * h.yx, d)
        + tap(q.xy - 1.45 * h.yx, d)
    );
    #endif

    return s;
}

vec3 env(vec3 r, float rough)
{
    vec2 p = r.xz / (abs(r.x) + abs(r.y) + abs(r.z));
    p = mix(p, (1.0 - abs(p.yx)) * (step(vec2(0.0), p) * 2.0 - 1.0), step(r.y, 0.0));
    vec2 uv = p * 0.493 + 0.5;
    float layer = clamp(rough * 2.4 - 0.23, 0.0, 1.999);
    uv.y = (uv.y + floor(layer)) / 3.0;

    return 4.0 * mix(
        texture2D(probe, uv).rgb,
        texture2D(probe, uv + vec2(0.0, 0.333333)).rgb,
        fract(layer)
    );
}

void main()
{
    float mat = surface.z;
    float id = surface.w;
    bool tile = mat > 1.5 && mat < 2.5;

    vec3 view = eye * vec3(1.0, mirror, 1.0) - P;
    vec3 n = normalize(N);
    vec3 v = normalize(view);

    float selected = (1.0 - step(0.1, abs(id - hover))) * step(0.5, hover);
    vec3 col = color.rgb;
    float glow = color.a;
    float mask = 0.0;

    if (abs(mat - 1.0) < 0.1 || abs(mat - 3.0) < 0.1)
    {
        vec2 uv = surface.xy;
        col = texture2D(atlas, uv, -0.34).rgb;
        float sweep = smoothstep(0.962, 1.0, fract(uv.y * 4.0 - time * 0.27 + id * 0.37));

        if (mat < 1.5)
        {
            col += vec3(0.02, 0.05, 0.075) * sweep;
        }

        col += selected * (0.14 * col + vec3(0.02, 0.1, 0.12));
        col += 0.04 * env(reflect(-v, n), 0.18);

        if (abs(focus - id) < 0.1 && id > 0.0)
        {
            col = mix(col, vec3(0.013, 0.045, 0.09), smoothstep(0.63, 0.93, travel));
        }
    }
    else if (glow > 0.01)
    {
        float track = abs(surface.y);
        float span = floor(track);
        float phase = fract(time / (1.1 + 0.34 * span) + fract(track));
        float head = span * (1.0 - abs(phase * 2.0 - 1.0));
        float strip = step(surface.y, 0.0);
        float gap = abs(head - surface.x);
        float peak = step(1.0, span) * (1.0 - smoothstep(0.31, 0.69 + strip * 1.15, gap));
        vec3 tip = mix(vec3(1.0, 0.69, 0.045), mix(col, vec3(1.0), 0.72), strip);

        col = mix(col, tip, peak);
        glow *= 0.90 + 0.10 * sin(time * 2.4 + P.y * 2.0 + P.x) + peak * 0.66;
        vec3 radiance = col * col * glow * (1.27 + selected * 0.6);

        if (abs(id - 7.0) < 0.1 && P.y > 1.61)
        {
            vec3 curved = normalize(n + vec3(P.x, 0.0, P.z - 3.786) * 1.5);
            radiance *= 0.47 + 0.63 * max(0.0, dot(curved, L));
            radiance += env(reflect(-v, curved), 0.15) * 0.22 + vec3(0.21, 0.007, 0.009) * max(0.0, -n.x);
        }

        col = aces(radiance);
        mask = clamp(glow * 0.78, 0.0, 1.0);
    }
    else
    {
        #ifdef RETRO
        ${retroMetal}
        #else
        vec2 st = abs(fract(mapping.xy * 0.5) * 2.0 - 1.0);
        vec4 m = texture2D(atlas, (vec2(1542.0 + 256.0 * float(tile), 1798.0) + 244.0 * st) / 2048.0);
        vec4 baked = texture2D(atlas, mapping.zw);
        float polish = m.a - 0.45;
        float rough = clamp(surface.x - polish * 0.41, 0.135, 0.95);
        float metal = clamp(surface.y + polish * 0.29, 0.0, 1.0);

        if (mat > 5.5)
        {
            col *= texture2D(atlas, (vec2(1425.0, 1.0) + surface.xy * vec2(606.0, 350.0)) / 2048.0).rgb;
            rough = 0.47;
            metal = 0.14;
        }

        float ao = baked.a * min(1.0, m.b * 2.3);
        vec3 base = col * col * (0.21 + 1.35 * m.b);
        vec2 bump = m.rg - vec2(0.502);
        float nl = max(dot(n, L), 0.0);
        float lit = nl > 0.0 ? visibility(n, nl) : 0.0;

        float pole = step(0.85, abs(n.y));
        vec3 T = normalize(cross(vec3(0.0, 1.0 - pole, -pole), n));
        n = normalize(n + 0.62 * (T * bump.x + cross(n, T) * bump.y));
        vec3 r = reflect(-v, n);
        vec3 halfway = normalize(v + L);
        float nv = clamp(dot(n, v), 0.001, 1.0);
        float nh = max(0.0, dot(n, halfway));

        vec3 f0 = mix(vec3(0.04), base, metal);
        vec3 F = f0 + (1.0 - f0) * pow(max(0.0, 1.0 - nv), 5.0);

        float a = rough * rough;
        float a2 = a * a;
        float b = nh * nh * (a2 - 1.0) + 1.0;
        float k = 0.125 * (rough + 1.0) * (rough + 1.0);
        float spec = a2 / (12.566 * b * b * mix(nv, 1.0, k) * mix(nl, 1.0, k) + 0.0001);

        vec3 diff = base * (1.0 - metal);
        vec3 ibl = env(r, rough);
        vec3 fill = baked.rgb * 4.0 * (0.87 + 0.34 * n.y);
        vec3 light = (diff + 0.37 * base) * fill + F * ibl * (1.0 - 0.54 * rough);
        light += lit * nl * vec3(1.94, 2.01, 2.12) * (0.39 * diff + spec * f0);

        if (abs(mat - 5.0) < 0.1 || metal > 0.88)
        {
            light += 0.105 * env(r, 0.12) + 0.5 * pow(nh, 96.0) * lit;
        }

        light *= ao;
        col = aces(light * (1.0 + selected * 0.45));

        if (tile)
        {
            #ifdef PLANAR
            vec2 uv = gl_FragCoord.xy / size + bump * vec2(0.009, 0.038);
            vec2 dy = vec2(0.0006, 0.005);
            vec3 ref = texture2D(reflection, uv).rgb * 0.5 + 0.25 * (
                texture2D(reflection, uv + dy).rgb + texture2D(reflection, uv - dy).rgb
            );
            col = mix(col, ref * (0.46 + 0.54 * ao), 0.24 + 0.32 * (1.0 - nv));

            #endif
        }

        col += selected * vec3(0.03, 0.09, 0.13);
        #endif
    }

    col += vec3(1.0, 0.53, 0.37) * blast * 1.1 / (0.56 + distance(P, vec3(5.1, 2.86, 1.42)) * 0.59);
    col = mix(col, vec3(0.032, 0.059, 0.14), smoothstep(12.0, 24.0, length(view)) * 0.37);
    #ifdef RETRO
    col = quantize(col);
    #endif
    gl_FragColor = vec4(mix(col, vec3(0.97, 0.99, 1.0), whiteout), mask);
}
`;

export const fullVertex = `
attribute vec2 point;
varying vec2 uv;

void main()
{
    uv = point * 0.5 + 0.5;
    gl_Position = vec4(point, 0.0, 1.0);
}
`;

export const blurFragment = `
precision highp float;
varying vec2 uv;
uniform vec2 dir;
uniform sampler2D image;
uniform float bright;

vec3 sampleLight(vec2 p)
{
    vec4 s = texture2D(image, p);
    return s.rgb * mix(1.0, s.a, bright);
}

void main()
{
    vec3 sum = sampleLight(uv) * 0.227;
    sum += 0.3162 * (sampleLight(uv + 1.385 * dir) + sampleLight(uv - 1.385 * dir));
    sum += 0.0703 * (sampleLight(uv + 3.231 * dir) + sampleLight(uv - 3.231 * dir));
    gl_FragColor = vec4(sum, 1.0);
}
`;

export const composeFragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D image, glare, wide;
uniform float whiteout;

void main()
{
    vec3 color = texture2D(image, uv).rgb + 0.48 * texture2D(glare, uv).rgb;

    #ifdef WIDE
    color += 0.30 * texture2D(wide, uv).rgb;

    #endif
    vec2 d = uv - 0.5;
    color *= 1.03 - 0.46 * dot(d, d);
    gl_FragColor = vec4(mix(color, vec3(0.97, 0.99, 1.0), whiteout), 1.0);
}
`;
