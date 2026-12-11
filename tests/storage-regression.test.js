import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultConfig } from '../src/data.js';
import { calculatePrice, localDate, specItems } from '../src/business.js';
import { saveConfiguration, loadConfiguration, getOrders, createOrder, repeatOrder, deleteOrder } from '../src/storage.js';
import { priceAtVersion } from '../src/tariffs.js';
const CONFIG = 'upakuy.config.v1';
const ORDERS = 'upakuy.orders.v1';
function memory() {
    const map = new Map();
    globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
    return map;
}
const configRow = configuration => JSON.stringify({ schemaVersion: 1, savedAt: new Date().toISOString(), configuration });
test('D-01: повреждённая запись сохраняется до явного согласия', async () => {
    const map = memory();
    for (const raw of ['{', 'null', '{}', configRow({ ...defaultConfig, qty: -1 })]) {
        map.set(CONFIG, raw);
        await assert.rejects(() => saveConfiguration(defaultConfig), /поврежден/);
        assert.equal(map.get(CONFIG), raw);
        await assert.rejects(() => saveConfiguration(defaultConfig, () => false), /поврежден/);
        assert.equal(map.get(CONFIG), raw);
        let asked = false;
        await saveConfiguration(defaultConfig, () => { asked = true; return true; });
        assert.ok(asked);
        assert.deepEqual(await loadConfiguration(), defaultConfig);
    }
    await saveConfiguration({ ...defaultConfig, qty: 500 }, () => assert.fail('Валидную запись не нужно подтверждать'));
    assert.equal((await loadConfiguration()).qty, 500);
});
test('D-01: недоступное хранилище не заменяется; изменившаяся запись защищена', async () => {
    const map = memory();
    globalThis.localStorage.getItem = () => { throw Error('denied'); };
    await assert.rejects(() => saveConfiguration(defaultConfig, () => assert.fail('Не подтверждать отказ доступа')), /недоступны/);
    globalThis.localStorage.getItem = key => map.get(key) ?? null;
    map.set(CONFIG, '{');
    await assert.rejects(() => saveConfiguration(defaultConfig, () => { map.set(CONFIG, 'new'); return true; }), /другой вкладке/);
    assert.equal(map.get(CONFIG), 'new');
});
test('D-02: снимок проверяется по каждому полю, повреждённая история не перезаписывается', async () => {
    const map = memory();
    const row = await createOrder(defaultConfig, 'pickup', localDate());
    for (const key of Object.keys(row.priceSnapshot)) {
        const bad = { ...row, priceSnapshot: { ...row.priceSnapshot, [key]: row.priceSnapshot[key] + 1 } };
        const raw = JSON.stringify([bad]);
        map.set(ORDERS, raw);
        await assert.rejects(getOrders, /повреждена/);
        await assert.rejects(() => createOrder(defaultConfig, 'pickup', localDate()), /повреждена/);
        await assert.rejects(() => deleteOrder(row.id), /повреждена/);
        assert.equal(map.get(ORDERS), raw);
    }
    for (const bad of [{ ...row, tariffVersion: 999 }, { ...row, priceSnapshot: null }, { ...row, priceSnapshot: { ...row.priceSnapshot, production: 1, delivery: 10246 } }]) {
        map.set(ORDERS, JSON.stringify([bad]));
        await assert.rejects(getOrders, /повреждена/);
    }
});
test('D-02: совместимость старых заявок, историческая стоимость и повторный расчёт', async () => {
    const map = memory();
    const row = await createOrder(defaultConfig, 'delivery', localDate());
    const { tariffVersion, priceSnapshot, ...legacy } = row;
    const raw = JSON.stringify([legacy]);
    map.set(ORDERS, raw);
    const [restored] = await getOrders();
    assert.equal(restored.tariffVersion, 1);
    assert.deepEqual(restored.priceSnapshot, priceSnapshot);
    assert.equal(map.get(ORDERS), raw);
    assert.equal(priceAtVersion(defaultConfig, 'delivery', 1).total, 11197);
    // История отображает переданный снимок, а не новый расчёт.
    const display = Object.fromEntries(specItems(defaultConfig, 'delivery', { ...priceSnapshot, total: 99999 }));
    assert.match(display['Итого'], /99\s999/);
    assert.deepEqual(calculatePrice(await repeatOrder(row.id), 'delivery'), priceSnapshot);
});
test('D-03: декодирование и размер логотипа проверяются при сохранении и чтении', async () => {
    const map = memory();
    const config = { ...defaultConfig, brand: '', logo: 'data:image/png;base64,YQ==' };
    const originalImage = globalThis.Image;
    try {
        globalThis.Image = class {
            set src(value) { queueMicrotask(() => this.onerror()); }
        };
        const raw = configRow(config);
        map.set(CONFIG, raw);
        await assert.rejects(loadConfiguration, /повреждена/);
        await assert.rejects(() => saveConfiguration(defaultConfig), /повреждена/);
        await assert.rejects(() => saveConfiguration(config), /Изображение повреждено/);
        assert.equal(map.get(CONFIG), raw);
        globalThis.Image = class {
            naturalWidth = 5000;
            naturalHeight = 5000;
            set src(value) { queueMicrotask(() => this.onload()); }
        };
        await assert.rejects(() => saveConfiguration(config), /разрешение/);
        globalThis.Image = class {
            naturalWidth = 20;
            naturalHeight = 20;
            set src(value) { queueMicrotask(() => this.onload()); }
        };
        await saveConfiguration(config);
        assert.deepEqual(await loadConfiguration(), config);
        const row = await createOrder(config, 'pickup', localDate());
        globalThis.Image = class {
            set src(value) { queueMicrotask(() => this.onerror()); }
        };
        await assert.rejects(getOrders, /повреждена/);
        await assert.rejects(() => repeatOrder(row.id), /повреждена/);
    }
    finally {
        globalThis.Image = originalImage;
    }
});
test('D-04: прошлую дату нельзя создать, но исторические заявки доступны', async () => {
    const map = memory();
    await assert.rejects(() => createOrder(defaultConfig, 'pickup', '2000-01-01'), /Дата/);
    assert.equal(map.has(ORDERS), false);
    const row = await createOrder(defaultConfig, 'pickup', localDate());
    map.set(ORDERS, JSON.stringify([{ ...row, requestedDate: '2000-01-01' }]));
    assert.equal((await getOrders())[0].requestedDate, '2000-01-01');
});

