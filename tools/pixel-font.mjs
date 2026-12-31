import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./ ?';

const upper = [
    '0e11111f111111',
    '1e11111e11111e',
    '0f10101010100f',
    '1e11111111111e',
    '1f10101e10101f',
    '1f10101e101010',
    '0f10101711110f',
    '1111111f111111',
    '0e04040404040e',
    '0702020212120c',
    '11121418141211',
    '1010101010101f',
    '111b1515111111',
    '11191515131111',
    '0e11111111110e',
    '1e11111e101010',
    '0e11111115120d',
    '1e11111e141211',
    '0f10100e01011e',
    '1f040404040404',
    '1111111111110e',
    '11111111110a04',
    '11111115151b11',
    '11110a040a1111',
    '11110a04040404',
    '1f01020408101f',
    '0e11131519110e',
    '040c040404040e',
    '1e01010e10101f',
    '1e01010e01011e',
    '02060a121f0202',
    '1f10101e01011e',
    '0e10101e11110e',
    '1f010204080808',
    '0e11110e11110e',
    '0e11110f01010e',
    '0000001f000000',
    '00000000000606',
    '01010204081010',
    '00000000000000',
    '0e110102040004',
];

const lower = [
    '00000e011f110f',
    '1010161911111e',
    '00000f1010100f',
    '01010d1311110f',
    '00000e111f100e',
    '0609081c080808',
    '00000f1111110f010e',
    '10101619111111',
    '04000c0404040e',
    '02000602020202120c',
    '10101214181412',
    '0c04040404040e',
    '00001a15151515',
    '00001619111111',
    '00000e1111110e',
    '00001e1111111e1010',
    '00000f1111110f0101',
    '00001619101010',
    '00000f100e011e',
    '08081e08080906',
    '0000111111130d',
    '00001111110a04',
    '0000111115150a',
    '0000110a040a11',
    '0000111111130d010e',
    '00001f0204081f',
];

const data = Object.fromEntries(
    [...(chars + 'abcdefghijklmnopqrstuvwxyz')].map((ch, i) => [ch, [...upper, ...lower][i]])
);

Object.assign(data, {
    '!': '04040404040004',
    '"': '0a0a0000000000',
    '#': '0a0a1f0a1f0a0a',
    $: '040f140e051e04',
    '%': '19190204081313',
    '&': '0c12140815120d',
    "'": '04040000000000',
    '(': '02040808080402',
    ')': '08040202020408',
    '*': '00150e1f0e1500',
    '+': '0004041f040400',
    ',': '0000000000060604',
    ':': '00060000060000',
    ';': '00060000060604',
    '<': '01020408040201',
    '=': '00001f001f0000',
    '>': '10080402040810',
    '@': '0e11171517100e',
    '[': '0e08080808080e',
    ']': '0e02020202020e',
    '\\': '10100804020101',
    '^': '040a1100000000',
    _: '0000000000001f',
    '`': '08040000000000',
    '{': '03040408040403',
    '}': '18040402040418',
    '|': '04040404040404',
    '~': '00000815020000',
    ß: '0c121214121216',
    ẞ: '1e111214121116',
    Đ: '0e09091d09090e',
    đ: '0207020e12120e',
    '·': '00000004000000',
    '•': '00000e0e0e0000',
    '–': '0000001f000000',
    '—': '0000001f000000',
    '’': '06060400000000',
    '‘': '02060600000000',
    '“': '050a0a00000000',
    '”': '0a0a1400000000',
    '‹': '00020408040200',
    '›': '00080402040800',
    '▾': '0000001f0e0400',
    '×': '00110a040a1100',
    '◀': '0103070f070301',
    '▶': '10181c1e1c1810',
    '▲': '0000040e1f0000',
    '▼': '00001f0e040000',
    '★': '00041f0e0a0000',
    '…': '00000000000015',
    ' ': '00000000000000',
});

for (const ch of 'äöüÄÖÜčćšžČĆŠŽ')
{
    const [base, accent] = ch.normalize('NFD');
    const mark = accent === '\u0308' ? '0a00' : accent === '\u0301' ? '0204' : '0a04';

    const body = base === base.toUpperCase() ? data[base] : data[base].slice(4);

    data[ch] = mark + '00' + body;
}

const cat = (...a) => Buffer.concat(a);

const u16 = (...a) =>
{
    const b = Buffer.alloc(a.length * 2);

    a.forEach((v, i) => b.writeUInt16BE(v & 65535, i * 2));

    return b;
};

const u32 = (...a) =>
{
    const b = Buffer.alloc(a.length * 4);

    a.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4));

    return b;
};

const pad = (b) => cat(b, Buffer.alloc(-b.length & 3));

function checksum(b)
{
    let sum = 0;

    for (let i = 0; i < b.length; i += 4)
    {
        sum += b.readUInt32BE(i);
    }

    return sum >>> 0;
}

