import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 4300), functools.partial(Quiet, directory='dist'))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = 'http://localhost:4300/'
AXE = os.environ.get('AXE', 'node_modules/axe-core/axe.min.js')
TILE = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpjWAAAAABJRU5ErkJggg==')
N, elements = 61, []
for y in range(N):
    for x in range(N):
        elements.append({'type': 'node', 'id': y * N + x + 1, 'lat': 43.657 + (y - 30) * 0.0007, 'lon': 7.122 + (x - 30) * 0.001})
for i in range(N):
    for ids in ([i * N + x + 1 for x in range(N)], [y * N + i + 1 for y in range(N)]):
        elements.append({'type': 'way', 'id': len(elements) + 100000, 'nodes': ids, 'tags': {'highway': 'residential'}})
fail = {'roads': False}
def route(r):
    u = r.request.url
    if u.startswith(BASE): return r.continue_()
    cors = {'Access-Control-Allow-Origin': '*'}
    if 'interpreter' in u:
        return r.fulfill(status=502, headers=cors) if fail['roads'] else r.fulfill(json={'elements': elements}, headers=cors)
    if 'v1/forecast' in u: return r.fulfill(json={'current': {'temperature_2m': 12, 'wind_speed_10m': 9, 'precipitation': 0}}, headers=cors)
    if 'open-meteo' in u: return r.fulfill(json={'elevation': [10 + i % 5 for i in range(100)]}, headers=cors)
    if 'nominatim' in u: return r.fulfill(json=[{'lat': '43.657', 'lon': '7.122'}], headers=cors)
    if 'tile.openstreetmap' in u: return r.fulfill(body=TILE, content_type='image/png')
    r.abort()

results, errors = [], []
def check(name, ok, detail=''):
    results.append(ok); print(('OK  ' if ok else 'FAIL'), name, detail)
def page_for(browser, w, h):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, service_workers='block')
    ctx.route('**/*', route)
    page = ctx.new_page(); page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    return page
def axe(page, label):
    page.wait_for_timeout(500)
    page.add_script_tag(path=AXE)
    found = page.evaluate("async () => (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v => v.id + ' x' + v.nodes.length + ' ' + v.nodes[0].target)")
    check(f'axe {label}', not found, '; '.join(found))
def step(name, fn):
    try: check(name, fn() is not False)
    except Exception as e: check(name, False, str(e).split('\n')[0][:160])

with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (375, 390, 768, 1024, 1440, 1920):
        for hash in ('', '#app', '#tarifs', '#communaute', '#mentions-legales', '#confidentialite', '#conditions', '#inconnue'):
            page = page_for(b, w, 800); page.goto(BASE + hash); page.wait_for_timeout(500)
            wide = page.evaluate("[...document.querySelectorAll('body,.landing,aside')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.tagName + '.' + e.className)")
            check(f'largeur {w} {hash or "accueil"}', not wide, str(wide or ''))
            if w in (375, 1440): axe(page, f'{w} {hash or "accueil"}')
            page.context.close()
    for w, h in ((1440, 900), (375, 740)):
        m = w < 900
        page = page_for(b, w, h); page.goto(BASE)
        tab = lambda n: page.click(f'.tabbar >> text={n}' if m else f'[role=tab]:has-text("{n}")')
        step(f'{w} accueil vers éditeur', lambda: page.click('text=Créer mon parcours'))
        step(f'{w} choix d’une forme', lambda: page.click('button[aria-label="Étoile"]'))
        def search():
            tab('Zone'); page.fill('input[aria-label="Adresse"]', 'Antibes'); page.click('button:has-text("Aller")')
        step(f'{w} recherche d’adresse', search)
        def generate():
            page.click('button.primary:visible'); page.wait_for_selector('button:has-text("Exporter en GPX")', timeout=60000)
        step(f'{w} génération', generate)
        def export():
            with page.expect_download() as d: page.click('button:has-text("Exporter en GPX")')
            return open(d.value.path()).read().count('<trkpt') > 10
        step(f'{w} export GPX', export)
        page.screenshot(path=f'/tmp/shot-{w}.png')
        axe(page, f'{w} résultat')
        def edit():
            page.click('text=Modifier le tracé'); page.click('text=Verrouiller'); page.click('text=Annuler'); page.click('button:has-text("Terminer")')
        step(f'{w} édition', edit)
        def shared():
            if not m: tab('Résultat')
            page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
            km = page.inner_text('.total'); page.once('dialog', lambda d: d.accept())
            page.click('text=Partager par lien'); page.wait_for_selector('text=Lien copié')
            other = page_for(b, w, h); other.goto(page.evaluate('navigator.clipboard.readText()'))
            other.wait_for_selector('.total'); same = other.inner_text('.total') == km; other.context.close(); return same
        step(f'{w} partage par lien', shared)
        def film():
            if not m: tab('Résultat')
            with page.expect_download(timeout=20000) as d: page.click('text=Créer une vidéo du tracé')
            return os.path.getsize(d.value.path()) > 10000
        step(f'{w} vidéo', film)
        def discover():
            tab('Zone'); page.click('text=Trouve-moi un dessin')
            page.wait_for_selector('.choice >> nth=4', timeout=90000)
        step(f'{w} trouve-moi un dessin', discover)
        def bad_gpx():
            tab('Parcours'); page.set_input_files('input[accept=".gpx"]', files=[{'name': 'x.gpx', 'mimeType': 'application/gpx+xml', 'buffer': b'nul'}])
            page.wait_for_selector('[role=alert]:visible', timeout=3000)
        step(f'{w} GPX invalide signalé', bad_gpx)
        def bad_image():
            if m: page.click('.tabbar >> text=Forme')
            page.set_input_files('input[accept^="image"]', files=[{'name': 'x.png', 'mimeType': 'image/png', 'buffer': b'nul'}])
            page.wait_for_selector('[role=alert]:visible', timeout=3000)
            return 'decode' not in page.inner_text('[role=alert]:visible').lower()
        step(f'{w} image invalide signalée', bad_image)
        def down():
            fail['roads'] = True
            page.evaluate('caches.delete("osm")'); page.click('button.primary:visible'); page.wait_for_selector('text=serveurs de cartes gratuits sont surchargés', timeout=20000); fail['roads'] = False
        step(f'{w} panne des serveurs signalée', down)
        def subscribe():
            page.goto(BASE + '#tarifs'); page.click('text=Passer à Plus')
            for t in ('Voir le récapitulatif', 'Continuer vers le paiement fictif', 'Simuler un refus', 'Réessayer', 'Simuler un succès', 'Terminer'): page.click(f'dialog >> text={t}')
            page.click('.mine >> text=Résilier'); page.click('text=Confirmer la résiliation'); page.wait_for_selector('text=Résiliation programmée >> nth=0')
            page.select_option('select', 'expired'); page.click('text=Réinitialiser la démo'); page.click('summary >> nth=0')
        step(f'{w} parcours d’abonnement simulé', subscribe)
        page.context.close()
    b.close()
server.shutdown()
check('aucune erreur JavaScript', not errors, str(errors[:3]))
print(f'{sum(results)}/{len(results)} contrôles réussis')
sys.exit(0 if all(results) else 1)
