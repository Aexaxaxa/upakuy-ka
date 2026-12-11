import React from 'react';
import { validateConfiguration, specItems, money, localDate, formData, orderErrors, feedbackErrors, submitFeedback, topics } from './business.js';
import { createOrder, getOrders, deleteOrder, repeatOrder } from './storage.js';
import { PageTitle, ActionLink, Spec, ErrorMessage, SelectField } from './components.jsx';
function FieldError({ errors, name }) { return errors[name] ? <span className="field-error" role="alert" id={`error-${name}`}>
        {errors[name]}
      </span> : null; }
export class Checkout extends React.Component {
    state = { delivery: 'pickup', error: '', errors: {}, result: null };
    submitted = false;
    submit = async (e) => { e.preventDefault(); const form = e.currentTarget; if (this.submitted)
        return; const d = formData(e.currentTarget); const errors = orderErrors(d); const error = validateConfiguration(this.props.config); if (Object.keys(errors).length || error) {
        this.setState({ errors, error });
        return;
    } try {
        this.submitted = true;
        const row = await createOrder(this.props.config, d.delivery, d.date);
        form.reset();
        this.setState({ result: { row, data: d }, error: '', errors: {} });
    }
    catch (e) {
        this.submitted = false;
        this.setState({ error: e.message });
    } };
    render() {
        const c = this.props.config, { delivery, result, error, errors } = this.state;
        return <><PageTitle title="ОФОРМЛЕНИЕ">Проверьте спецификацию и заполните данные заказа.</PageTitle>
    {result ? <section className="result">
          <h2>Заявка {result.row.id} создана</h2>
          <p>Заявка сохранена в этом браузере. Передача производителю не выполняется.</p>
          <Spec items={[['Имя', result.data.name], ['Организация', result.data.company], ['Email', result.data.email], ['Телефон', result.data.phone], ['Получение', result.data.delivery === 'delivery' ? 'Доставка' : 'Самовывоз'], ['Дата', result.data.date], ['Комментарий', result.data.comment || '—'], ['Данные подтверждены', 'Да'], ['Статус', 'Сохранена'], ...specItems(result.row.configuration, result.row.deliveryMethod, result.row.priceSnapshot)]}/>
          <ActionLink to="/orders">Мои заказы →</ActionLink>
        </section> : !c || validateConfiguration(c) ? <div className="empty">
          <p>Сначала настройте упаковку.</p>
          <ActionLink to="/constructor">Открыть конструктор →</ActionLink>
        </div> : <div className="checkout-layout">
          <section className="spec">
            <h2>Спецификация</h2>
            <Spec items={specItems(c, delivery)}/>
            <p className="small">Предварительный расчёт стоимости.</p>
            <a href="#/constructor" className="text-link">Изменить параметры →</a>
          </section>
          <form className="form-sheet" onSubmit={this.submit}>
            <h2>Данные заказа</h2>
            <label>Имя представителя<input 
                name="name" 
                minLength="2" 
                maxLength="80" 
                required 
                aria-invalid={Boolean(errors.name)} 
                aria-describedby={errors.name ? "error-name" : undefined}
              /><FieldError errors={errors} name="name"/></label>
            <label>Организация<input 
                name="company" 
                minLength="2" 
                maxLength="100" 
                required 
                aria-invalid={Boolean(errors.company)} 
                aria-describedby={errors.company ? "error-company" : undefined}
              /><FieldError errors={errors} name="company"/></label>
            <label>Электронная почта<input 
                type="email" 
                name="email" 
                maxLength="120" 
                required 
                aria-invalid={Boolean(errors.email)} 
                aria-describedby={errors.email ? "error-email" : undefined}
              /><FieldError errors={errors} name="email"/></label>
            <label>Телефон<input 
                type="tel" 
                name="phone" 
                pattern="[+0-9\(\) .\-]{10,24}" 
                maxLength="24" 
                required 
                aria-invalid={Boolean(errors.phone)} 
                aria-describedby={errors.phone ? "error-phone" : undefined}
              /><FieldError errors={errors} name="phone"/></label>
            <fieldset>
              <legend>Получение</legend>
              {[['pickup', 'Самовывоз (бесплатно)'], ['delivery', 'Доставка (950 ₽)']].map(([v, t]) => <label className="check" key={v}>
                <input type="radio" name="delivery" value={v} checked={delivery === v} onChange={() => this.setState({ delivery: v })} required/>
                {t}
              </label>)}
            </fieldset>
            <FieldError errors={errors} name="delivery"/>
            <label>Желаемая дата<input 
                name="date" 
                type="date" 
                min={localDate()} 
                required 
                aria-invalid={Boolean(errors.date)} 
                aria-describedby={errors.date ? "error-date" : undefined}
              /><FieldError errors={errors} name="date"/></label>
            <label>Комментарий<textarea 
                name="comment" 
                rows="3" 
                maxLength="500" 
                aria-invalid={Boolean(errors.comment)} 
                aria-describedby={errors.comment ? "error-comment" : undefined}
              /><FieldError errors={errors} name="comment"/></label>
            <p className="small form-note">Заявка сохраняется в этом браузере без передачи данных производителю.</p>
            <label className="check"><input 
                type="checkbox" 
                name="consent" 
                required 
                aria-invalid={Boolean(errors.consent)} 
                aria-describedby={errors.consent ? "error-consent" : undefined}
              />Подтверждаю правильность данных и локальное сохранение заявки</label>
            <FieldError errors={errors} name="consent"/>
            <ErrorMessage message={error}/>
            <button type="submit" className="cta">Сохранить заявку →</button>
          </form>
        </div>}
  </>;
    }
}
export class Orders extends React.Component {
    state = { rows: [], error: '', q: '', sort: 'new' };
    componentDidMount() { this.refresh(); }
    refresh = async () => { try {
        this.setState({ rows: await getOrders(), error: '' });
    }
    catch (e) {
        this.setState({ rows: [], error: e.message });
    } };
    remove = async (id) => { if (!window.confirm(`Удалить заявку ${id}?`))
        return; try {
        await deleteOrder(id);
        this.refresh();
    }
    catch (e) {
        this.setState({ error: e.message });
    } };
    repeat = async (id) => { try {
        this.props.openConfig(await repeatOrder(id));
    }
    catch (e) {
        this.setState({ error: e.message });
    } };
    render() { const { rows, q, sort, error } = this.state; const filtered = rows.filter(o => o.id.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => sort === 'new' ? b.createdAt.localeCompare(a.createdAt) : sort === 'old' ? a.createdAt.localeCompare(b.createdAt) : sort === 'price' ? a.total - b.total : b.total - a.total); return <>
        <PageTitle title="МОИ ЗАКАЗЫ">Сохранённые заявки и спецификации упаковки.</PageTitle>
        <div className="list-head">
          <label>Номер заказа<input type="search" value={q} placeholder="Найти заявку" onChange={e => this.setState({ q: e.target.value })}/></label>
          <SelectField 
            label="Сортировка" 
            value={sort} 
            onChange={v => this.setState({ sort: v })} 
            options={[['new', 'Сначала новые'], ['old', 'Сначала старые'], ['price', 'По стоимости ↑'], ['priceDesc', 'По стоимости ↓']]}
          />
        </div>
        <ErrorMessage message={error}/>
        {!error && !filtered.length && <div className="empty">
          <p>
            {rows.length ? 'Заявки по этому запросу не найдены.' : 'Заказов пока нет.'}
          </p>
          <ActionLink to="/constructor">Создать упаковку →</ActionLink>
        </div>}
        {filtered.map(o => <article key={o.id} className="order-row">
          <div>
            <h2>
              {o.id}
            </h2>
            <p>
              {new Date(o.createdAt).toLocaleString('ru-RU')}
            </p>
            <strong>
              {money(o.total)}
            </strong>
            <p className="small">Сохранена в браузере<br />Желаемая дата: {o.requestedDate}</p>
          </div>
          <details>
            <summary>Спецификация заказа</summary>
            <Spec items={specItems(o.configuration, o.deliveryMethod, o.priceSnapshot)}/>
          </details>
          <div className="order-actions">
            <button className="cta" onClick={() => this.repeat(o.id)}>Повторить →</button>
            <button className="text-link" onClick={() => this.remove(o.id)}>Удалить</button>
          </div>
        </article>)}
      </>; }
}
export class Contacts extends React.Component {
    state = { error: '', errors: {}, result: null };
    submit = e => { e.preventDefault(); const d = formData(e.currentTarget); const errors = feedbackErrors(d); if (Object.keys(errors).length) {
        this.setState({ errors, error: '', result: null });
        return;
    } try {
        const result = submitFeedback(d);
        e.currentTarget.reset();
        this.setState({ result, error: '', errors: {} });
    }
    catch (e) {
        this.setState({ error: e.message, result: null });
    } };
    render() {
        const { errors } = this.state;
        return <>
        <PageTitle title="КОНТАКТЫ">Контактная информация, вопросы об упаковке и обратная связь.</PageTitle>
        <div className="checkout-layout">
          <div className="contacts-column">
            <section className="contact-details" aria-labelledby="contact-heading">
  <h2 id="contact-heading">Связаться с нами</h2>
  <dl className="contact-list">
    <div>
                  <dt>Телефон</dt>
                  <dd>+7 (343) 000-00-00</dd>
                </div>
    <div>
                  <dt>Электронная почта</dt>
                  <dd>hello@upakuy-ka.example</dd>
                </div>
    <div>
                  <dt>Адрес</dt>
                  <dd>г. Екатеринбург,<br />ул. Упаковочная, 12</dd>
                </div>
    <div>
                  <dt>Часы работы</dt>
                  <dd>Пн–Пт, 09:00–18:00<br /><span className="small">Сб–Вс — выходные</span></dd>
                </div>
  </dl>
  <p className="contact-note">Контактные реквизиты приведены для примера.</p>
        </section>
            <section className="faq">
              <h2>Частые вопросы</h2>
              {[['Каков минимальный тираж?', 'От 50 до 2000 экземпляров.'], ['Как рассчитывается стоимость?', 'По размерам, материалу, конструкции, печати, отделке и тиражу. Доставка учитывается в расчёте по тарифу 950 ₽ за заказ.'], ['Можно ли загрузить свой логотип?', 'Да, PNG, JPEG или WebP до 1 МБ. Изображение остаётся в браузере.'], ['Можно ли повторить заказ?', 'Да. В разделе «Мои заказы» выберите нужную заявку и нажмите «Повторить». Параметры откроются в конструкторе.']].map(([q, a]) => <details key={q}>
                <summary>
                  {q}
                </summary>
                <p>
                  {a}
                </p>
              </details>)}
              <div className="contact-info">
                <h2>Подбор упаковки</h2>
                <p>Уточните тип продукции, размеры и планируемый тираж. Эти сведения помогут сформулировать вопрос о материалах, печати или отделке.</p>
                <ActionLink to="/constructor" secondary>Рассчитать стоимость →</ActionLink>
              </div>
            </section>
          </div>
          <form className="form-sheet" onSubmit={this.submit}>
            <h2>Обратная связь</h2>
            <label>Имя<input 
                name="name" 
                minLength="2" 
                maxLength="80" 
                required 
                aria-invalid={Boolean(errors.name)} 
                aria-describedby={errors.name ? "error-name" : undefined}
              /><FieldError errors={errors} name="name"/></label>
            <label>Электронная почта<input 
                name="email" 
                type="email" 
                maxLength="120" 
                required 
                aria-invalid={Boolean(errors.email)} 
                aria-describedby={errors.email ? "error-email" : undefined}
              /><FieldError errors={errors} name="email"/></label>
            <label>Тема<select 
                  name="topic" 
                  defaultValue="" 
                  required 
                  aria-invalid={Boolean(errors.topic)} 
                  aria-describedby={errors.topic ? "error-topic" : undefined}
                >
                <option value="" disabled>Выберите тему</option>
                {topics.map(t => <option key={t}>
                  {t}
                </option>)}
              </select><FieldError errors={errors} name="topic"/></label>
            <label>Сообщение<textarea 
                name="message" 
                minLength="10" 
                maxLength="1000" 
                required 
                rows="5" 
                aria-invalid={Boolean(errors.message)} 
                aria-describedby={errors.message ? "error-message" : undefined}
              /><FieldError errors={errors} name="message"/></label>
            <label className="check"><input 
                type="checkbox" 
                name="consent" 
                required 
                aria-invalid={Boolean(errors.consent)} 
                aria-describedby={errors.consent ? "error-consent" : undefined}
              />Проверил данные для предпросмотра обращения</label>
            <FieldError errors={errors} name="consent"/>
            <ErrorMessage message={this.state.error}/>
            <p className="small form-note">Форма позволяет подготовить обращение без передачи данных.</p>
            <button className="cta" type="submit">Подготовить обращение →</button>
          </form>
        </div>
        {this.state.result && <section className="result" role="status">
          <h2>Обращение подготовлено</h2>
          <Spec items={[['Имя', this.state.result.name], ['Email', this.state.result.email], ['Тема', this.state.result.topic], ['Сообщение', this.state.result.message], ['Подтверждение', 'Да']]}/>
        </section>}
      </>;
    }
}
