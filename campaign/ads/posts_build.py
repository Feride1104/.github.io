import re
# Собирает posts.html: карусели, посты и сторис для dr.ilmir (рендер — posts_render.js)
TOOTH = '<svg viewBox="-110 -140 220 280" class="{cls}"><path d="M-95-40C-110-120-40-135 0-105 40-135 110-120 95-40 88 10 70 40 62 90 56 125 28 128 22 95 16 62-16 62-22 95-28 128-56 125-62 90-70 40-88 10-95-40Z" fill="{fill}"/></svg>'
def tooth(cls='tooth', fill='currentColor'): return TOOTH.format(cls=cls, fill=fill)
CHECK = '<svg viewBox="0 0 40 40" class="ck"><rect width="40" height="40" rx="12" fill="#c9a063"/><path d="M11 21l6 6 12-14" stroke="#18243f" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'

def tag(n=None, total=None, dark=True):
    num = f'<span class="num">{n}/{total}</span>' if n else ''
    return f'<div class="top"><div class="brand">{tooth("bt")}<b>dr.ilmir</b><i>Астана</i></div>{num}</div>'
def foot(txt='Листайте →', kz='Әрі қарай →'):
    return f'<div class="foot"><span>{txt}</span><span class="kz">{kz}</span></div>'
def cta(code='ЗУБЫ'):
    return f'<div class="wa"><b>Напишите «{code}» в WhatsApp</b><span>WhatsApp-қа «{code}» деп жазыңыз</span></div>'
LEGAL = '<div class="legal">Имеются противопоказания, необходима консультация специалиста · Қарсы көрсетілімдері бар, маманның кеңесі қажет · Лицензия № ____</div>'

slides = []  # (id, w, h, cls, html)
def S(id_, html, cls='', w=1080, h=1350): slides.append((id_, w, h, cls, html))

# ---------- Карусель 1: Все зубы под ключ ----------
T = 7
S('c1_1', f'''{tag(1,T)}<div class="kick">Новогодний пакет · Жаңажылдық пакет</div>
<h1>Все зубы<br><em>под ключ</em></h1><div class="kz big">Барлық тіс — бір пакетте</div>
<div class="price">300 000 ₸</div><div class="sub">или 25 000 ₸/мес · Kaspi 0-0-12</div>
<img class="ilmir r" src="sprites/coat_body.webp">{foot()}''', 'dark')
S('c1_2', f'''{tag(2,T,False)}<div class="kick wine">Знакомо?</div>
<h2>Болит то тут, то там — а сколько выйдет <em>в сумме</em>, страшно считать</h2>
<div class="kz">Бір жерде ауырады, бір жерде сырқырайды — жалпы қанша болатынын есептеу қорқынышты</div>
<ul class="pains"><li>«Схожу после праздников»</li><li>«Сначала один зуб, потом посмотрим»</li><li>«Опять отдам кучу денег по чуть-чуть»</li></ul>{foot()}''', 'cream')
S('c1_3', f'''{tag(3,T,False)}<div class="kick wine">Решение · Шешім</div>
<h2>Один план. <em>Одна цена.</em> 4–6 визитов.</h2>
<div class="kz">Бір жоспар. Бір баға. 4–6 келу.</div>
<div class="steps"><div><b>1</b><span>Консультация и снимок — видим всю картину</span><i>Кеңес және сурет</i></div><div><b>2</b><span>Письменный план с точной суммой</span><i>Нақты сомасы бар жазбаша жоспар</i></div><div><b>3</b><span>Лечим всё по плану — без сюрпризов в чеке</span><i>Жоспар бойынша емдейміз</i></div></div>{foot()}''', 'cream')
S('c1_4', f'''{tag(4,T)}<div class="kick">Что входит · Не кіреді</div>
<h2>В пакет «Все зубы под ключ» входит</h2>
<div class="list"><div>{CHECK}<p><b>Консультация и план лечения</b><i>Кеңес және емдеу жоспары</i></p></div><div>{CHECK}<p><b>Профессиональная чистка</b><i>Кәсіби тазалау</i></p></div><div>{CHECK}<p><b>Лечение кариеса — до 14 зубов</b><i>14 тіске дейін тісжегіні емдеу</i></p></div><div>{CHECK}<p><b>Лечение каналов — до 3 зубов</b><i>3 тіске дейін түбір өзегін емдеу</i></p></div></div>{foot()}''', 'dark')
S('c1_5', f'''{tag(5,T,False)}<div class="kick wine">Сколько это стоит · Бағасы</div>
<div class="cmp"><div class="was"><span>по прайсу</span><b>357 600 ₸</b></div><div class="arrow">→</div><div class="now"><span>в пакете</span><b>300 000 ₸</b></div></div>
<h2 class="mt">Выгода <em>57 600 ₸</em></h2><div class="kz">Үнемдеу — 57 600 ₸</div>
<div class="kaspi"><b>Kaspi 0-0-12</b><span>25 000 ₸ в месяц · 12 платежей без переплат</span><i>айына 25 000 ₸ · артық төлемсіз</i></div>{foot()}''', 'cream')
S('c1_6', f'''{tag(6,T)}<div class="kick">Условия · Шарттары</div>
<h2>Всего <em>10 мест</em> до Нового года</h2><div class="kz big">Жаңа жылға дейін 10 орын ғана</div>
<div class="kv"><div><b>Запись</b><span>до 31 декабря · 31 желтоқсанға дейін</span></div><div><b>Лечение</b><span>до 31 марта — по удобному графику</span></div><div><b>Бронь</b><span>предоплата 30% фиксирует цену</span></div><div><b>Больше 14 зубов</b><span>каждый следующий −20%</span></div></div>{foot()}''', 'dark')
S('c1_7', f'''{tag(7,T)}<h2 class="center">Вылечим всё <em>до Нового года</em></h2><div class="kz big center">Жаңа жылға дейін бәрін емдейміз</div>
<img class="ilmir c" src="sprites/coat_happy.webp">{cta()}{LEGAL}''', 'dark end')

