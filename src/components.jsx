import React from 'react';
import { kinds, limits, defaultConfig } from './data.js';
import { validateConfiguration } from './business.js';
export function ActionLink({ to, children, secondary = false, className = '' }) {
    return <a className={`${secondary ? 'outline' : 'cta'} ${className}`} href={`#${to}`}>
        {children}
      </a>;
}
export function PageTitle({ title, children }) { return <div className="page-title">
        <h1>
          {title}
        </h1>
        {children && <p>
          {children}
        </p>}
      </div>; }
export function ErrorMessage({ message }) { return message ? <p className="error" role="alert">
        {message}
      </p> : null; }
export function Spec({ items }) { return <dl className="spec-list">
        {items.map(([a, b], i) => <React.Fragment key={i}>
          <dt>
            {a}
          </dt>
          <dd>
            {b}
          </dd>
        </React.Fragment>)}
      </dl>; }
export function SelectField({ label, value, onChange, options, name, includeAll = false }) { return <label>
        {label}
        <select aria-label={label} name={name} value={value} onChange={e => onChange(e.target.value)}>
          {includeAll && <option value="">Все</option>}
          {options.map(([v, t]) => <option key={v} value={v}>
            {t}
          </option>)}
        </select>
      </label>; }
export function NumberField({ field, config, onChange }) { const [min, max] = limits[field]; return <label>
        {{ l: 'Длина, мм', w: 'Ширина, мм', h: 'Высота, мм', qty: 'Тираж, шт.' }[field]}
        <input 
          name={field} 
          type="number" 
          min={min} 
          max={max} 
          step="1" 
          required 
          value={Number.isNaN(config[field]) ? '' : config[field]} 
          onChange={e => onChange(field, e.target.valueAsNumber)}
        />
      </label>; }
export function Dimensions({ config, onChange }) { return <div className="fields">
        {['l', 'w', 'h'].map(field => <NumberField key={field} field={field} config={config} onChange={onChange}/>)}
      </div>; }
