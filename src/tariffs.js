// Зафиксированные тарифы версии 1: не менять при обновлении текущих цен.
export const currentTariffVersion = 1;
const tariffs = {
    1: {
        base: 12,
        material: { kraft: [105, 115], micro: [125, 140], coated: [140, 160], rigid: [195, 220] },
        construction: { mailer: 1, lid: 1.3, magnet: 1.8, drawer: 1.4, shipping: 1.15, folding: .9 },
        delivery: 950,
        discounts: [[249, 1], [250, .93], [500, .85], [Infinity, .75]],
    },
};
export function currentMaterialRate(material, index) {
    return tariffs[currentTariffVersion].material[material][index];
}
export function priceAtVersion(c, method, version) {
    const tariff = tariffs[version];
    if (!Object.hasOwn(tariffs, version))
        throw new Error('Неизвестная версия тарифа.');
    if (!['pickup', 'delivery'].includes(method))
        throw new Error('Неизвестный способ получения.');
    const [m, i] = c.material.split('-');
    const area = 2 * (c.l * c.w + c.l * c.h + c.w * c.h) / 1e6;
    const unit = Math.round(tariff.base + area * tariff.material[m][Number(i)] * tariff.construction[c.kind] + Number(c.print) + Number(c.finish));
    const qty = c.qty;
    let remaining = qty;
    let production = 0;
    for (const [capacity, factor] of tariff.discounts) {
        const count = Math.min(remaining, capacity);
        production += count * Math.round(unit * factor);
        remaining -= count;
    }
    const delivery = method === 'delivery' ? tariff.delivery : 0;
    return { area, unit, production, delivery, total: production + delivery, average: production / qty, savings: unit * qty - production };
}
