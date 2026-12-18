# Контент-пак PDF + captions.md. Запуск: python3 pack_build.py <pack_dir>
import sys, html as H, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from captions import VIDEOS, CAROUSELS, POSTS, STORIES, SCHEDULE, TAGS
D = sys.argv[1]
esc = lambda s: H.escape(s).replace('\n', '<br>')
ANIM = [('Ч.1 «Ситуация»', [('1', 'Крупно: рука колет орех', '3 с'), ('2', 'Человек морщится, держится за щёку', '3 с'), ('3', 'Ильмир показывает план, через плечо пациента', '4 с'), ('4', 'Пациент улыбается в зеркало', '3 с'), ('5', 'Ильмир в камеру: «Напишите ЗУБЫ»', '4 с')]),
        ('Ч.2 «Меня не боятся даже дети»', [('1', 'Крупно, в камеру: «Я — детский стоматолог»', '3,5 с'), ('2', 'Ребёнок в кресле, «дай пять» (согласие родителей)', '3,5 с'), ('3', 'Полуулыбка: «…вам точно будет не больно»', '3 с'), ('4', 'Макро: композит, стерильный набор, гарантия', '4 с'), ('5', 'В полный рост у кресла: «до 31 декабря»', '4 с')])]
css = open(os.path.join(os.path.dirname(__file__), 'pack.css')).read()
P = []
P.append(f'''<section class="page dark"><div class="kicker">dr.ilmir · новогодняя кампания · контент-пак · 18 декабря 2026</div>
<h1>5 роликов, аниматик, 4 карусели, посты и сторис — всё на неделю 19–25 декабря</h1>
<p class="lede">Все материалы на русском и казахском, в цветах кампании и с настоящим фото Ильмира. Цена 300 000 ₸ видна с первой секунды каждого ролика, у каждого ролика своя музыка. Ролики работают без съёмки. Если Ильмир готов сниматься, по аниматику снимаем две живые версии за один день.</p>
<div class="covers">{''.join(f'<img src="img/r{i}_cover.jpg">' for i in range(1, 6))}</div>
<div class="covers c4">{''.join(f'<img src="img/c{i}_1.jpg">' for i in range(1, 5))}</div>
<div class="tiles"><div><b>5</b>роликов 9:16, 12–14 с</div><div><b>1</b>аниматик для съёмки, 43 с</div><div><b>22</b>слайда в 4 каруселях</div><div><b>3 + 4</b>поста и сторис</div></div>
</section>''')
# ролики
for half in (VIDEOS[:3], VIDEOS[3:]):
    rows = ''
    for v in half:
        rows += f'''<div class="vid"><div class="frames">{''.join(f'<img src="img/{v['id']}_{k}.jpg">' for k in range(4))}</div>
<div class="vt"><div class="tag">Ролик {v['id']} · {v['kind']} · {v['dur']} · выход {v['day']} · слово «{v['code']}»</div><h3>{esc(v['title'])}</h3>
<div class="cap"><div><b>RU</b><p>{esc(v['ru'])}</p></div><div><b>KZ</b><p>{esc(v['kz'])}</p></div></div><div class="file">video/{v['file']}</div></div></div>'''
    P.append(f'<section class="page"><h2>Рекламные ролики</h2>{rows}</section>')
