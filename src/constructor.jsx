import React from 'react';
import { kinds, defaultConfig, printOptions, colors } from './data.js';
import { allowedMaterials, allowedFinishes, normalizeConfig, validateConfiguration, calculatePrice, money, average, loadLogo, specItems } from './business.js';
import { saveConfiguration, loadConfiguration } from './storage.js';
import { PageTitle, SelectField, Dimensions, NumberField, ErrorMessage, ModelPreview, Spec } from './components.jsx';
const steps = ['Конструкция', 'Материал и печать', 'Тираж'];
export class Constructor extends React.Component {
    state = { step: 0, notice: '', error: '', fileStatus: '', busy: false, saved: null };
    fileEpoch = 0;
    componentWillUnmount() { this.fileEpoch++; }
    change = (field, value) => { const { config, notice } = normalizeConfig(this.props.config, { [field]: value }); this.props.setConfig(config); this.setState({ notice, error: '', saved: null }); };
    goStep = (step) => { this.setState({ step, error: '' }); };
    check = () => { const error = validateConfiguration(this.props.config); if (this.state.busy || error) {
        this.setState({ error: error || 'Дождитесь завершения операции.', step: error ? 0 : this.state.step });
        return false;
    } return true; };
    save = async (e) => { e.preventDefault(); if (!this.check())
        return; this.setState({ busy: true }); try {
        const c = await saveConfiguration(this.props.config, message => window.confirm(message + " Заменить повреждённую запись текущими параметрами?"));
        this.setState({ saved: c, notice: 'Конфигурация сохранена в браузере.', error: '' });
    }
    catch (e) {
        this.setState({ error: e.message, saved: null });
    }
    finally {
        this.setState({ busy: false });
    } };
    restore = async () => { if (this.state.busy)
        return; this.setState({ busy: true }); try {
        const c = await loadConfiguration();
        if (!c) {
            this.setState({ notice: 'Сохранённых конфигураций пока нет.', error: '' });
            return;
        }
        this.fileEpoch++;
        this.props.setConfig(c);
        this.setState({ step: 0, saved: null, error: '', notice: 'Конфигурация восстановлена.', fileStatus: c.logo ? 'Логотип восстановлен.' : '', busy: false });
    }
    catch (e) {
        this.setState({ error: e.message });
    }
    finally {
        this.setState({ busy: false });
    } };
    reset = () => { this.fileEpoch++; this.props.setConfig({ ...defaultConfig }); this.setState({ step: 0, saved: null, notice: 'Исходные параметры восстановлены.', error: '', fileStatus: '', busy: false }); };
    chooseFile = async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file)
        return; const epoch = ++this.fileEpoch; this.setState({ busy: true, fileStatus: 'Проверяем изображение…', error: '' }); try {
        const logo = await loadLogo(file);
        if (epoch !== this.fileEpoch)
            return;
        this.props.setConfig({ ...this.props.config, logo, brand: '' });
        this.setState({ busy: false, fileStatus: 'Логотип загружен.', saved: null });
    }
    catch (e) {
        if (epoch === this.fileEpoch)
            this.setState({ busy: false, fileStatus: e.message, error: e.message });
    } };
    clearLogo = () => { this.fileEpoch++; this.props.setConfig({ ...this.props.config, logo: '' }); this.setState({ fileStatus: 'Логотип удалён.', busy: false, saved: null, error: '' }); };
    render() {
        const c = this.props.config, { step, notice, error, fileStatus, busy, saved } = this.state;
        const validation = validateConfiguration(c), price = validation ? null : calculatePrice(c);
        return <>
    <div className="editor-heading">
          <PageTitle title="КОНСТРУКТОР">Настройте упаковку под свой продукт.</PageTitle>
          <a className="text-link" href="#/catalog">← Каталог</a>
        </div>
    <div className="editor">
          <section className="editor-left"><div className="steps" aria-label="Этапы настройки">
              {steps.map((s, i) => <button type="button" key={s} aria-current={i === step ? 'step' : undefined} onClick={() => this.goStep(i)}>
                <span>0{i + 1}</span>
                {s}
              </button>)}
            </div>
      <form 
                className="settings" 
                id="config-form" 
                onSubmit={this.save} 
                onInvalidCapture={e => { const name = e.target.name; this.setState({ step: name === 'qty' ? 2 : 0, error: validateConfiguration(c) || 'Проверьте значения полей.' }); }}
              ><div className="step-heading">
                <span>0{step + 1} / 03</span>
                <h2>
                  {['Форма и размеры', 'Оформление упаковки', 'Количество экземпляров'][step]}
                </h2>
              </div>
        <div className="setting" hidden={step !== 0}>
                <SelectField 
                  label="Тип коробки" 
                  name="kind" 
                  value={c.kind} 
                  options={Object.entries(kinds).map(([v, k]) => [v, k.label])} 
                  onChange={v => this.change('kind', v)}
                />
                <Dimensions config={c} onChange={this.change}/>
                <p className="small">Длина должна быть не меньше ширины. Размеры в миллиметрах.</p>
              </div>
        <div className="setting" hidden={step !== 1}>
                <SelectField 
                  label="Материал и плотность" 
                  name="material" 
                  value={c.material} 
                  options={allowedMaterials(c.kind)} 
                  onChange={v => this.change('material', v)}
                />
                <div className="color-field">
                  <label>Цвет упаковки<input type="color" name="color" value={c.color} onChange={e => this.change('color', e.target.value)}/></label>
                  <div className="color-options" aria-label="Готовые цвета">
                    {colors.map(color => <button 
                      key={color} 
                      type="button" 
                      aria-label={`Цвет ${color}`} 
                      aria-pressed={c.color === color} 
                      style={{ background: color }} 
                      onClick={() => this.change('color', color)}
                    />)}
                  </div>
                </div>
                <SelectField label="Технология печати" name="print" value={c.print} options={printOptions} onChange={v => this.change('print', v)}/>
                <label>Фирменная надпись<input 
                    name="brand" 
                    maxLength="28" 
                    disabled={c.print === '0' || Boolean(c.logo)} 
                    value={c.brand} 
                    onChange={e => this.change('brand', e.target.value)}
                  /></label>
                <label>Логотип (PNG, JPEG, WebP до 1 МБ)<input type="file" accept="image/png,image/jpeg,image/webp" disabled={c.print === '0' || busy} onChange={this.chooseFile}/></label>
                {(fileStatus || c.logo) && <p className="small" role="status">
                  {fileStatus || 'Логотип загружен.'}
                </p>}
                {c.logo && <button type="button" className="text-link" disabled={busy} onClick={this.clearLogo}>Удалить логотип</button>}
                <SelectField 
                  label="Отделка" 
                  name="finish" 
                  value={c.finish} 
                  options={allowedFinishes(c.material)} 
                  onChange={v => this.change('finish', v)}
                />
              </div>
        <div className="setting" hidden={step !== 2}>
                <NumberField field="qty" config={c} onChange={this.change}/>
                <p className="small">Скидки применяются к частям тиража: 0%, 7%, 15%, 25%. Добавление экземпляров не уменьшает общую стоимость.</p>
                {price && <Spec items={[['Базовая цена', money(price.unit)], ['Экономия', money(price.savings)], ['Средняя цена', average(price.average)]]}/>}
              </div>
        <div className="step-actions">
                {step > 0 && <button className="outline" type="button" onClick={() => this.goStep(step - 1)}>← Назад</button>}
                {step < 2 && <button className="cta" type="button" onClick={() => { this.goStep(step + 1); }}>Далее →</button>}
              </div>
        <p className="small" role="status">
                {notice}
              </p><ErrorMessage message={error || validation}/>
      </form></section>
          <ModelPreview config={c}/>
        </div>
    <div className="editor-bar pixel-edge">
          <div>
            <span className="small">СТОИМОСТЬ ТИРАЖА</span>
            <output>
              {price ? money(price.production) : '—'}
            </output>
            {price && <small>{average(price.average)} при тираже {c.qty} шт.</small>}
          </div>
          <div className="editor-commands">
            <button className="text-link" disabled={busy} onClick={this.reset}>Сбросить параметры</button>
            <button className="outline" disabled={busy} onClick={this.restore}>Восстановить</button>
            <button type="submit" form="config-form" className="outline" disabled={busy}>Сохранить</button>
            <button className="cta dark" disabled={!price || busy} onClick={() => { if (this.check())
            this.props.openCheckout(c); }}>Оформить заказ →</button>
          </div>
        </div>
    {saved && <section className="result" role="status">
          <h2>Сохранённая спецификация</h2>
          <Spec items={specItems(saved)}/>
        </section>}
    <p className="small muted">Визуализация и расчёт предварительные.</p>
  </>;
    }
}
