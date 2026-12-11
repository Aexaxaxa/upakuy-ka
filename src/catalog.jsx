import React from 'react';
import { kinds, materials, products, solutions, getProductById, defaultConfig } from './data.js';
import { money, average, calculatePrice, validateConfiguration, materialName, allowedMaterials } from './business.js';
import { ActionLink, PageTitle, BoxSketch, Dimensions, NumberField, ErrorMessage, SelectField, Spec, dimensionText } from './components.jsx';
export class Home extends React.Component {
    state = { config: { ...defaultConfig, color: '#efefeb' } };
    change = (field, value) => this.setState(s => ({ config: { ...s.config, [field]: value } }));
    render() {
        const c = this.state.config, error = validateConfiguration(c), p = error ? null : calculatePrice(c);
        return <>
    <section className="hero">
          <h1>УПАКУЙ-КА<span className="bang">!</span></h1>
          <div className="hero-bottom">
            <p className="hero-side">Индивидуальная упаковка<br />для малого бизнеса и брендов.</p>
            <p className="hero-copy">Коробки по вашим размерам.<br />С вашим дизайном.</p>
            <p className="hero-meta"><strong>50–2000 шт.</strong><br />Размер тиража</p>
          </div>
        </section>
    <section className="quick-area pixel-edge">
          <div>
            <h2>РАССЧИТАЙТЕ<br />ТИРАЖ</h2>
            <p className="small">Самосборная коробка из крафтового картона с одноцветной печатью.</p>
            <form onSubmit={e => { e.preventDefault(); if (!error)
            this.props.openConfig(c); }}>
              <Dimensions config={c} onChange={this.change}/>
              <div className="quick-row">
                <NumberField field="qty" config={c} onChange={this.change}/>
                <div>
                  <span className="small">Предварительная стоимость</span>
                  <output>
                    {p ? money(p.production) : '—'}
                  </output>
                </div>
              </div>
              <ErrorMessage message={error}/>
              <button className="cta dark" type="submit">Настроить упаковку ↗</button>
            </form>
          </div>
          <div className="quick-model">
            <BoxSketch config={c}/>
            <div className="caption">
              <span>Самосборная коробка</span>
              <span>
                {error ? 'Проверьте размеры' : dimensionText(c)}
              </span>
            </div>
          </div>
        </section>
    <section className="collection">
          <div>
            <h2>КАТАЛОГ</h2>
            <p>Шесть конструкций. Выберите подходящую и настройте её под свой продукт.</p>
            <a className="text-link" href="#/catalog">Весь каталог →</a>
          </div>
          <div className="type-list">
            {Object.entries(kinds).map(([k, info], i) => <a key={k} href={`#/catalog/${k}-2`}>
              <span className="num">0{i + 1}</span>
              <strong>
                {info.label}
              </strong>
              <span>
                {info.purpose}
              </span>
              <span aria-hidden="true">↗</span>
            </a>)}
          </div>
        </section>
    <section className="collection material-overview">
          <div>
            <h2>МАТЕРИАЛЫ</h2>
            <p>Выбор зависит от конструкции коробки.</p>
            <a className="text-link" href="#/materials">Все материалы →</a>
          </div>
          <dl>
            {Object.entries(materials).map(([key, m]) => <div key={key}>
              <dt>
                {m.name}
              </dt>
              <dd>
                {m.variants.map(v => v[0]).join(' / ')}
              </dd>
            </div>)}
          </dl>
        </section>
  </>;
    }
}
export class Catalog extends React.Component {
    state = { search: '', kind: '', material: '', purpose: '', sort: 'name' };
    change = (key, value) => this.setState({ [key]: value });
    render() {
        const s = this.state;
        const q = s.search.trim().toLocaleLowerCase('ru');
        const list = products.filter(p => (p.title + ' ' + p.description).toLocaleLowerCase('ru').includes(q) && (!s.kind || p.config.kind === s.kind) && (!s.material || p.config.material.split('-')[0] === s.material) && (!s.purpose || p.purpose === s.purpose));
        list.sort((a, b) => { if (s.sort === 'name' || s.sort === 'nameDesc')
            return a.title.localeCompare(b.title, 'ru') * (s.sort === 'name' ? 1 : -1); return (calculatePrice(a.config).average - calculatePrice(b.config).average) * (s.sort === 'price' ? 1 : -1); });
        return <>
        <PageTitle title="КАТАЛОГ">18 вариантов. Выберите основу для своей упаковки.</PageTitle>
        <div className="catalog-layout">
          <aside className="filters pixel-side">
            <label>Поиск<input type="search" value={s.search} onChange={e => this.change('search', e.target.value)} placeholder="Название или описание"/></label>
            <SelectField 
              label="Конструкция" 
              value={s.kind} 
              onChange={v => this.change('kind', v)} 
              options={Object.entries(kinds).map(([k, v]) => [k, v.label])} 
              includeAll
            />
            <SelectField 
              label="Материал" 
              value={s.material} 
              onChange={v => this.change('material', v)} 
              options={Object.entries(materials).map(([k, v]) => [k, v.name])} 
              includeAll
            />
            <SelectField 
              label="Назначение" 
              value={s.purpose} 
              onChange={v => this.change('purpose', v)} 
              options={[...new Set(products.map(p => p.purpose))].map(v => [v, v])} 
              includeAll
            />
            <button className="outline" onClick={() => this.setState({ search: '', kind: '', material: '', purpose: '', sort: 'name' })}>Сбросить фильтры</button>
          </aside>
          <section>
            <div className="list-head">
              <span role="status">Найдено: {list.length}</span>
              <SelectField 
                label="Сортировка" 
                value={s.sort} 
                onChange={v => this.change('sort', v)} 
                options={[['name', 'Название А–Я'], ['nameDesc', 'Название Я–А'], ['price', 'Цена по возрастанию'], ['priceDesc', 'Цена по убыванию']]}
              />
            </div>
            {list.length ? list.map(p => <article className="product-row" key={p.id}>
              <a className="product-picture" href={`#/catalog/${p.id}`}>
                <BoxSketch config={p.config}/>
              </a>
              <div>
                <h2>
                  <a href={`#/catalog/${p.id}`}>
                    {p.title}
                  </a>
                </h2>
                <p>
                  {p.description}
                </p>
                <small>{dimensionText(p.config)}, {materialName(p.config.material)}. {p.purpose}.</small>
              </div>
              <div className="product-price">
                <strong>
                  {average(calculatePrice(p.config).average)}
                </strong>
                <small>При тираже 250 шт.</small>
                <a className="text-link" href={`#/catalog/${p.id}`}>Подробнее →</a>
              </div>
            </article>) : <div className="empty">По вашему запросу упаковка не найдена. Измените условия поиска.</div>}
          </section>
        </div>
      </>;
    }
}
export function Product({ id, openConfig }) { const p = getProductById(id); if (!p)
    return <NotFound />; const c = p.config; return <>
        <a className="text-link" href="#/catalog">← Каталог</a>
        <PageTitle title={p.title.split(' / ')[0].toUpperCase()}>{p.title.split(' / ')[1]}, {p.purpose.toLowerCase()}</PageTitle>
        <div className="detail-layout">
          <div className="detail-figure pixel-edge">
            <BoxSketch config={c}/>
          </div>
          <section>
            <h2>
              {p.title}
            </h2>
            <p>
              {p.description}
            </p>
            <Spec items={[['Размеры', dimensionText(c)], ['Материал', materialName(c.material)], ['Назначение', p.purpose], ['Допустимые материалы', [...new Set(allowedMaterials(c.kind).map(([v]) => materials[v.split('-')[0]].name))].join(', ')], ['Брендирование', 'Фирменная надпись или логотип; одноцветная и полноцветная печать'], ['Средняя цена при 250 шт.', average(calculatePrice(c).average)], ['Стоимость тиража', money(calculatePrice(c).production)]]}/>
            <button className="cta" onClick={() => openConfig(c)}>Настроить упаковку ↗</button>
          </section>
        </div>
      </>; }
