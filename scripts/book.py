"""Build the reflowable EPUB from web chapters. Requires BeautifulSoup, lxml and ImageMagick."""
from pathlib import Path
from bs4 import BeautifulSoup, Comment
from html import escape as esc
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from subprocess import check_output
from lxml import etree as ET
import json,re,os
os.chdir(Path(__file__).resolve().parents[1])
root=Path('epub-build')
book=root/'OEBPS'
out=book/'xhtml'
names=['prima-materia','four-elements','sulphur-mercury-salt','seven-metals','nigredo','albedo','citrinitas','rubedo','philosophers-stone','opus-magnum','jung','sophia','epilogue','bibliography','cross-reference']
paths={k: ('ch%02d-'%i+k) for i,k in enumerate(names,1)}
paths['index']='preface'
for old in out.glob('ch*.xhtml'):
    if old.stem not in paths.values():old.unlink()
def soup(t):return BeautifulSoup(t,'lxml')
def page(name,title,body,kind='chapter'):
    text=f'''<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en-GB">
<head><title>{esc(title)}</title><link rel="stylesheet" href="../css/ebook.css" type="text/css"/></head>
<body><section epub:type="{kind}">
{body}
</section></body></html>
'''
    ET.fromstring(text.encode())
    (out/(name+'.xhtml')).write_text(text)
def fragment(x):
    return x.decode_contents(formatter='minimal')
def index():
    entries=json.load(open('data/cross-reference.json'))['entries']
    text='<h1>Cross-reference index</h1><p>Follow a term to its chapter. Correspondences are offered for study and reflection.</p>'
    for e in entries:
        file=paths[Path(e['page']).stem]
        text+=f'<h2><a href="{file}.xhtml">{esc(e["alchemical_term"])}</a></h2><div class="index-row">'
        for key,title in [('theological_correlates','Theology'),('scripture','Scripture'),('jungian','Psychology')]:
            text+=f'<p><strong>{title}</strong> · '+esc(' · '.join(e[key]))+'</p>'
        text+='</div>\n'
    return text
titles={}
for name,dst in paths.items():
    doc=soup(Path('index.html' if name=='index' else f'pages/{name}.html').read_text())
    body=doc.body
    titles[dst]=doc.h1.get_text(' ',strip=True)
    if name=='cross-reference':
        page(dst,titles[dst],index())
        continue
    if name=='index':
        body=soup('<h1>Preface</h1>'+str(doc.select_one('#introduction'))+str(doc.select_one('[aria-labelledby="lenses-title"]'))).body
    for el in body.select('nav,footer,script,style,.skip-link,.stage-indicator,button,.transition-panel,.divider,svg,.wheel-invitation,.wheel-info__prompt,.wheel-hint,.scroll-to-top,[aria-labelledby="hub-title"],.hero__scroll-hint,[aria-hidden="true"]'):
        el.decompose()
    for c in body.find_all(string=lambda t:isinstance(t,Comment)): c.extract()
    for el in body.select('main,header'):el.name='div'
    for el in body.select('section'):
        if not el.find(['h1','h2','h3']):el.name='div'
    for el in body.select('img'):
        path=Path(el.get('data-full',el['src']))
        el['src']='../images/diagrams/'+path.stem+'.png'
        el['class']=['chapter-plate']
    for el in body.select('a[href]'):
        url=el['href']
        if url.startswith(('https:','http:','#','mailto:')):continue
        path,sep,anchor=url.partition('#')
        if Path(path).stem in paths:el['href']=paths[Path(path).stem]+'.xhtml'+sep+anchor
        else:el.unwrap()
    for el in body.select('table'):
        rows=el.find_all('tr')
        headers=[h.get_text(' ',strip=True) for h in rows[0].find_all(['td','th'])]
        block=doc.new_tag('div')
        if el.caption:block.append(el.caption)
        for row in rows[1:]:
            cells=row.find_all(['td','th'])
            if not cells:continue
            h=doc.new_tag('h3');h.extend(list(cells[0].contents));block.append(h)
            for j,cell in enumerate(cells[1:],1):
                item=doc.new_tag('div',attrs={'class':'index-row'})
                if j<len(headers):
                    strong=doc.new_tag('strong');strong.string=headers[j]+' · ';item.append(strong)
                item.extend(list(cell.contents));block.append(item)
        el.replace_with(block)
    for el in body.find_all():
        for attr in list(el.attrs):
            if attr not in ('id','class','src','alt','href','lang','title','start'):del el[attr]
    for el in reversed(body.select('div,section,p')):
        if not el.get_text(strip=True) and not el.find('img') and not el.get('id'):el.decompose()
    text=fragment(body)
    page(dst,titles[dst],text,'preface' if name=='index' else 'epilogue' if name=='epilogue' else 'chapter')
