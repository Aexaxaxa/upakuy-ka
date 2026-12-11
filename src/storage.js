import { validateConfiguration, calculatePrice, validDate, localDate, verifyLogo } from './business.js';
import { currentTariffVersion, priceAtVersion } from './tariffs.js';
const configKey = 'upakuy.config.v1';
const ordersKey = 'upakuy.orders.v1';
function damaged(message) {
    const error = new Error(message + ' Исходная запись не удалена.');
    error.code = 'CORRUPT_STORAGE';
    return error;
}
function readRaw(key) {
    try {
        return localStorage.getItem(key);
    }
    catch {
        throw new Error('Локальные данные повреждены или недоступны. Исходная запись не удалена.');
    }
}
function parse(raw, fallback) {
    if (raw === null)
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        throw damaged('Локальные данные повреждены.');
    }
}
function write(key, value, expectedRaw) {
    if (readRaw(key) !== expectedRaw)
        throw new Error('Данные изменились в другой вкладке. Повторите операцию.');
    try {
        localStorage.setItem(key, JSON.stringify(value));
    }
    catch {
        throw new Error('Не удалось сохранить данные в браузере.');
    }
}
async function assertConfig(c) {
    const error = validateConfiguration(c);
    if (error)
        throw new Error(error);
    await verifyLogo(c.logo);
}
async function decodeConfiguration(raw) {
    if (raw === null)
        return null;
    const row = parse(raw, null);
    try {
        if (!row || row.schemaVersion !== 1 || typeof row.savedAt !== 'string' || !Number.isFinite(Date.parse(row.savedAt)))
            throw new Error();
        await assertConfig(row.configuration);
        return row.configuration;
    }
    catch {
        throw damaged('Сохранённая конфигурация повреждена.');
    }
}
export async function saveConfiguration(c, confirmReplacement) {
    await assertConfig(c);
    const raw = readRaw(configKey);
    try {
        await decodeConfiguration(raw);
    }
    catch (error) {
        if (error.code !== 'CORRUPT_STORAGE' || !confirmReplacement || !confirmReplacement(error.message))
            throw error;
    }
    write(configKey, { schemaVersion: 1, savedAt: new Date().toISOString(), configuration: c }, raw);
    return c;
}
export async function loadConfiguration() {
    return decodeConfiguration(readRaw(configKey));
}
async function decodeOrder(o) {
    if (!o || o.schemaVersion !== 1 || typeof o.id !== 'string' || !o.id.length || typeof o.createdAt !== 'string' || !Number.isFinite(Date.parse(o.createdAt)) || !validDate(o.requestedDate) || !['pickup', 'delivery'].includes(o.deliveryMethod) || (o.status && !['Сохранена', 'Демонстрационная заявка'].includes(o.status)))
        throw new Error();
    await assertConfig(o.configuration);
    // До версии 1.3 тариф не сохранялся явно. Все такие записи относятся к версии 1.
    const version = Object.hasOwn(o, 'tariffVersion') ? o.tariffVersion : 1;
    if (!Number.isInteger(version))
        throw new Error();
    const expected = priceAtVersion(o.configuration, o.deliveryMethod, version);
    if (o.total !== expected.total)
        throw new Error();
    if (Object.hasOwn(o, 'priceSnapshot')) {
        const snapshot = o.priceSnapshot;
        if (!snapshot || typeof snapshot !== 'object' || Object.keys(expected).some(key => snapshot[key] !== expected[key]))
            throw new Error();
    }
    // Старый формат без снимка дополняется только в памяти, без перезаписи записи.
    return { ...o, tariffVersion: version, priceSnapshot: expected };
}
async function readOrders(raw) {
    const rows = parse(raw, []);
    try {
        if (!Array.isArray(rows))
            throw new Error();
        const decoded = await Promise.all(rows.map(decodeOrder));
        if (new Set(decoded.map(o => o.id)).size !== decoded.length)
            throw new Error();
        return decoded;
    }
    catch {
        throw damaged('История заказов повреждена.');
    }
}
export async function getOrders() {
    return readOrders(readRaw(ordersKey));
}
export async function createOrder(c, method, date) {
    await assertConfig(c);
    if (!validDate(date) || date < localDate())
        throw new Error('Дата не должна быть раньше сегодняшней.');
    const raw = readRaw(ordersKey);
    const rows = await readOrders(raw);
    const id = 'UK-' + Date.now().toString(36).toUpperCase() + '-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    const priceSnapshot = calculatePrice(c, method);
    const row = { id, schemaVersion: 1, tariffVersion: currentTariffVersion, createdAt: new Date().toISOString(), configuration: { ...c }, deliveryMethod: method, requestedDate: date, status: 'Сохранена', priceSnapshot, total: priceSnapshot.total };
    write(ordersKey, [row, ...rows], raw);
    return row;
}
export async function deleteOrder(id) {
    const raw = readRaw(ordersKey);
    const rows = await readOrders(raw);
    write(ordersKey, rows.filter(o => o.id !== id), raw);
}
export async function repeatOrder(id) {
    const row = (await getOrders()).find(o => o.id === id);
    if (!row)
        throw new Error('Заявка не найдена.');
    return { ...row.configuration };
}