export function Materials() { return <>
        <PageTitle title="МАТЕРИАЛЫ">Сравните свойства и доступные виды отделки.</PageTitle>
        <div className="material-list">
          {Object.entries(materials).map(([key, m]) => <article className="material-row" key={key}>
            <div className={`swatch material-${key}`} role="img" aria-label={`Образец фактуры: ${m.name}`}/>
            <div>
              <h2>
                {m.name}
              </h2>
              <p>
                {m.description}
              </p>
              <p className="small">Подходит: {m.limitation}</p>
            </div>
            <div>
              <Spec items={m.variants.map(([v, p]) => [v, `${p} ₽/м²`])}/>
            </div>
          </article>)}
        </div>
        <ActionLink to="/constructor">Настроить упаковку →</ActionLink>
      </>; }
export function Solutions({ openConfig }) { return <>
        <PageTitle title="РЕШЕНИЯ">Готовые параметры под конкретный продукт. Их можно изменить.</PageTitle>
        <div className="solution-list">
          {solutions.map((s, i) => { const c = { ...getProductById(s.id).config, print: '9', brand: s.brand }; return <article className="solution-row" key={s.id}>
            <span className="solution-index">0{i + 1}</span>
            <div>
              <h2>
                {s.title}
              </h2>
              <p>
                {s.description}
              </p>
              <p className="small">{dimensionText(c)}. {money(calculatePrice(c).production)} за 250 шт.</p>
              <button className="text-link" onClick={() => openConfig(c)}>Открыть в конструкторе →</button>
            </div>
            <BoxSketch config={c}/>
          </article>; })}
        </div>
      </>; }
export function NotFound() { return <>
        <PageTitle title="404">Страница или товар не найдены.</PageTitle>
        <ActionLink to="/">Вернуться на главную →</ActionLink>
      </>; }
