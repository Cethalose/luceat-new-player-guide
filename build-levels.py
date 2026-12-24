"""Run from the guide root with Python and lxml after editing progression tables."""
from pathlib import Path
import json
from lxml import html

def cells(row):
    return [' '.join(cell.text_content().split()) for cell in row.xpath('./th|./td')]

levels = {}
for page in sorted(Path('classes').glob('*.html')):
    if page.stem == 'quiet-graves':
        continue
    doc = html.parse(str(page), parser=html.HTMLParser(encoding='utf-8'))
    table, = doc.xpath('//table[.//th[contains(.,"Features gained")]]')
    rows = [cells(row) for row in table.xpath('.//tr')]
    assert [r[0] for r in rows[1:]] == list(map(str,range(1,21)))
    paths = {}
    for panel in doc.xpath('//*[@data-path]'):
        key = panel.get('data-path')
        name = doc.xpath('//*[@id=$id]', id=key)[0].text_content()
        paths[key] = [name, [cells(row) for row in panel.xpath('.//tr[@data-unlock]')]]
    levels[page.stem] = dict(rows=rows, paths=paths)
assert len(levels)==13 and sum(len(c['paths']) for c in levels.values())==118
Path('levels.js').write_text('const levelData = '+json.dumps(levels,ensure_ascii=False,indent=1)+';\n')
def document(file):
    return html.parse(file,parser=html.HTMLParser(encoding="utf-8"))

guide = document("index.html")
options = {key:[cell.text_content().strip() for cell in guide.xpath('//*[@id=$key]//tbody/tr/td[1]',key=key)] for key in ('ancestry','backgrounds')}
book = document("spells.html")
options['wizard'] = [[r.get('id')[7:],r[0].text.strip(),r[1].text.split(' · ')[0]] for r in book.xpath('//tr[starts-with(@id,"wizard-")]')]
assert len(options['wizard'])==100
with open('levels.js','a') as f:
    f.write("const buildOptions = "+json.dumps(options,ensure_ascii=False,indent=1)+";\n")
