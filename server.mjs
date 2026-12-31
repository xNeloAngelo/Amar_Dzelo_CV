import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createGzip, createBrotliCompress, constants } from 'node:zlib';
import { pipeline } from 'node:stream';

const root = resolve(dirname(fileURLToPath(import.meta.url)), 'dist');

export const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.pdf': 'application/pdf',
    '.woff2': 'font/woff2',
    '.glb': 'model/gltf-binary',
    '.ktx2': 'image/ktx2',
    '.wasm': 'application/wasm',
    '.hdr': 'image/vnd.radiance',
    '.exr': 'image/x-exr',
};

const compressible = new Set(['.js', '.css', '.html', '.svg', '.wasm', '.glb', '.hdr']);

export function cachePolicy(route)
{
    return /^\/assets\/[\w.-]+-[\w-]{8,}\.(?:js|css|png|webp|svg|woff2|glb|ktx2|wasm|hdr|exr)$/.test(
        route
    )
        ? 'public, max-age=31536000, immutable'
        : 'no-cache';
}

export function negotiate(value = '')
{
    const weights = new Map();

    for (const part of value.toLowerCase().split(','))
    {
        const [name, weight = '1'] = part.trim().split(/\s*;\s*q\s*=\s*/);

        weights.set(name, Number(weight));
    }

    const q = (name) => weights.get(name) ?? weights.get('*') ?? 0;

    if (q('br') > 0 && q('br') >= q('gzip'))
    {
        return 'br';
    }

    return q('gzip') > 0 ? 'gzip' : '';
}

export async function serve(req, res)
{
    const error = (code) =>
    {
        res.writeHead(code);
        res.end();
    };

    if (!['GET', 'HEAD'].includes(req.method))
    {
        return error(405);
    }

    let route;

    try
    {
        route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    }
    catch
    {
        return error(400);
    }

    if (route === '/health')
    {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });

        return res.end(req.method === 'HEAD' ? undefined : '{"ok":true}');
    }

    if (route === '/')
    {
        route = '/index.html';
    }

    const file = resolve(root, '.' + route);
    const ext = extname(file).toLowerCase();

    if (!file.startsWith(root + sep) || !types[ext])
    {
        return error(404);
    }

    const info = await stat(file).catch(() => null);

    if (!info?.isFile())
    {
        return error(404);
    }

    const etag = 'W/"' + info.size.toString(16) + '-' + info.mtimeMs.toString(16) + '"';

    const headers = {
        'Content-Type': types[ext],
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': cachePolicy(route),
        ETag: etag,
        'Last-Modified': info.mtime.toUTCString(),
    };

    const accepts = compressible.has(ext);

    if (accepts)
    {
        headers.Vary = 'Accept-Encoding';
    }

    const matches = req.headers?.['if-none-match']?.split(/\s*,\s*/);
    const since = Date.parse(req.headers?.['if-modified-since']);

    if (
        matches
            ? matches.includes(etag) || matches.includes('*')
            : Math.floor(info.mtimeMs / 1000) * 1000 <= since
    )
    {
        res.writeHead(304, headers);

        return res.end();
    }

    if (ext === '.mp3')
    {
        headers['Accept-Ranges'] = 'bytes';
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers?.range || '');

        if (req.method === 'GET' && range && (range[1] || range[2]))
        {
            const start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
            const last = info.size - 1;
            const end = range[1] && range[2] ? Math.min(last, Number(range[2])) : last;

            if (start > end)
            {
                res.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + info.size });
                return res.end();
            }

            headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + info.size;
            headers['Content-Length'] = end - start + 1;
            res.writeHead(206, headers);

            return pipeline(createReadStream(file, { start, end }), res, (err) =>
            {
                if (err)
                {
                    res.destroy();
                }
            });
        }
    }

    const encoding = accepts && negotiate(req.headers?.['accept-encoding']);
    let source = file;

    if (encoding)
    {
        headers['Content-Encoding'] = encoding;
        const packed = file + (encoding === 'br' ? '.br' : '.gz');
        const cached = await stat(packed).catch(() => null);

        if (cached?.isFile() && cached.mtimeMs >= info.mtimeMs)
        {
            source = packed;
            headers['Content-Length'] = cached.size;
        }
    }
    else
    {
        headers['Content-Length'] = info.size;
    }

    res.writeHead(200, headers);

    if (req.method === 'HEAD')
    {
        return res.end();
    }

    const streams = [createReadStream(source)];

    if (encoding && source === file)
    {
        streams.push(
            encoding === 'br'
                ? createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
                : createGzip()
        );
    }

    pipeline(...streams, res, (err) =>
    {
        if (err)
        {
            res.destroy();
        }
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
{
    const port = Number(process.env.PORT || 4173);

    createServer(serve).listen(port, process.env.HOST || '127.0.0.1', () =>
        console.log('CV Vault running at http://localhost:' + port + '/')
    );
}
