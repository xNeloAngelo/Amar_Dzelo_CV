import { strings } from '../locale.js';
import { sectionIcons } from '../bitmaps.js';
import { accents, pixelArt } from './displayArt.js';

const rects = {
    title: [0, 0, 1412, 352],
    projects: [0, 372, 656, 358],
    experience: [682, 372, 656, 358],
    skills: [1364, 372, 656, 358],
    about: [0, 746, 560, 390],
    contact: [580, 746, 612, 390],
    arcade: [1210, 746, 602, 410],
    recruit: [750, 1180, 856, 158],
    marquee: [750, 1356, 856, 164],
    plate: [750, 1540, 742, 95],
    door: [750, 1660, 742, 99],
    caution: [750, 1790, 742, 108],
    vent: [750, 1920, 738, 108],
};

const keys = ['projects', 'experience', 'skills', 'about', 'contact'];

keys.forEach((id, i) => (rects[id + 'Tab'] = [0, 1175 + 136 * i, 700, 122]));

export const atlas = Object.fromEntries(
    Object.entries(rects).map(([key, [x, y, w, h]]) => [
        key,
        [(x + 1) / 2048, (y + 1) / 2048, (x + w - 1) / 2048, (y + h - 1) / 2048],
    ])
);

const cyan = '#63f7ff';
const ice = '#f4ffff';
const mint = '#60ffbe';
const pink = '#ff6ec3';
const gold = '#ffdb56';
const shadow = '#243787';

