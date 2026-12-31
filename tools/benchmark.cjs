const { chromium } = require('playwright-core');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

if (!process.argv[2])
{
    throw Error('Usage: node tools/benchmark.cjs path/to/baseline.html');
}

(async () =>
{
    const browser = await chromium.launch({
        executablePath:
            process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    });

    try
    {
        const results = [];

        console.log('Chrome', browser.version());

        for (const quality of ['balanced', 'mobile', 'high'])
        {
            for (const which of ['before', 'after', 'after', 'before'])
            {
                const page = await browser.newPage({
                    viewport: { width: 800, height: 500 },
                    deviceScaleFactor: 1,
                    reducedMotion: 'no-preference',
                });

                page.on('pageerror', (e) => console.error(e));

                await page.addInitScript(() =>
                {
                    const orig = WebGLRenderingContext.prototype.drawArrays;

                    window.calls = 0;
                    window.tris = 0;

                    WebGLRenderingContext.prototype.drawArrays = function (mode, start, count)
                    {
                        window.calls++;
                        window.tris += count / 3;

                        return orig.call(this, mode, start, count);
                    };
                });

                const file = path.resolve(which === 'before' ? process.argv[2] : 'control_room.html');

                await page.goto(pathToFileURL(file).href + '?quality=' + quality);
                await page.waitForFunction(() => window.calls > 0);
                await page.waitForTimeout(500);

                const b = await page.evaluate(async () =>
                {
                    const canvas = document.querySelector('.world');
                    const frame = () => new Promise((r) => requestAnimationFrame(r));
                    let times = [];
                    let draws = [];
                    let triangles = [];
                    const gl = canvas.getContext('webgl');
                    const ext = gl.getExtension('WEBGL_debug_renderer_info');
                    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';

                    for (let i = 0; i <= 60; i++)
                    {
                        window.calls = window.tris = 0;

                        canvas.dispatchEvent(
                            new PointerEvent('pointermove', {
                                pointerType: 'mouse',
                                clientX: 400 + 320 * Math.cos((i * Math.PI) / 12),
                                clientY: 250 + 180 * Math.sin((i * Math.PI) / 12),
                            })
                        );

                        const time = await frame();

                        if (i >= 12)
                        {
                            times.push(time);
                            draws.push(window.calls);
                            triangles.push(window.tris);
                        }
                    }

                    let dt = times
                        .slice(1)
                        .map((v, i) => v - times[i])
                        .sort((a, b) => a - b);

                    const ms = (times.at(-1) - times[0]) / (times.length - 1);

                    return {
                        gpu,
                        dimensions: [canvas.width, canvas.height],
                        fps: +(1000 / ms).toFixed(2),
                        ms: +ms.toFixed(2),
                        p95: +dt[Math.ceil(0.95 * dt.length) - 1].toFixed(2),
                        draws: [...new Set(draws)],
                        triangles: [...new Set(triangles)],
                        dt,
                    };
                });

                const result = { which, quality, ...b };

                console.log(JSON.stringify({ ...result, dt: undefined }));
                results.push(result);
                fs.writeFileSync('vault-benchmark.json', JSON.stringify(results, null, 2));
                await page.close();
            }
        }
    }
    finally
    {
        await browser.close();
    }
})().catch((e) =>
{
    console.error(e);
    process.exitCode = 1;
});
