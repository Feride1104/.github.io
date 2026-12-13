# Builds the standalone index.html for GitHub Pages from site.html (the artifact source).
import re,pathlib
s=pathlib.Path('site.html').read_text(encoding='utf-8')
m=re.search(r'</style>',s); head,body=s[:m.end()],s[m.end():]
html=('<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
 '<meta name="theme-color" content="#ffffff">\n'+head+'\n<style>:root{color-scheme:light}html{background:#fff}</style>\n</head>\n<body>\n'+body+'\n</body>\n</html>\n')
pathlib.Path('index.html').write_text(html,encoding='utf-8');print('ok',len(html))