# ---------- Карусель 2: 3 мифа ----------
T = 5
S('c2_1', f'''{tag(1,T)}<div class="kick">3 мифа о стоматологе · Тіс дәрігері туралы 3 миф</div>
<h1 class="q">Больно?<br><em>Долго?</em><br>Дорого?</h1><div class="kz big">Ауырта ма? Ұзаққа созыла ма? Қымбат па?</div>{foot('Разбираем →','Талдаймыз →')}''', 'dark')
myths = [('Больно?', 'Ауырта ма?', 'Современная анестезия и бережная методика — та же, что я использую для детей. Если со мной не плачут дети, вам точно будет не больно.', 'Заманауи анестезия және балаларға арналған ұқыпты әдістеме.'),
         ('Долго?', 'Ұзаққа созыла ма?', 'Сначала план, потом лечение: 4–6 визитов — и всё сделано. Никаких бесконечных «приходите ещё».', 'Алдымен жоспар, кейін ем: 4–6 келу — бәрі дайын.'),
         ('Дорого?', 'Қымбат па?', 'Одна цена за всё — 300 000 ₸. Или 25 000 ₸ в месяц в Kaspi 0-0-12, без переплат.', 'Бәріне бір баға — 300 000 ₸ немесе айына 25 000 ₸.')]
for i, (q, qk, a, ak) in enumerate(myths):
    S(f'c2_{i+2}', f'''{tag(i+2,T,False)}<div class="kick wine">Миф {i+1} · Миф {i+1}</div>
<div class="myth"><s>{q}</s><span class="no">НЕТ</span></div><div class="kz">{qk}</div>
<p class="ans">{a}</p><div class="kz">{ak}</div>{foot()}''', 'cream')
S('c2_5', f'''{tag(5,T)}<h2 class="center">Не больно · по плану · <em>одна цена</em></h2><div class="kz big center">Ауыртпай · жоспармен · бір баға</div>
<img class="ilmir c" src="sprites/coat_three4.webp">{cta()}{LEGAL}''', 'dark end')