test('D-02: при смене действующего тарифа история остаётся по старой версии', async () => {
    const { mkdtemp, cp, readFile, writeFile, rm } = await import('node:fs/promises');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const { pathToFileURL } = await import('node:url');
    const temp = await mkdtemp(join(tmpdir(), 'upakuy-tariff-'));
    try {
        await cp(new URL('../src/', import.meta.url), temp, { recursive: true });
        await writeFile(join(temp, 'package.json'), '{"type":"module"}');
        const map = memory();
        const row = await createOrder(defaultConfig, 'pickup', localDate());
        const oldRaw = map.get(ORDERS);
        const file = join(temp, 'tariffs.js');
        let source = await readFile(file, 'utf8');
        source = source.replace('currentTariffVersion = 1;', 'currentTariffVersion = 2;');
        source = source.replace('const tariffs = {', `const tariffs = { 2: { base: 22, material: { kraft: [105, 115], micro: [125, 140], coated: [140, 160], rigid: [195, 220] }, construction: { mailer: 1, lid: 1.3, magnet: 1.8, drawer: 1.4, shipping: 1.15, folding: .9 }, delivery: 950, discounts: [[249, 1], [250, .93], [500, .85], [Infinity, .75]] },`);
        await writeFile(file, source);
        const newStore = await import(pathToFileURL(join(temp, 'storage.js')).href);
        const newBusiness = await import(pathToFileURL(join(temp, 'business.js')).href);
        const [historic] = await newStore.getOrders();
        assert.equal(historic.total, row.total);
        assert.deepEqual(historic.priceSnapshot, row.priceSnapshot);
        assert.equal(map.get(ORDERS), oldRaw);
        const repeated = await newStore.repeatOrder(row.id);
        const expected = newBusiness.calculatePrice(repeated);
        assert.ok(expected.total > row.total);
        const newRow = await newStore.createOrder(repeated, 'pickup', localDate());
        assert.equal(newRow.tariffVersion, 2);
        assert.equal(newRow.total, expected.total);
        assert.equal((await newStore.getOrders()).length, 2);
    } finally {
        await rm(temp, { recursive: true, force: true });
    }
});
