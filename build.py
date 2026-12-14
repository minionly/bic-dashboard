"""Dựng dashboard "Điều hành bán lẻ BIC" từ mã nguồn trong src/.

    python build.py web                      -> dist/index.html  (bản GitHub Pages, đăng nhập Firebase,
                                                 dữ liệu tải từ Firestore sau khi đăng nhập)
    python build.py artifact --data FILE     -> dist/bic-dieu-hanh.html  (bản claude.ai, nhúng sẵn dữ liệu,
                                                 có trợ lý AI)

Lệnh web cũng sinh lại firestore.rules từ firestore.rules.tmpl và config.json.
Không lệnh nào ghi dữ liệu BIC vào repository.
"""
import base64, json, os, sys

D = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(D, 'src')
WEB = os.path.join(D, 'web')
OUT = os.path.join(D, 'dist')


def rd(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def font_face():
    rng = {
        'latin': 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
        'vietnamese': 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
    }
    out = []
    for k, r in rng.items():
        with open(os.path.join(SRC, 'fonts', 'plus-jakarta-sans-%s-wght-normal.woff2' % k), 'rb') as f:
            b = base64.b64encode(f.read()).decode()
        out.append("@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-weight:200 800;"
                   "font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (b, r))
    return ''.join(out)


def page():
    s = rd(SRC, 'template.html')
    css = '\n'.join(rd(SRC, n) for n in ('asst.css', 'panels.css', 'pro.css', 'dash.css', 'motion.css'))
    ana = '\n'.join(rd(SRC, n) for n in ('ingest.js', 'analytics.js', 'dash.js', 'trend.js', 'ops.js', 'hero.js', 'hero_year.js', 'cum.js', 'exec.js', 'overview.js'))
    asst = '\n'.join(rd(SRC, n) for n in ('asst-engine.js', 'asst-ai.js', 'asst-ui.js'))
    for tok in ('/*__FONT_FACE__*/', '/*__ASST_CSS__*/', '/*__ANALYTICS_JS__*/', '/*__ASST_JS__*/', '__BIC_DATA__'):
        assert tok in s, tok
    assert '</script' not in ana and '</script' not in asst
    s = s.replace('/*__FONT_FACE__*/', font_face(), 1)
    s = s.replace('/*__ASST_CSS__*/', css, 1)
    s = s.replace('/*__ANALYTICS_JS__*/', ana, 1)
    vend = rd(SRC, 'vendor/voronoi.min.js')
    assert '</script' not in vend
    s = s.replace('<script src="https://cdn.jsdelivr.net/npm/htm@3.1.1/dist/htm.umd.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/htm@3.1.1/dist/htm.umd.js"></script>\n<script>' + vend + '</script>', 1)
    kui = rd(SRC, 'vendor/kokonut-ui.js')  # Kokonut UI (MetricCard, ActivityTerrain, SmoothTab, AILoadingState) dựng sẵn, gắn vào window.KUI
    assert '</script' not in kui and '/*__KOKONUT_UI__*/' in s
    s = s.replace('/*__KOKONUT_UI__*/', kui, 1)
    s = s.replace('/*__ASST_JS__*/', asst, 1)
    return s


def low(e):
    return str(e or '').strip().lower()


def load_config():
    c = json.loads(rd(D, 'config.json'))
    c['owner'] = low(c.get('owner'))
    c['admins'] = sorted({low(a) for a in c.get('admins', []) if low(a)} | ({c['owner']} if c['owner'] else set()))
    return c


def rules(c):
    t = rd(D, 'firestore.rules.tmpl')
    owner = c['owner'] or 'chua-cau-hinh@invalid'
    admins = ', '.join("'%s'" % a for a in (c['admins'] or [owner]))  # owner luôn nằm trong admins nếu đã điền
    for e in [owner] + c['admins']:
        assert "'" not in e and '\\' not in e, e
    return t.replace('__OWNER__', owner).replace('__ADMINS__', admins)


def build_web():
    c = load_config()
    s = page().replace('__BIC_DATA__', '', 1)
    cfg = json.dumps({'firebase': c['firebase'], 'owner': c['owner'], 'admins': c['admins']},
                     ensure_ascii=False).replace('</', '<\\/')
    auth_js = rd(WEB, 'auth.js')
    assert '</script' not in auth_js
    head = ('<!doctype html><html lang="vi"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<meta name="robots" content="noindex,nofollow">'
            '<meta name="referrer" content="strict-origin-when-cross-origin">'
            '<style>' + rd(WEB, 'auth.css') + '</style>\n')
    boot = '<script>window.KN_CONFIG=' + cfg + ';</script>\n<script>' + auth_js + '</script>\n'
    anchor = '<div id="root"></div>'
    assert anchor in s
    s = head + s.replace(anchor, anchor + '\n' + boot, 1) + '\n</html>\n'
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(s)
    open(os.path.join(OUT, '.nojekyll'), 'w').close()
    with open(os.path.join(D, 'firestore.rules'), 'w', encoding='utf-8') as f:
        f.write(rules(c))
    if not c['firebase'].get('apiKey'):
        print('CẢNH BÁO: config.json chưa có firebaseConfig, trang sẽ báo "chưa cấu hình".')
    if not c['owner']:
        print('CẢNH BÁO: config.json chưa có email chủ sở hữu (owner).')
    print('dist/index.html', len(s), 'ký tự')


def build_artifact(data_path):
    raw = json.loads(rd(data_path))
    j = json.dumps(raw, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    s = page().replace('__BIC_DATA__', j, 1)
    # Cùng khung tài liệu mà claude.ai dùng cho artifact, để đăng thẳng tệp này làm index.html
    s = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
         '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
         'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
         'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n' + s + '\n</body></html>\n')
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'bic-dieu-hanh.html'), 'w', encoding='utf-8') as f:
        f.write(s)
    print('dist/bic-dieu-hanh.html', len(s), 'ký tự')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] == 'web':
        build_web()
    elif a[0] == 'artifact':
        if '--data' not in a:
            sys.exit('Thiếu --data <đường dẫn tệp JSON>')
        build_artifact(a[a.index('--data') + 1])
    else:
        sys.exit(__doc__)
