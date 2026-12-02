// Подставляет реквизиты компании из config.js в политику конфиденциальности
import { COMPANY } from './config.js';

for (const el of document.querySelectorAll('[data-company]')) {
  const v = COMPANY[el.dataset.company];
  if (v) el.textContent = v;
}
