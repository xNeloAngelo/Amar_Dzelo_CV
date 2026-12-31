from pathlib import Path
import json

from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas

root = Path(__file__).resolve().parent.parent
d = json.loads(
    (root / 'src/profile.json').read_text(encoding='utf-8'),
    object_hook=lambda obj: obj.get('en', obj),
)

fonts = Path('C:/Windows/Fonts')
if fonts.exists():
    regular, bold = fonts / 'segoeui.ttf', fonts / 'segoeuib.ttf'
else:
    fonts = Path('/usr/share/fonts/truetype/dejavu')
    regular, bold = fonts / 'DejaVuSans.ttf', fonts / 'DejaVuSans-Bold.ttf'

fm.registerFont(TTFont('S', str(regular)))
fm.registerFont(TTFont('B', str(bold)))

W, H = A4
c = canvas.Canvas(str(root / 'Amar-Dzelo-CV-generated.pdf'), pagesize=A4)
c.setTitle(d['name'] + ' | Software Developer')
c.setAuthor(d['name'])

blue = '#155fbd'
navy = '#0f2b50'
text = '#324c67'
muted = '#456584'

x0 = 34
x1 = W - x0

def label(x, y, s, size=10, font='S', color=text, align='left'):
    c.setFont(font, size)
    c.setFillColor(HexColor(color))
    (c.drawString if align == 'left' else c.drawRightString)(x, H - y, s)

def rule(x, y, width, col='#d4e4f3', stroke=0.75):
    c.setStrokeColor(HexColor(col))
    c.setLineWidth(stroke)
    c.line(x, H - y, x + width, H - y)

def para(x, y, w, s, size=9.2, line=12.5, font='S', color=text):
    for row in simpleSplit(s, font, size, w):
        label(x, y, row, size, font, color)
        y += line
    return y

def title(x, y, w, s):
    label(x, y, s.upper(), 10.4, 'B', blue)
    rule(x, y + 6, w)
    return y + 25

rule(0, 3, W, blue, 6)
label(x0, 56, d['name'], 32, 'B', navy)
label(x0, 80, d['role'], 12, 'S', blue)

for i, (s, url) in enumerate([
    (d['email'], 'mailto:' + d['email']),
    (d['phone'], 'tel:' + d['phone'].replace(' ', '')),
    ('linkedin.com/in/' + d['linkedin'], 'https://www.linkedin.com/in/' + d['linkedin'] + '/'),
    (d['location'], None),
]):
    y = 30 + i * 15.5
    label(x1, y, s, 9.5, 'S', blue if url else muted, 'right')
    if url:
        c.linkURL(url, (x1 - fm.stringWidth(s, 'S', 9.5), H - y - 3, x1, H - y + 10), relative=0)

rule(x0, 98, x1 - x0)
end = para(x0, 120, x1 - x0, d['intro'], 9.7, 13.5)

left = 328
rx = x0 + left + 26
right = x1 - rx

y = title(x0, end + 16, left, 'Experience')
job = d['experience'][0]
label(x0, y, job['title'], 11.2, 'B', navy)
label(x0 + left, y, job['date'], 9.2, 'S', blue, 'right')
label(x0, y + 14, job['employer'] + ' · ' + job['location'], 9.8, 'B', muted)
y += 32

for task in job['tasks']:
    label(x0, y, '•', 10, 'B', blue)
    y = para(x0 + 11, y, left - 11, task) + 3.5

y = title(x0, y + 12, left, 'Selected projects')
summaries = {
    'Zaharex': 'Refresh the brand and plan how customers move from the main website to the webshop.',
    'Poslovni.ba': 'Built reusable React sections that fetch articles and pages from the WordPress REST API.',
    'Wett-Bet': 'Redesigned the frontend, integrated vendor APIs and deployed the platform on Ubuntu with Nginx.',
    'Jezero Bistarac': 'Built interactive resort views in React and modelled the shoreline and facilities in Blender.',
    'SOMNO by Zaharex': 'Worked on the storefront, catalogue and admin tools. Tested checkout and payment flows.',
    'A.R.O.A.': 'Built an Android app to send orders to the kitchen and synchronize updates with Firebase.',
    'Divalić': 'Maintain the furniture catalogue and create 3D product models and campaign graphics.',
}

for project in d['projects']:
    name = project['title']
    label(x0, y, name, 10.4, 'B', navy)
    label(x0 + left, y, project.get('date', ''), 8.65, 'S', blue, 'right')
    y = para(x0, y + 14, left, summaries.get(name, project['detail'])) + 10

a = title(rx, end + 16, right, 'Technical skills')

for group in d['skills']:
    tag, desc = (group['name'], ', '.join(group['tools']))
    label(rx, a, tag, 10, 'B', navy)
    a = para(rx, a + 14, right, desc) + 9

a = title(rx, a + 7, right, 'Education')

for e in d['education']:
    label(rx, a, e['date'], 9.2, 'S', blue)
    a = para(rx, a + 14, right, e['subject'], 10, 13, 'B', navy) + 2
    a = para(rx, a, right, e['school'], 9.1, 12)
    if 'graduation' in e:
        a = para(rx, a + 4, right, ' '.join(filter(None, [e['graduation'], e.get('thesis')])), 8.9, 12)
    a += 12

print('Column ends', y, a, 'of', H)
assert max(a, y) < H - 8

c.setStrokeColor(HexColor('#d4e4f3'))
c.line(rx - 13, H - end - 6, rx - 13, H - max(y, a) + 16)

c.showPage()
c.save()
