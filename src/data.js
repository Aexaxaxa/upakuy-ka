import { currentMaterialRate } from './tariffs.js';

export const kinds = {
    mailer: { label: 'Самосборная', m: ['kraft', 'micro'], purpose: 'Интернет-магазины', description: 'Коробка с откидной крышкой и замками для отправлений.' },
    lid: { label: 'С крышкой', m: ['kraft', 'micro', 'coated', 'rigid'], purpose: 'Подарки', description: 'Основание и отдельная крышка для подарочной продукции.' },
    magnet: { label: 'На магните', m: ['rigid'], purpose: 'Подарки', description: 'Жёсткая коробка с откидной крышкой и магнитным клапаном.' },
    drawer: { label: 'Пенал', m: ['kraft', 'coated', 'rigid'], purpose: 'Аксессуары', description: 'Выдвижной лоток во внешнем футляре.' },
    shipping: { label: 'Транспортная', m: ['micro'], purpose: 'Доставка', description: 'Коробка с четырьмя закрывающими клапанами.' },
    folding: { label: 'Складная', m: ['kraft', 'coated'], purpose: 'Косметика', description: 'Складная коробка с заправным клапаном.' }
};
export const materials = {
    kraft: { name: 'Крафтовый картон', variants: [['250 г/м²', currentMaterialRate('kraft', 0)], ['300 г/м²', currentMaterialRate('kraft', 1)]], description: 'Натуральная матовая поверхность, одноцветная и полноцветная печать. Без дополнительной отделки.', limitation: 'Самосборная, с крышкой, пенал, складная.' },
    micro: { name: 'Микрогофрокартон', variants: [['1,5 мм', currentMaterialRate('micro', 0)], ['2 мм', currentMaterialRate('micro', 1)]], description: 'Многослойная структура, подходит для отправлений. Печать без ламинации и тиснения.', limitation: 'Самосборная, с крышкой, транспортная.' },
    coated: { name: 'Мелованный картон', variants: [['250 г/м²', currentMaterialRate('coated', 0)], ['350 г/м²', currentMaterialRate('coated', 1)]], description: 'Гладкая поверхность, хорошо подходит для цветной печати. Доступна ламинация.', limitation: 'С крышкой, пенал, складная.' },
    rigid: { name: 'Переплётный картон', variants: [['1,5 мм', currentMaterialRate('rigid', 0)], ['2 мм', currentMaterialRate('rigid', 1)]], description: 'Жёсткая основа, доступна ламинация и тиснение.', limitation: 'С крышкой, на магните, пенал.' }
};
export const defaultConfig = { kind: 'mailer', l: 250, w: 200, h: 100, qty: 250, material: 'kraft-0', color: '#f04f9c', print: '9', finish: '0', brand: 'ВАШ БРЕНД', logo: '' };
export const printOptions = [['0', 'Без печати'], ['9', 'Одноцветная'], ['16', 'Полноцветная']];
export const finishOptions = [['0', 'Без отделки'], ['8', 'Ламинация'], ['18', 'Тиснение']];
export const limits = { l: [100, 450], w: [100, 350], h: [50, 250], qty: [50, 2000] };
export const colors = ['#f04f9c', '#efefeb', '#c4a375', '#69c66c', '#c2d4f3', '#242424'];
export const products = Object.entries(kinds).flatMap(([kind, info], i) => [0, 1, 2].map(j => ({
    id: `${kind}-${j + 1}`, title: `${info.label} / ${['Компакт', 'Стандарт', 'Макси'][j]}`, purpose: info.purpose,
    description: info.description, config: { ...defaultConfig, kind, l: [180, 250, 350][j], w: [120, 200, 260][j], h: [60, 100, 150][j], material: info.m[j % info.m.length] + '-' + (j === 2 ? 1 : 0), color: colors[(i + j) % colors.length], brand: '', print: '0' }
})));
export const solutions = [
    { title: 'Интернет-магазин', description: 'Компактная самосборная коробка для отправлений.', id: 'mailer-2', brand: 'SHOP' },
    { title: 'Косметика', description: 'Складная коробка для косметической продукции.', id: 'folding-1', brand: 'CARE' },
    { title: 'Корпоративные подарки', description: 'Жёсткая коробка с магнитным клапаном.', id: 'magnet-2', brand: 'GIFT' },
    { title: 'Аксессуары', description: 'Выдвижной пенал для небольших изделий.', id: 'drawer-1', brand: 'STUDIO' },
    { title: 'Доставка', description: 'Транспортная коробка для крупных отправлений.', id: 'shipping-3', brand: 'DELIVERY' },
    { title: 'Подарочный набор', description: 'Коробка с отдельной крышкой.', id: 'lid-2', brand: 'SET' }
];
export function getProducts() { return products; }
export function getProductById(id) { return products.find(p => p.id === id); }
