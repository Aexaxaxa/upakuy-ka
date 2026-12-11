import React from 'react';
import { defaultConfig, getProductById } from './data.js';
import { Home, Catalog, Product, Materials, Solutions, NotFound } from './catalog.jsx';
import { Constructor } from './constructor.jsx';
import { Checkout, Orders, Contacts } from './orders.jsx';
import { ActionLink } from './components.jsx';
export const routeTable = [['/', 'home', 'Главная'], ['/catalog', 'catalog', 'Каталог'], ['/catalog/:id', 'product', 'Упаковка'], ['/constructor', 'constructor', 'Конструктор'], ['/materials', 'materials', 'Материалы'], ['/solutions', 'solutions', 'Решения'], ['/checkout', 'checkout', 'Оформление заказа'], ['/orders', 'orders', 'Мои заказы'], ['/contacts', 'contacts', 'Контакты'], ['*', 'notfound', 'Страница не найдена']];
const nav = routeTable.filter(([path]) => ['/catalog', '/constructor', '/materials', '/solutions', '/orders', '/contacts'].includes(path));
export class App extends React.Component {
    state = { config: { ...defaultConfig }, checkoutConfig: null };
    setConfig = config => this.setState({ config });
    openConfig = config => { this.setState({ config: { ...config } }, () => this.props.navigate('/constructor')); };
    openCheckout = config => { this.setState({ checkoutConfig: { ...config } }, () => this.props.navigate('/checkout')); };
    componentDidMount() { this.updateMeta(); }
    componentDidUpdate(prev) { if (prev.path !== this.props.path) {
        this.updateMeta();
        window.scrollTo(0, 0);
        if (this.main)
            this.main.focus({ preventScroll: true });
    } }
    updateMeta() { const { page, id } = this.props; const title = page === 'product' ? (getProductById(id)?.title || 'Страница не найдена') : routeTable.find(x => x[1] === page)?.[2] || 'Страница не найдена'; document.title = `${title} — Упакуй-ка!`; const meta = document.querySelector('meta[name=description]'); if (meta)
        meta.content = `${title}. Упакуй-ка! — конструктор индивидуальной упаковки для бизнеса.`; }
    render() { const { page, id } = this.props; const { config, checkoutConfig } = this.state; const pages = { home: <Home openConfig={this.openConfig}/>, catalog: <Catalog />, product: <Product id={id} openConfig={this.openConfig}/>, constructor: <Constructor config={config} setConfig={this.setConfig} openCheckout={this.openCheckout}/>, materials: <Materials />, solutions: <Solutions openConfig={this.openConfig}/>, checkout: <Checkout config={checkoutConfig}/>, orders: <Orders openConfig={this.openConfig}/>, contacts: <Contacts />, notfound: <NotFound /> }; return <div className="site">
        <a href="#main-content" className="skip-link" onClick={e => { e.preventDefault(); this.main.focus(); }}>К содержанию</a>
        <div className="wrap">
          <header className="head">
            <a className="wordmark" href="#/" aria-label="Упакуй-ка! — главная">упакуй-ка<span className="bang">!</span></a>
            <nav className="nav" aria-label="Главное меню">
              {nav.map(([path, key, label]) => <a key={path} href={`#${path}`} aria-current={page === key || page === 'product' && key === 'catalog' ? 'page' : undefined}>
                {label}
              </a>)}
            </nav>
            <ActionLink to="/constructor">Собрать коробку ↗</ActionLink>
          </header>
          <main id="main-content" className={`main page-${page}`} tabIndex="-1" ref={el => { this.main = el; }}>
            {pages[page] || pages.notfound}
          </main>
          <footer className="footer pixel-edge">
            <a className="wordmark" href="#/">упакуй-ка<span className="bang">!</span></a>
            <span>Индивидуальная упаковка для бизнеса</span>
            <span>© Упакуй-ка!, 2026</span>
          </footer>
        </div>
      </div>; }
}