# аниматик
fr = ''.join(f'<img src="img/a_{k}.jpg">' for k in range(5))
lists = ''.join(f'<div class="al"><h3>{t}</h3>' + ''.join(f'<div class="sh"><b>{n}</b><span>{d}</span><i>{s}</i></div>' for n, d, s in sh) + '</div>' for t, sh in ANIM)
P.append(f'''<section class="page"><h2>Аниматик для живой съёмки</h2><p class="mut">Если Ильмир снимается сам, это две живые версии роликов 01 и 02. Каждый кадр в аниматике показывает план, движение камеры, что он говорит и какой текст будет на экране. Файл — <b>video/animatic_syomka.mp4</b>.</p>
<div class="aframes">{fr}</div><div class="alists">{lists}</div>
<div class="check"><b>Чек-лист съёмочного дня (~2 часа):</b> свет из окна сбоку или кольцевая лампа · петличка, тишина в кабинете · выглаженный халат, кабинет без лишнего · по 3 дубля каждой фразы · кадры по 2–3 с, вертикально, 4K 30 к/с · письменные согласия пациентов и родителей.</div></section>''')
# карусели
for c in CAROUSELS:
    imgs = ''.join(f'<img src="img/{c["id"]}_{k}.jpg">' for k in range(1, c['n'] + 1))
    P.append(f'''<section class="page"><div class="tag">Карусель {c['id'][1]} · {c['n']} слайдов · 1080×1350 · выход {c['day']}</div><h2>{esc(c['title'])}</h2>
<div class="car n{c['n']}">{imgs}</div><div class="cap"><div><b>RU</b><p>{esc(c['ru'])}</p></div><div><b>KZ</b><p>{esc(c['kz'])}</p></div></div>
<div class="file">posts/{c['id']}_1.jpg … {c['id']}_{c['n']}.jpg</div></section>''')
# посты и сторис
prow = ''.join(f'''<div class="post"><img src="img/{p['id']}.jpg"><div><div class="tag">{p['day']}</div><h3>{esc(p['title'])}</h3><p>{esc(p['ru'])}</p><p class="kzp">{esc(p['kz'])}</p>{f'<p class="warn">⚠ {esc(p["note"])}</p>' if p['note'] else ''}</div></div>''' for p in POSTS)
srow = ''.join(f'<div class="st"><img src="img/{i}.jpg"><b>{esc(t)}</b><span>{esc(n)}</span></div>' for i, t, n in STORIES)
P.append(f'<section class="page"><h2>Посты и сторис</h2><div class="posts">{prow}</div><div class="stories">{srow}</div></section>')
# график
rows = ''.join(f'<tr><td class="d">{d}</td><td>{esc(x)}</td></tr>' for d, x in SCHEDULE)
P.append(f'''<section class="page"><h2>График публикаций</h2><table>{rows}</table>
<div class="sect">Хэштеги (в конец каждой подписи)</div><p class="tags">{TAGS}</p>
<div class="sect">Обложки рилс</div><div class="covers sm">{''.join(f'<img src="img/r{i}_cover.jpg">' for i in range(1, 6))}</div>
<div class="sect">Что проверить до публикации</div>
<ul class="todo"><li>Номер лицензии — вписать в финальные карточки роликов и постов (сейчас «№ ____»).</li><li>Казахский текст — показать носителю языка перед запуском.</li><li>«Работа с увеличением», гарантия, сроки — подтвердить у Ильмира.</li><li>Счётчик мест и окна — только реальные цифры.</li><li>Отзывы и дети в кадре — только с письменного согласия.</li></ul>
<div class="foot">Подготовила Фериде Шайхутдинова, маркетолог. Исходники роликов и постов — в папке campaign/ads.</div></section>''')
open(os.path.join(D, 'pack.html'), 'w').write(f'<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>dr.ilmir контент-пак</title><style>{css}</style></head><body>' + ''.join(P) + '</body></html>')

# captions.md
md = ['# dr.ilmir — подписи к публикациям (RU + KZ)\n', f'Хэштеги: {TAGS}\n', '## График\n'] + [f'- **{d}** — {x}' for d, x in SCHEDULE] + ['\n## Ролики\n']
for v in VIDEOS: md += [f'### {v["id"]}. {v["title"]} — {v["kind"]}, {v["dur"]}, выход {v["day"]}\nФайл: `video/{v["file"]}` · кодовое слово «{v["code"]}»\n\n**RU**\n\n{v["ru"]}\n\n**KZ**\n\n{v["kz"]}\n']
md += ['## Карусели\n']
for c in CAROUSELS: md += [f'### {c["title"]} ({c["n"]} слайдов, {c["day"]})\nФайлы: `posts/{c["id"]}_1.jpg … {c["id"]}_{c["n"]}.jpg`\n\n**RU**\n\n{c["ru"]}\n\n**KZ**\n\n{c["kz"]}\n']
md += ['## Посты\n']
for p in POSTS: md += [f'### {p["title"]} ({p["day"]})\nФайл: `posts/{p["id"]}.jpg`' + (f' · ⚠ {p["note"]}' if p['note'] else '') + f'\n\n**RU**\n\n{p["ru"]}\n\n**KZ**\n\n{p["kz"]}\n']
md += ['## Сторис\n'] + [f'- `posts/{i}.jpg` — {t} ({n})' for i, t, n in STORIES]
open(os.path.join(D, 'captions.md'), 'w').write('\n'.join(md) + '\n')
print('ok')