# ---------- Карусель 3: Семья у одного доктора ----------
T = 5
S('c3_1', f'''{tag(1,T,False)}<div class="kick wine">Семья у одного доктора · Бүкіл отбасыға бір дәрігер</div>
<h1 class="navy narrow">Мама лечит зубы —<br><em>ребёнок</em> знакомится с доктором</h1><div class="kz big narrow">Ана тісін емдейді — бала дәрігермен танысады</div>
<img class="ilmir r small" src="sprites/coat_happy.webp">{foot()}''', 'cream')
S('c3_2', f'''{tag(2,T)}<div class="kick">Почему дети не боятся · Неге балалар қорықпайды</div>
<h2>Я — <em>детский</em> стоматолог с авторской методикой</h2>
<ul class="pains light"><li>Первый визит — игра и знакомство, без лечения</li><li>Объясняю всё словами ребёнка</li><li>Никакой спешки и «потерпи»</li></ul><div class="kz">Алғашқы келу — ойын және танысу, емсіз</div>{foot()}''', 'dark')
S('c3_3', f'''{tag(3,T,False)}<div class="kick wine">Подарок · Сыйлық</div>
<h2>При покупке пакета ребёнку <em>в подарок</em></h2>
<div class="gift"><div><b>Детская чистка</b><span>обычно 16 000 ₸</span><i>Балалар тазалауы</i></div><div><b>Знакомство с доктором</b><span>адаптационный визит</span><i>Дәрігермен танысу</i></div></div>{foot()}''', 'cream')
S('c3_4', f'''{tag(4,T)}<div class="kick">Как это работает · Қалай жұмыс істейді</div>
<div class="steps dark"><div><b>1</b><span>Вы пишете «СЕМЬЯ» и приходите на консультацию</span><i>«СЕМЬЯ» деп жазыңыз</i></div><div><b>2</b><span>Лечим ваши зубы по пакету</span><i>Тістеріңізді пакет бойынша емдейміз</i></div><div><b>3</b><span>Ребёнок приходит в гости к доктору — без страха</span><i>Бала дәрігерге қорықпай келеді</i></div></div>{foot()}''', 'dark')
S('c3_5', f'''{tag(5,T)}<h2 class="center">Один доктор <em>для всей семьи</em></h2><div class="kz big center">Бүкіл отбасыға бір дәрігер</div>
<img class="ilmir c" src="sprites/coat_front.webp">{cta('СЕМЬЯ')}{LEGAL}''', 'dark end')

# ---------- Карусель 4: Почему не дёшево ----------
T = 5
S('c4_1', f'''{tag(1,T)}<div class="kick">Честно о цене · Баға туралы шындық</div>
<h1>Мы не делаем дёшево.<br><em>Мы делаем один раз.</em></h1><div class="kz big">Арзан емес — бір рет және сапалы</div>{foot('Почему →','Неге →')}''', 'dark')
S('c4_2', f'''{tag(2,T,False)}<div class="kick wine">01 · Материалы · Материалдар</div><h2>Композиты <em>премиум-класса</em></h2>
<p class="ans">Пломба, которая не темнеет и не выпадает через год. Материал подбираю под цвет вашей эмали.</p><div class="kz">Бір жылдан кейін түспейтін пломба. Түсі эмальға сай таңдалады.</div>{foot()}''', 'cream')
S('c4_3', f'''{tag(3,T,False)}<div class="kick wine">02 · Стерильность · Стерильділік</div><h2>Стерильный набор <em>на каждого</em></h2>
<p class="ans">Инструменты проходят полный цикл стерилизации. Крафт-пакет вскрываем при вас.</p><div class="kz">Құралдар толық стерилизациядан өтеді. Пакетті сіздің көзіңізше ашамыз.</div>{foot()}''', 'cream')
S('c4_4', f'''{tag(4,T,False)}<div class="kick wine">03 · Гарантия · Кепілдік</div><h2>Гарантия на лечение <em>письменно</em></h2>
<p class="ans">План, сумма и гарантия — на бумаге до начала лечения. Никаких «а это ещё доплатить».</p><div class="kz">Жоспар, сома және кепілдік — ем басталғанға дейін қағазда.</div>{foot()}''', 'cream')
S('c4_5', f'''{tag(5,T)}<h2 class="center">Все зубы под ключ — <em>300 000 ₸</em></h2><div class="kz big center">или 25 000 ₸/мес · немесе айына 25 000 ₸</div>
<img class="ilmir c" src="sprites/coat_think.webp">{cta()}{LEGAL}''', 'dark end')

