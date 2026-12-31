export function retroSettings(preset)
{
    const shortEdge = { mobile: 288, balanced: 360, high: 480 }[preset.name];

    return {
        ...preset,
        retro: true,
        shortEdge,
        pixels: shortEdge * shortEdge * 2.25,
        shadow: 512,
        mirror: 0,
        bloom: 0,
        wide: false,
    };
}

export const retroVertex = `
uniform vec2 size;
varying vec3 affine;
varying vec3 tint;

void shadeVertex(vec3 p, vec3 n, vec2 uv)
{
    float w = gl_Position.w;
    vec2 grid = size * 0.5;
    vec2 screen = gl_Position.xy * grid / max(0.001, w);
    vec2 snap = floor(screen + 0.5) - screen;
    gl_Position.xy += snap * step(0.01, w) * w / grid;

    affine = vec3(uv, 1.0) * w;
    float key = max(0.0, dot(n, vec3(-0.36, 0.8, 0.48)));
    float rim = max(0.0, n.x * 0.81 - n.y * 0.3 + n.z * 0.4);
    float height = clamp(p.y / 5.8, 0.0, 1.0);
    tint = mix(vec3(0.43, 0.38, 0.66), vec3(0.52, 0.83, 1.03), height);
    tint += key * vec3(0.93, 0.92, 0.97) + rim * vec3(0.42, 0.14, 0.32);
}
`;

export const retroFragment = `
varying vec3 affine;
varying vec3 tint;

float threshold(vec2 cell)
{
    vec2 p = mod(cell, 2.0);
    return 2.0 * abs(p.x - p.y) + p.y;
}

vec3 quantize(vec3 rgb)
{
    vec2 cell = floor(gl_FragCoord.xy);
    float bias = (4.0 * threshold(cell) + threshold(floor(cell * 0.5)) + 0.5) / 16.0;
    return floor(clamp(rgb, 0.0, 1.0) * 31.0 + bias) / 31.0;
}
`;

export const retroMetal = `
    vec2 uv = affine.xy / max(affine.z, 0.001);
    vec2 st = abs(fract(uv * 0.5) * 2.0 - 1.0);
    vec2 tileOrigin = vec2(1542.0 + 256.0 * float(tile), 1798.0);
    vec2 coarse = floor(st * 120.0) / 120.0;
    vec4 paint = texture2D(atlas, (tileOrigin + 244.0 * coarse) / 2048.0);
    vec4 bounce = texture2D(atlas, mapping.zw);
    float nl = max(dot(n, L), 0.0);
    float shadow = visibility(n, nl);
    float glint = pow(max(0.0, dot(reflect(-v, n), L)), 12.0);
    float wear = clamp(0.6 + paint.b, 0.35, 1.35);
    vec3 shade = tint * (0.65 + 0.35 * shadow) + 0.43 * bounce.rgb;
    col *= mix(vec3(1.0), texture2D(atlas, (vec2(1425.0, 1.0)
        + clamp(surface.xy, 0.0, 1.0) * vec2(606.0, 350.0)) / 2048.0).rgb, step(5.5, mat));
    col = col * shade * wear * bounce.a;
    col += vec3(0.32, 0.51, 0.76) * floor(glint * 4.0) * 0.25 * shadow;
    col += vec3(0.02, 0.1, 0.15) * selected;
    col = mix(col * exposure, vec3(0.18, 0.15, 0.33), smoothstep(6.0, 17.0, length(view)) * 0.6);
`;