# Keep original imprint, artwork, frontispiece, part dividers and identifier.
ded=out/'dedication.xhtml'
ded.write_text(re.sub(r'    <hr class="ornamental"/>.*?</blockquote>','',ded.read_text(),flags=re.S))
page('licences','Font licences','<h1>Font licences</h1>'+''.join('<p>'+esc(license.read_text().splitlines()[0])+'</p>' for license in sorted(Path('assets/fonts').glob('*-OFL.txt')) if not license.name.startswith('noto'))+''.join('<p>'+esc(p)+'</p>' for p in Path('assets/fonts/cinzel-OFL.txt').read_text().split('\n\n')[1:]))
order=['cover','titlepage','copyright','dedication','preface','toc','part-1-foundations',*list(paths.values())[:4],'part-2-great-work',*list(paths.values())[4:8],'part-3-synthesis',*list(paths.values())[8:10],'part-4-reference',*list(paths.values())[10:-1],'licences']
titles.update(dict(zip(order[:6],['Cover','Title page','Copyright','Dedication','Preface','Contents'])))
titles.update({'part-1-foundations':'I · Foundations','part-2-great-work':'II · The Great Work','part-3-synthesis':'III · Synthesis','part-4-reference':'IV · Depth and reference','licences':'Font licences','ch12-sophia':'Sophia · Wisdom at the Table','ch13-epilogue':'Epilogue · The Multiplication of Gold'})
def contents(prefix):
    return '<h1>Contents</h1><ol>\n'+''.join(f'<li><a href="{prefix}{key}.xhtml">{esc(titles[key])}</a></li>\n' for key in order)+'</ol>'
page('toc','Contents',contents(''),'toc')
(book/'nav.xhtml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en-GB">
<head><title>Contents</title></head><body><nav epub:type="toc">'''+contents('xhtml/')+'</nav></body></html>')
ncx=book/'toc.ncx'
ncx.write_text(ncx.read_text().split('<navMap>')[0].replace('name="dtb:depth"      content="2"','name="dtb:depth"      content="1"')+'<navMap>\n'+''.join(f'<navPoint id="p{i}" playOrder="{i}"><navLabel><text>{esc(titles[key])}</text></navLabel><content src="xhtml/{key}.xhtml"/></navPoint>\n' for i,key in enumerate(order,1))+'</navMap></ncx>')
opf=book/'content.opf'
meta=opf.read_text().split('<manifest>')[0]
meta=re.sub('modified">[^<]+','modified">2026-12-28T23:00:00Z',meta)
manifest={'nav':('nav.xhtml','application/xhtml+xml',' properties="nav"'),'ncx':('toc.ncx','application/x-dtbncx+xml',''),'style':('css/ebook.css','text/css',''),'cover-image':('images/cover.jpg','image/jpeg','')}
for key in order:manifest[key]=(f'xhtml/{key}.xhtml','application/xhtml+xml','')
for f in sorted((book/'fonts').glob('*.ttf')):manifest[f.stem]=('fonts/'+f.name,'font/ttf','')
text=''.join((out/(key+'.xhtml')).read_text() for key in order)
for img in sorted(set(re.findall(r'\.\./images/diagrams/([\w-]+)\.png',text))):
    manifest['img-'+img]=('images/diagrams/'+img+'.png','image/png','')
opf.write_text(meta+'<manifest>\n'+''.join(f'<item id="{i}" href="{path}" media-type="{kind}"{prop}/>\n' for i,(path,kind,prop) in manifest.items())+'</manifest>\n<spine toc="ncx">\n'+''.join(f'<itemref idref="{key}"/>\n' for key in order)+'</spine>\n</package>')
def add(path,data):
    info=ZipInfo(path,(2026,12,28,23,0,0))
    if path!='mimetype':info.compress_type=ZIP_DEFLATED
    z.writestr(info,data)
with ZipFile('aurum-cordis.epub','w') as z:
    add('mimetype',b'application/epub+zip')
    add('META-INF/container.xml',(root/'META-INF/container.xml').read_bytes())
    for path in ['content.opf']+[v[0] for v in manifest.values()]:
        src=book/path
        if path.endswith(('.png','.jpg')):
            data=check_output(['convert',str(src),'-resize','1050x1600>' if path.endswith('jpg') else '680x740>','-background','#fffaf0','-alpha','remove','-strip','-quality','76','jpeg:-'])
            path=path.replace('.png','.jpg')
        else:
            data=src.read_bytes().replace(b'.png',b'.jpg').replace(b'image/png',b'image/jpeg') if path.endswith(('.xhtml','.opf')) else src.read_bytes()
        add('OEBPS/'+path,data)