# ---------- Отдельные посты ----------
S('p1_mesta', f'''{tag()}<div class="kick">Новогодний пакет · Жаңажылдық пакет</div><div class="seats"><b>7</b><span>из 10</span></div>
<h2 class="center">мест осталось</h2><div class="kz big center">10 орыннан 7 орын қалды</div>
<div class="dots">{''.join('<i class="on"></i>' if k < 3 else '<i></i>' for k in range(10))}</div>{cta()}''', 'dark')
S('p2_shag', f'''{tag(dark=False)}<div class="kick wine">Первый шаг · Алғашқы қадам</div><h1 class="navy">Консультация<br><em>3 000 ₸</em></h1><div class="kz big">Кеңес — 3 000 ₸</div>
<p class="ans narrow">Смотрю все зубы, делаю снимок и пишу план с точной суммой. 3 000 ₸ засчитываю в пакет.</p><div class="kz narrow">Барлық тісті қарап, нақты сомасы бар жоспар жазамын. 3 000 ₸ пакетке есептеледі.</div>
<img class="ilmir r small" src="sprites/coat_front.webp">{cta()}''', 'cream')
S('p3_otzyv', f'''{tag()}<div class="kick">Отзыв пациента · Пациент пікірі</div><div class="quote">«Сюда — реальный отзыв пациента своими словами: чего боялся, как прошло лечение, сколько зубов вылечили»</div>
<div class="who">Имя, возраст · публикуем только с письменного согласия</div>
<div class="stars">★★★★★</div>{cta()}''', 'dark')

# ---------- Сторис 1080×1920 ----------
SW, SH = 1080, 1920
S('s1_mesta', f'''{tag()}<div class="kick">Осталось · Қалды</div><div class="seats xl"><b>7</b><span>мест из 10</span></div><div class="kz big center">10 орыннан 7 қалды</div>
<div class="sticker">стикер «Ссылка» → WhatsApp</div>{cta()}''', 'dark story', SW, SH)
S('s2_opros', f'''{tag()}<h1 class="center">Сколько лет вы <em>откладываете</em> зубы?</h1><div class="kz big center">Тістеріңізді неше жыл кейінге қалдырып жүрсіз?</div>
<div class="poll"><div>Меньше года</div><div>1–3 года</div><div>Больше 3 лет 🙈</div></div>''', 'dark story', SW, SH)
S('s3_okna', f'''{tag(dark=False)}<div class="kick wine">Свободно завтра · Ертең бос</div><h1 class="navy center">Окна на завтра</h1>
<div class="slots"><div>11:00</div><div>14:30</div><div>17:30</div></div><div class="kz big center">Жазылу үшін «ЗУБЫ» деп жазыңыз</div>{cta()}''', 'cream story', SW, SH)
S('s4_vopros', f'''{tag()}<h1 class="center">Что вас пугает <em>у стоматолога?</em></h1><div class="kz big center">Тіс дәрігерінде сізді не қорқытады?</div>
<img class="ilmir c story" src="sprites/coat_think.webp"><div class="sticker">здесь — стикер «Вопрос» · отвечу голосом вечером</div>''', 'dark story', SW, SH)
# ---------- Обложки рилс ----------
covers = [('r1', 'Откладываете зубы <em>с прошлого</em> Нового года?', 'coat_surprise'), ('r2', 'Меня не боятся <em>даже дети</em>', 'coat_happy'), ('r3', 'Подарок <em>семье</em> на Новый год', 'coat_front'), ('r4', 'Что входит <em>в 300 000 ₸?</em>', 'coat_think'), ('r5', 'Больно? Долго? <em>Дорого?</em>', 'coat_three4')]
for i, (id_, h, sp) in enumerate(covers):
    S(f'{id_}_cover', f'''{tag()}<div class="kick">Ролик {i+1} · dr.ilmir</div><h1 class="center cover">{h}</h1><img class="ilmir c story" src="sprites/{sp}.webp">''', 'dark story', SW, SH)

CSS = open('posts.css').read()
html = '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>dr.ilmir posts</title><style>' + CSS + '</style></head><body>'
for id_, w, h, cls, body in slides:
    body = re.sub(r'(\d) (\d)', '\\1\u00a0\\2', body); body = body.replace(' ₸', '\u00a0₸')
    html += f'<section id="{id_}" class="s {cls}" style="width:{w}px;height:{h}px">{body}<div class="snow"></div></section>\n'
html += '</body></html>'
open('posts.html', 'w').write(html)
print(len(slides), 'slides')
