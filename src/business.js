import { currentTariffVersion, priceAtVersion } from './tariffs.js';
import { kinds, materials, limits, printOptions, finishOptions } from './data.js';
export const money = n => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n) + ' ₽';
export const average = n => new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' ₽/шт.';
export const materialName = key => { const [m, i] = key.split('-'); return `${materials[m].name} ${materials[m].variants[Number(i)][0]}`; };
export const allowedMaterials = kind => kinds[kind].m.flatMap(m => materials[m].variants.map((v, i) => [`${m}-${i}`, `${materials[m].name}, ${v[0]}`]));
export function allowedFinishes(material) { const m = material.split('-')[0]; return finishOptions.filter(([v]) => v === '0' || v === '8' && ['coated', 'rigid'].includes(m) || v === '18' && m === 'rigid'); }
export function validateConfiguration(c) {
    if (!c || !Object.hasOwn(kinds, c.kind))
        return 'Выберите конструкцию.';
    for (const [key, [min, max]] of Object.entries(limits))
        if (!Number.isInteger(c[key]) || c[key] < min || c[key] > max)
            return `Проверьте ${key === 'qty' ? 'тираж' : 'размеры'}: допустимы только целые значения в указанных пределах.`;
    if (c.l < c.w)
        return 'Длина должна быть не меньше ширины.';
    if (!allowedMaterials(c.kind).some(([v]) => v === c.material))
        return 'Материал несовместим с конструкцией.';
    if (!printOptions.some(([v]) => v === c.print) || !allowedFinishes(c.material).some(([v]) => v === c.finish))
        return 'Выберите допустимые печать и отделку.';
    if (typeof c.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(c.color))
        return 'Неверный цвет.';
    if (typeof c.brand !== 'string' || c.brand.length > 28 || typeof c.logo !== 'string' || c.logo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c.logo) || c.logo.length > 1398200 || c.brand))
        return 'Проверьте брендирование.';
    return '';
}
export function normalizeConfig(c, patch) {
    const next = { ...c, ...patch };
    let notice = [];
    if (!allowedMaterials(next.kind).some(([v]) => v === next.material)) {
        next.material = allowedMaterials(next.kind)[0][0];
        notice.push('Материал заменён на совместимый.');
    }
    if (!allowedFinishes(next.material).some(([v]) => v === next.finish)) {
        next.finish = '0';
        notice.push('Отделка заменена на допустимую.');
    }
    return { config: next, notice: notice.join(' ') };
}
export function calculatePrice(c, method = 'pickup') {
    const error = validateConfiguration(c);
    if (error)
        throw new Error(error);
    return priceAtVersion(c, method, currentTariffVersion);
}
export const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const emailOK = v => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 120;
export const formData = form => Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, String(v).trim()]));
const clean = v => typeof v === 'string' ? v.trim() : '';
export function orderErrors(d) {
    const errors = {};
    const name = clean(d.name), company = clean(d.company), phone = clean(d.phone);
    if (name.length < 2 || name.length > 80)
        errors.name = 'Введите имя (2–80 символов).';
    if (company.length < 2 || company.length > 100)
        errors.company = 'Введите название организации (2–100 символов).';
    if (!emailOK(clean(d.email)))
        errors.email = 'Укажите корректный email.';
    if (!/^[+0-9() .\-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, '')))
        errors.phone = 'Телефон должен содержать 10–15 цифр.';
    if (!['pickup', 'delivery'].includes(d.delivery))
        errors.delivery = 'Выберите способ получения.';
    if (!validDate(d.date) || d.date < localDate())
        errors.date = 'Дата не должна быть раньше сегодняшней.';
    if (clean(d.comment).length > 500)
        errors.comment = 'Не более 500 символов.';
    if (d.consent !== 'on')
        errors.consent = 'Подтвердите данные.';
    return errors;
}
export function validateOrder(d) { return Object.values(orderErrors(d))[0] || ''; }
export function validDate(v) { if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v))
    return false; const date = new Date(v + 'T00:00:00Z'); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v; }
export const topics = ['Расчёт стоимости', 'Материалы', 'Конструктор', 'Другой вопрос'];
export function feedbackErrors(d) {
    const errors = {}, name = clean(d.name), message = clean(d.message);
    if (name.length < 2 || name.length > 80)
        errors.name = 'Введите имя (2–80 символов).';
    if (!emailOK(clean(d.email)))
        errors.email = 'Укажите корректный email.';
    if (!topics.includes(d.topic))
        errors.topic = 'Выберите тему обращения.';
    if (message.length < 10 || message.length > 1000)
        errors.message = 'Введите от 10 до 1000 символов.';
    if (d.consent !== 'on')
        errors.consent = 'Подтвердите данные.';
    return errors;
}
export function validateFeedback(d) { return Object.values(feedbackErrors(d))[0] || ''; }
export function submitFeedback(d) { const error = validateFeedback(d); if (error)
    throw new Error(error); return { ...d }; }
export function specItems(c, method = 'pickup', snapshot = null) { const p = snapshot ?? calculatePrice(c, method); return [['Конструкция', kinds[c.kind].label], ['Размеры', `${c.l} × ${c.w} × ${c.h} мм`], ['Материал', materialName(c.material)], ['Цвет', c.color], ['Печать', printOptions.find(x => x[0] === c.print)[1]], ['Брендирование', c.print === '0' ? 'Без печати' : c.logo ? 'Логотип' : c.brand || 'Нет'], ['Отделка', finishOptions.find(x => x[0] === c.finish)[1]], ['Тираж', `${c.qty} шт.`], ['Средняя цена', average(p.average)], ['Производство', money(p.production)], ['Доставка', money(p.delivery)], ['Итого', money(p.total)]]; }
export function verifyLogo(logo) {
    if (!logo)
        return Promise.resolve();
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Изображение повреждено.'));
        img.onload = () => {
            if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 16000000)
                reject(new Error('Слишком большое разрешение изображения.'));
            else
                resolve();
        };
        img.src = logo;
    });
}
export function loadLogo(file) {
    return new Promise((resolve, reject) => {
        if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1048576 || file.size === 0) {
            reject(new Error('Допустим PNG, JPEG или WebP до 1 МБ.'));
            return;
        }
        const r = new FileReader();
        r.onerror = () => reject(new Error('Файл не прочитан.'));
        r.onload = () => verifyLogo(r.result).then(() => resolve(r.result), reject);
        r.readAsDataURL(file);
    });
}