export const dimensionText = c => `${c.l} × ${c.w} × ${c.h} мм`;
// Compact orthographic illustration for catalog and quick calculation. All graphics describe products.
export function BoxSketch({ config: c }) {
    const safe = validateConfiguration(c) ? defaultConfig : c;
    const scale = Math.min(155 / (safe.l + safe.w * .55), 95 / (safe.h + safe.w * .28));
    const a = safe.l * scale, b = safe.w * scale * .55, h = safe.h * scale, d = b * .5, x = (230 - a - b) / 2, y = (150 + d - h) / 2;
    const points = (...p) => p.map(([x, y]) => `${x},${y}`).join(' ');
    const top = points([x, y], [x + b, y - d], [x + a + b, y - d], [x + a, y]);
    const front = points([x, y], [x + a, y], [x + a, y + h], [x, y + h]);
    const side = points([x + a, y], [x + a + b, y - d], [x + a + b, y - d + h], [x + a, y + h]);
    return <svg className="box-sketch" viewBox="0 0 230 150" role="img" aria-label={`${kinds[safe.kind].label}: ${dimensionText(safe)}`}>
    <g stroke="#171717" strokeWidth="1.3" strokeLinejoin="round">
      <polygon points={top} fill={safe.color}/><polygon points={front} fill={safe.color}/><polygon points={side} fill={safe.color}/><polygon points={top} fill="#fff" opacity=".17" stroke="none"/><polygon points={side} fill="#000" opacity=".17" stroke="none"/>
      {safe.kind === 'mailer' && <path d={`M${x} ${y + Math.min(h * .18, 9)}h${a}l${b} ${-d} M${x + a * .35} ${y + 2}q${a * .15} 11 ${a * .3} 0`} fill="none"/>}
      {safe.kind === 'lid' && <g>
            <polygon points={points([x - 3, y - 2], [x + a + 3, y - 2], [x + a + 3, y + h * .32], [x - 3, y + h * .32])} fill={safe.color}/>
            <path d={`M${x + a + 3} ${y + h * .32}l${b} ${-d}`} fill="none"/>
          </g>}
      {safe.kind === 'magnet' && <path d={`M${x} ${y + Math.min(h * .65, 24)}h${a} M${x + a * .45} ${y + h * .55}h${a * .1}`} fill="none" strokeWidth="2"/>}
      {safe.kind === 'drawer' && <g>
            <path d={`M${x + a + 3} ${y + 3}l${b - 7} ${-d + 5}v${h - 7}l${-b + 7} ${d - 5}Z`} fill="#fff" opacity=".7"/>
            <path d={`M${x + a + b * .4} ${y + h * .5 - d * .4}l${b * .22} ${-d * .22}`} strokeWidth="3"/>
          </g>}
      {safe.kind === 'shipping' && <polygon points={points([x + a * .46, y], [x + a * .54, y], [x + a * .54 + b, y - d], [x + a * .46 + b, y - d])} fill="#c09b61"/>}
      {safe.kind === 'folding' && <path 
            d={`M${x + b * .25} ${y - d * .25}L${x + a + b * .25} ${y - d * .25} M${x + a * .38} ${y}q${a * .12} 9 ${a * .24} 0`} 
            fill="none"
          />}
    </g>
  </svg>;
}
// CSS cuboids are defined by three true dimensions. Secondary solids represent lid, tray, flap or tape.
function Cuboid({ a, b, h, color, offset = [0, 0, 0], kind, brand = '', logo = '', openEnd = false, openTop = false, extraClass = '' }) {
    const face = (name, w, height, transform, content) => <div className={`face ${name}`} style={{ width: w, height, left: -w / 2, top: -height / 2, transform, backgroundColor: color }}>
        {content}
      </div>;
    const inkColor = parseInt(color.slice(1, 3), 16) * .299 + parseInt(color.slice(3, 5), 16) * .587 + parseInt(color.slice(5, 7), 16) * .114 < 115 ? '#fff' : '#171717';
    const mark = logo ? <img className="brand-image" src={logo} alt="Логотип"/> : brand ? <span className="brand-mark" style={{ color: inkColor }}>
        {brand}
      </span> : null;
    return <div className={`cuboid ${extraClass}`} style={{ transform: `translate3d(${offset[0]}px,${offset[1]}px,${offset[2]}px)` }}>
    {face('front', a, h, `translateZ(${b / 2}px)`, kind === 'mailer' ? <>
          <i className="fold-line"/>
          <i className="lock-notch"/>
        </> : kind === 'magnet' ? <i className="magnet-line"/> : kind === 'folding' ? <i className="tuck-line"/> : null)}
    {face('back', a, h, `rotateY(180deg) translateZ(${b / 2}px)`)}
    {!openEnd && face('right', b, h, `rotateY(90deg) translateZ(${a / 2}px)`)}
    {face('left', b, h, `rotateY(-90deg) translateZ(${a / 2}px)`)}
    {!openTop && face('top', a, b, `rotateX(90deg) translateZ(${h / 2}px)`, <>
          {kind === 'shipping' && <i className="tape"/>}
          {kind === 'folding' && <i className="top-fold"/>}
          {mark}
        </>)}
    {face('bottom', a, b, `rotateX(-90deg) translateZ(${h / 2}px)`)}
  </div>;
}
export class ModelPreview extends React.Component {
    constructor(props) { super(props); this.state = { angle: -34, zoom: 1, width: 500 }; this.viewport = { current: null }; }
    componentDidMount() { const measure = () => { if (this.viewport.current)
        this.setState({ width: this.viewport.current.clientWidth }); }; this.measure = measure; measure(); if (typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(measure);
        this.observer.observe(this.viewport.current);
    }
    else
        window.addEventListener('resize', measure); }
    componentWillUnmount() { if (this.observer)
        this.observer.disconnect();
    else
        window.removeEventListener('resize', this.measure); }
    render() {
        const c = this.props.config;
        const safe = validateConfiguration(c) ? defaultConfig : c;
        const { angle, zoom, width } = this.state;
        const scale = Math.min((width - 34) / (safe.l + safe.w * .75 + safe.l * .25), 195 / (safe.h + safe.w * .43), 1.2) * .9;
        const a = safe.l * scale, b = safe.w * scale, h = safe.h * scale;
        const print = safe.print === '0' ? {} : { brand: safe.brand, logo: safe.logo };
        const base = { a, b, h, color: safe.color, kind: safe.kind };
        let geometry;
        switch (safe.kind) {
            case 'lid':
                geometry = <>
        <Cuboid {...base} h={h * .76} offset={[0, h * .12, 0]}/>
        <Cuboid {...base} a={a + 5} b={b + 5} h={h * .27} offset={[0, -h * .385, 0]} {...print}/>
      </>;
                break;
            case 'magnet':
                geometry = <>
        <Cuboid {...base} h={h * .93} offset={[0, h * .035, 0]}/>
        <Cuboid {...base} a={a + 3} b={b + 3} h={Math.max(3, h * .07)} offset={[0, -h * .465, 0]} {...print}/>
        <Cuboid a={a + 3} b={3} h={h * .48} color={safe.color} offset={[0, -h * .26, b / 2 + 2]} extraClass="magnet-flap"/>
      </>;
                break;
            case 'drawer':
                geometry = <>
        <Cuboid {...base} openEnd {...print}/>
        <Cuboid a={a * .44} b={b * .91} h={h * .86} color="#e9e7e1" offset={[a * .47, 0, 0]} openTop/>
        <Cuboid a={4} b={b * .97} h={h * .92} color={safe.color} offset={[a * .69, 0, 0]}/>
        <Cuboid a={4} b={b * .2} h={5} color="#171717" offset={[a * .71, 0, 0]}/>
      </>;
                break;
            default: geometry = <Cuboid {...base} {...print}/>;
        }
        return <section className="preview" aria-label="Пространственная модель упаковки">
        <div className="topline">
          <span>
            {kinds[safe.kind].label}
          </span>
          <span>3D / Предпросмотр</span>
        </div>
        <div className="viewport" ref={el => { this.viewport.current = el; }}>
      <div className="scene" style={{ transform: `rotateX(-27deg) rotateY(${angle}deg) scale(${zoom})` }}>
            {geometry}
          </div>
      {validateConfiguration(c) && <span className="preview-note">Пример до исправления параметров</span>}
    </div>
        <div className="bottomline">
          <span>
            {dimensionText(safe)}
          </span>
          <div className="view-tools">
            <button type="button" aria-label="Повернуть влево" onClick={() => this.setState(s => ({ angle: s.angle - 30 }))}>↶</button>
            <button type="button" aria-label="Повернуть вправо" onClick={() => this.setState(s => ({ angle: s.angle + 30 }))}>↷</button>
            <button 
                type="button" 
                aria-label="Уменьшить" 
                disabled={zoom <= .65} 
                onClick={() => this.setState(s => ({ zoom: Math.max(.65, s.zoom - .15) }))}
              >−</button>
            <button 
                type="button" 
                aria-label="Увеличить" 
                disabled={zoom >= 1.35} 
                onClick={() => this.setState(s => ({ zoom: Math.min(1.35, s.zoom + .15) }))}
              >+</button>
            <button type="button" onClick={() => this.setState({ angle: -34, zoom: 1 })}>Сброс вида</button>
          </div>
        </div>
      </section>;
    }
}
