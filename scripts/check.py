"""Check the reading edition over a subpath, including offline and scriptless modes."""
import http.server, threading, os, json
from pathlib import Path
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
os.chdir(root)
files=[Path('index.html'), *sorted(Path('pages').glob('*.html'))]
pages={f.resolve():BeautifulSoup(f.read_text(),'lxml') for f in files}
for file,doc in pages.items():
    ids=[el['id'] for el in doc.select('[id]')]
    assert len(ids)==len(set(ids)),(file,'duplicate id')
    for a in doc.select('a[href],img[src],link[href],script[src]'):
        u=urlparse(a.get('href') or a['src'])
        if u.scheme:continue
        target=(file.parent/u.path).resolve() if u.path else file
        assert target.is_file(),(file,target)
        if u.fragment and target in pages:
            assert pages[target].find(id=u.fragment),(file,target,u.fragment)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *args,**kw:Quiet(*args,directory=root.parent,**kw))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{root.name}/'
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    c=b.new_context(reduced_motion='reduce')
    a=c.new_page()
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    a.goto(url)
    a.wait_for_function('navigator.serviceWorker.controller!=null')
    c.set_offline(True)
    for file in files:
        a.goto(url+str(file))
        a.evaluate('document.fonts.ready')
        assert a.locator('.reader-bar').count()==1,file
        if file.stem!='index':assert a.locator('body > .reader-turn').count()==1,file
        for width in (320,390,768,1025,1440):
            a.set_viewport_size(dict(width=width,height=844))
            a.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            assert a.evaluate("document.documentElement.scrollWidth<=innerWidth"),(file,width)
        if file.stem=='cross-reference':
            assert a.locator('.xref-entry').count()==len(json.load(open('data/cross-reference.json'))['entries'])
    a.goto(url)
    a.locator('#home-search-input').fill('damp cloth')
    a.locator('#home-search-results a').first.click()
    a.wait_for_url('**/pages/epilogue.html#*')
    a.wait_for_function("document.getElementById(location.hash.slice(1))?.innerText.includes('damp cloth')")
    nojs=b.new_page(java_script_enabled=False,viewport=dict(width=375,height=800))
    for file in files:
        nojs.goto(url+str(file))
        assert nojs.evaluate("""[...document.querySelectorAll('h1, .content-prose p')].every(el=>{
          while(el){if(getComputedStyle(el).opacity==='0')return false;el=el.parentElement}return true;})"""),file
    b.close()
server.shutdown()
assert not errors,errors
print(f'{len(files)} pages, five viewport widths, offline search and navigation, internal links and scriptless text passed.')