function glyph(ch)
{
    const rows = data[ch].match(/../g).map((hex) => parseInt(hex, 16));
    const top = 'ÄÖÜČĆŠŽäöüčćšž'.includes(ch) ? rows.length : 7;
    const bits = rows.map((n) => n.toString(2).padStart(5, '0'));
    const runs = bits.flatMap((row, i) =>
        [...row.matchAll(/1+/g)].map((m) => [m.index, top - i, m[0].length])
    );

    if (!runs.length)
    {
        return { width: 350, b: Buffer.alloc(0) };
    }

    const left = Math.min(...runs.map((r) => r[0]));
    const right = Math.max(...runs.map(([x, , w]) => x + w));
    const points = [];

    for (const [col, y, w] of runs)
    {
        const x = col - left;

        points.push([x, y - 1], [x, y], [x + w, y], [x + w, y - 1]);
    }

    const delta = (k) => u16(...points.map((p, i) => (p[k] - (points[i - 1]?.[k] || 0)) * 100));
    const ys = points.map((p) => p[1] * 100);

    const b = cat(
        u16(runs.length, 0, Math.min(...ys), (right - left) * 100, Math.max(...ys)),
        u16(...runs.map((_, i) => 4 * i + 3), 0),
        Buffer.alloc(points.length, 1),
        delta(0),
        delta(1)
    );

    return { width: (right - left + 1) * 100, b: pad(b) };
}

const codes = Object.keys(data)
    .map((k) => k.codePointAt(0))
    .sort((a, b) => a - b);
const glyphs = ['?', ...codes.map((n) => String.fromCodePoint(n))].map(glyph);
const offsets = [0];

for (const { b } of glyphs)
{
    offsets.push(offsets.at(-1) + b.length);
}

const tables = {};

tables.glyf = cat(...glyphs.map((g) => g.b));
tables.loca = u32(...offsets);
tables.hmtx = u16(...glyphs.flatMap((g) => [g.width, 0]));

tables.head = cat(
    u32(65536, 65536, 0, 0x5f0f3cf5),
    u16(3, 1000),
    u32(0, 3800000000, 0, 3800000000),
    u16(0, -200, 500, 1000, 0, 8, 2, 1, 0)
);

tables.hhea = cat(
    u32(65536),
    u16(900, -200, 0, 600, 0, 100, 500, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)
);

tables.maxp = cat(u32(65536), u16(glyphs.length, 128, 32, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0));
tables.post = cat(u32(0x30000, 0), u16(-150, 70), u32(0, 0, 0, 0, 0));

tables['OS/2'] = cat(
    u16(4, 530, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 70, 300, 0),
    Buffer.alloc(10),
    u32(7, 0, 0, 0),
    Buffer.from('ADZ '),
    u16(64, 32, codes.at(-1), 900, -200, 0, 1000, 200),
    u32(3, 0),
    u16(500, 700, 0, 32, 1)
);

const ends = [...codes, 65535];
const n = ends.length;
const p = 2 ** Math.floor(Math.log2(n));

tables.cmap = cat(
    u16(0, 1, 3, 1),
    u32(12),
    u16(4, 16 + 8 * n, 0, 2 * n, 2 * p, Math.log2(p), 2 * n - 2 * p),
    u16(...ends, 0, ...ends, ...codes.map((v, i) => i + 1 - v), 1),
    Buffer.alloc(2 * n)
);

const names = [
    'CV Vault',
    'Vault Pixel',
    'Regular',
    'Vault Pixel 1',
    'Vault Pixel Regular',
    'Version 1.0',
    'VaultPixel-Regular',
];

const records = [];
const strings = [];
let pos = 0;

for (const [i, value] of names.entries())
{
    const buf = Buffer.from(value, 'utf16le').swap16();

    records.push(u16(3, 1, 1033, i, buf.length, pos));
    strings.push(buf);
    pos += buf.length;
}

tables.name = cat(u16(0, names.length, 6 + names.length * 12), ...records, ...strings);
const keys = Object.keys(tables).sort();
const count = keys.length;
const sfnt = [u32(65536), u16(count, 128, 3, 16 * count - 128)];
let total = 12 + count * 16;

for (const k of keys)
{
    const b = tables[k];

    sfnt.push(Buffer.from(k), u32(checksum(pad(b)), total, b.length));
    total += pad(b).length;
}

const adjustment = 0xb1b0afba - checksum(cat(...sfnt, ...keys.map((k) => pad(tables[k]))));
let offset = 44 + 20 * count;
const directory = [];
const body = [];

for (const k of keys)
{
    const b = tables[k];
    const sum = checksum(pad(b));

    if (k === 'head')
    {
        b.writeUInt32BE(adjustment >>> 0, 8);
    }

    const packed = deflateSync(b, { level: 9 });
    const result = packed.length < b.length ? packed : b;

    directory.push(Buffer.from(k), u32(offset, result.length, b.length, sum));
    body.push(pad(result));
    offset += pad(result).length;
}

const file = cat(
    Buffer.from('wOFF'),
    u32(65536, offset),
    u16(count, 0),
    u32(total),
    u16(1, 0),
    u32(0, 0, 0, 0, 0),
    ...directory,
    ...body
);

writeFileSync(new URL('../src/vault.woff', import.meta.url), file);