export function paint(canvas, done = [], lang = 'en', folders = 6, name = 'Amar Dželo', years = [])
{
    const upper = (key) => strings[lang][key].toUpperCase();

    if (canvas.width !== 2048 || canvas.height !== 2048)
    {
        canvas.width = canvas.height = 2048;
    }

    const c = canvas.getContext('2d');
    const art = pixelArt(c);
    const { rect, sprite } = art;

    rect(0, 0, 2048, 2048, '#04091a');

    function section(id, background, draw)
    {
        const [x, y, width, height] = rects[id];

        c.save();
        c.translate(x, y);
        c.beginPath();
        c.rect(0, 0, width, height);
        c.clip();
        rect(0, 0, width, height, background);
        draw(width, height);
        c.restore();
    }

    function label(value, x, y, size, width, color = ice, shade = shadow, align = 'center')
    {
        const offset = Math.round(size * 0.07);
        const baseline = Math.round(y + size * 0.35);

        c.font = size + 'px VaultPixel, monospace';
        c.letterSpacing = Math.round(size * 0.045) + 'px';
        c.textAlign = align;
        c.textBaseline = 'alphabetic';
        c.lineJoin = 'miter';
        c.lineWidth = Math.max(1, Math.round(size * 0.03));
        c.shadowColor = shade;
        c.shadowOffsetX = offset;
        c.shadowOffsetY = offset;
        c.fillStyle = color;
        c.fillText(value, x, baseline, width);
        c.shadowColor = 'transparent';
        c.strokeStyle = color;
        c.strokeText(value, x, baseline, width);
    }

    function corners(w, h, color)
    {
        for (const x of [12, w - 20])
        {
            for (const y of [12, h - 20])
            {
                rect(x, y, x === 12 ? 42 : -34, 8, color);
                rect(x, y, 8, y === 12 ? 34 : -26, color);
            }
        }
    }

    section('title', '#07112e', (w, h) =>
    {
        corners(w, h, cyan);
        label(name, w / 2, 121, 150, 842, ice, '#3559bf');
        label('CURRICULUM VITAE', w / 2, 262, 70, 748, cyan, '#194982');

        for (const side of [-1, 1])
        {
            sprite('spark', w / 2 + side * 578, 115, 15, cyan);
            sprite('spark', w / 2 + side * 512, 67, 6, pink);

            for (let i = 0; i < 3; i++)
            {
                rect(w / 2 + side * (402 + i * 60), 256, 45 * side, 12, [pink, '#934fbb', shadow][i]);
            }
        }
    });

    keys.forEach((key, index) =>
    {
        section(key + 'Tab', '#0b1534', (w, h) =>
        {
            const complete = done.includes(key);
            const accent = complete ? mint : accents[index];

            rect(0, 0, 13, h, accent);
            rect(13, 0, 125, h, '#192450');
            rect(0, h - 8, w, 8, '#263565');
            sprite(sectionIcons[key], 75, 60, 6, accent);
            label(upper(key), 158, 60, 69, 452, ice, shadow, 'left');
            sprite(complete ? 'check' : 'right', 651, 60, 5, accent);
        });
    });

    const monitors = [
        ['projects', 'projects', () => art.folders(folders)],
        ['experience', 'timeline', () => art.timeline(years, label)],
        ['skills', 'tree', art.skillTree],
    ];

    monitors.forEach(([id, title, graphic], index) =>
    {
        section(id, ['#081630', '#250c31', '#061e25'][index], (w, h) =>
        {
            const accent = accents[index];
            const heading = upper(title);

            corners(w, h, accent);
            label(heading, w / 2, 63, heading.length > 11 ? 68 : 80, 560);
            graphic();

            if (done.includes(id))
            {
                label(upper('unlocked'), w / 2, 332, 33, 435, mint);
            }
        });
    });

    section('contact', '#071434', (w, h) =>
    {
        corners(w, h, gold);
        art.contact();
        label(upper('contact'), w / 2, 311, 84, 511);
    });

    section('about', '#170e33', (w, h) =>
    {
        corners(w, h, accents[3]);
        sprite('spark', 113, 99, 14, pink);
        sprite('spark', 443, 191, 11, gold);
        label('?', w / 2, 140, 274, 225, cyan, '#6442ce');
        label(upper('about'), w / 2, 315, 80, 472);
    });

    section('arcade', '#0a0c28', (w, h) =>
    {
        corners(w, h, gold);
        art.arcade();
        label(upper('free'), w / 2, 292, 72, 516);
        label(upper('start'), w / 2, 363, 40, 466, pink);
    });

    section('marquee', '#49112c', (w, h) =>
    {
        for (const x of [48, w - 48])
        {
            sprite('star', x, h / 2, 5, gold);
        }

        label(upper('arcade'), w / 2, 76, 129, 656, gold, '#db4828');
    });

    section('recruit', '#370e26', (w, h) =>
    {
        corners(w, h, '#ff4d77');
        label(upper('recruiter'), w / 2, 76, 98, 784, '#fff5ec', '#bd234b');
    });

    section('door', '#170e30', (w, h) =>
    {
        const complete = done.length === keys.length;

        sprite(complete ? 'check' : 'lock', 87, h / 2, 5, complete ? mint : pink);
        label(done.length + ' ' + upper('of') + ' 5', 353, 47, 90, 398, complete ? mint : ice);

        for (let i = 0; i < keys.length; i++)
        {
            rect(581 + i * 25, 27, 17, 44, i < done.length ? mint : '#63588e');
        }
    });

    section('plate', '#152341', (w, h) =>
    {
        label('AD / ' + upper('systems'), w / 2, 46, 58, 640, '#c2e0ff');

        for (const x of [26, w - 36])
        {
            rect(x, 34, 10, 26, '#6784ac');
        }
    });

    section('caution', '#ffb443', (w, h) =>
    {
        for (let y = 0; y < h; y += 12)
        {
            for (let x = 0; x < w + 108; x += 96)
            {
                rect(x - y, y, 48, 12, '#121632');
            }
        }
    });

    section('vent', '#44567b', (w, h) =>
    {
        for (let y = 5; y < h; y += 22)
        {
            for (let x = 4; x < w; x += 23)
            {
                rect(x, y, 15, 15, '#020615');
                rect(x, y + 15, 15, 3, '#92a7c7');
            }
        }
    });

    return canvas;
}
