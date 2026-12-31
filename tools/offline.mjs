import { cvFiles } from '../src/cvFiles.js';
import { tracks } from '../src/audio.js';
import { readFileSync, writeFileSync } from 'node:fs';

const content = (path) => readFileSync('dist/' + path, 'utf8');
const data = (name, mime) =>
    'data:' + mime + ';base64,' + readFileSync('dist/' + name).toString('base64');
let html = content('index.html');
const jsPath = html.match(/src="\.?\/(assets\/[^"]+\.js)"/)[1];
const cssPath = html.match(/href="\.?\/(assets\/[^"]+\.css)"/)[1];
const css = content(cssPath);

if (!html.includes('./nelo-icon.svg'))
{
    throw Error('Missing offline asset');
}

let script = content(jsPath)
    .replaceAll('</script', '<\\/script');

for (const file of Object.values(cvFiles))
{
    if (!script.includes(file))
    {
        throw new Error('Missing CV reference ' + file);
    }

    script = script.replaceAll(file, data(file, 'application/pdf'));
}

for (const track of Object.values(tracks))
{
    if (!script.includes(track))
    {
        throw new Error('Missing audio reference ' + track);
    }

    script = script.replaceAll(track, data(track, 'audio/mpeg'));
}

html = html
    .replace('./nelo-icon.svg', data('nelo-icon.svg', 'image/svg+xml'))
    .replace(/<script type="module".*?<\/script>/, '')
    .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
    .replace('</body>', () => '<script type="module">' + script + '</script></body>');

if (/<(?:script|link)\b[^>]*(?:src|href)="\.?\/assets\//.test(html))
{
    throw new Error('Offline bundle has external dependencies');
}

writeFileSync(process.argv[2] || 'control_room.html', html);
