"""
Телеграм-бот для калькулятора кухни.

• /start — показывает кнопку «Рассчитать кухню», которая открывает Mini App.
• Когда клиент жмёт «Отправить заявку», приложение присылает данные боту (sendData),
  бот благодарит клиента и пересылает заявку менеджеру в ADMIN_CHAT_ID.

Запуск:
    pip install -r requirements.txt
    BOT_TOKEN=123:ABC WEBAPP_URL=https://<ваш-сайт>/kitchen/ ADMIN_CHAT_ID=123456789 python bot.py
"""
import asyncio
import html
import json
import logging
import os

from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import (
    KeyboardButton, MenuButtonWebApp, Message, ReplyKeyboardMarkup, WebAppInfo,
)

TOKEN = os.environ["BOT_TOKEN"]
WEBAPP_URL = os.environ["WEBAPP_URL"]
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID")

LAYOUTS = {"straight": "Прямая", "L": "Угловая", "U": "П-образная"}

dp = Dispatcher()


def keyboard() -> ReplyKeyboardMarkup:
    # Именно кнопка клавиатуры: только из неё Mini App может вернуть данные через sendData
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text="🛠 Рассчитать кухню", web_app=WebAppInfo(url=WEBAPP_URL))]],
        resize_keyboard=True,
    )


@dp.message(CommandStart())
async def start(message: Message) -> None:
    await message.answer(
        "Привет! Соберите кухню за пару минут: выберите форму, модули и цвета — "
        "сразу увидите 3D-модель и цену.\n\nНажмите кнопку ниже 👇",
        reply_markup=keyboard(),
    )


def fmt_money(v: int, cur: str) -> str:
    return f"{v:,}".replace(",", " ") + f" {cur}"


@dp.message(F.web_app_data)
async def on_order(message: Message, bot: Bot) -> None:
    try:
        d = json.loads(message.web_app_data.data)
    except json.JSONDecodeError:
        await message.answer("Не получилось прочитать заявку, попробуйте ещё раз.")
        return

    e = lambda v: html.escape(str(v or "—"))
    walls = "\n".join(f"  {k}: {e(v)}" for k, v in (d.get("walls") or {}).items())
    walls_block = f"Модули:\n{walls}\n" if walls else ""
    text = (
        f"<b>Заявка: {e(d.get('project'))}</b>\n"
        f"Имя: {e(d.get('name'))}\nТелефон: {e(d.get('phone'))}\n"
        f"Комментарий: {e(d.get('comment'))}\n\n"
        f"Форма: {LAYOUTS.get(d.get('layout'), '—')}, "
        f"{' × '.join(str(x) for x in d.get('lengths', []))} мм\n"
        f"Верх: {e(d.get('upper'))}\n"
        f"{walls_block}"
        f"Фасады: {e(d.get('facade'))}\nКорпус: {e(d.get('body'))}\nСтолешница: {e(d.get('top'))}\n"
        f"Фурнитура: {e(d.get('hw'))}\n\n"
        f"<b>Итого: {fmt_money(int(d.get('total', 0)), e(d.get('currency', '')))}</b>"
    )
    user = message.from_user
    await message.answer(
        "Спасибо! Заявка принята, менеджер свяжется с вами в ближайшее время.\n\n" + text,
        parse_mode="HTML",
    )
    if ADMIN_CHAT_ID:
        who = f'\n\nОт: <a href="tg://user?id={user.id}">{e(user.full_name)}</a>' + (f" @{user.username}" if user.username else "")
        await bot.send_message(ADMIN_CHAT_ID, text + who, parse_mode="HTML")


async def main() -> None:
    logging.basicConfig(level=logging.INFO)
    bot = Bot(TOKEN)
    # Кнопка-меню слева от поля ввода тоже открывает калькулятор (для просмотра и «Поделиться»)
    await bot.set_chat_menu_button(menu_button=MenuButtonWebApp(text="Кухня", web_app=WebAppInfo(url=WEBAPP_URL)))
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
