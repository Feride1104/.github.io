# Builds the standalone index.html (for any static hosting) from site.html (artifact page).
import re,pathlib
d=pathlib.Path(__file__).parent
s=(d/'site.html').read_text()
s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/','vendor/').replace('https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/','vendor/')
head,body=s.split('</style>',1)
out='<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+head+'</style>\n</head>\n<body>\n'+body+'\n</body>\n</html>\n'
(d/'index.html').write_text(out)
