import { useEffect, useState } from 'react';

// Dados do negócio: editar aqui
const PHONE = '935 747 760';
const WHATSAPP = '351935747760';
const EMAIL = 'geral@horizonelectrical.pt';

const CONCELHOS = ['Alfândega da Fé','Bragança','Carrazeda de Ansiães','Freixo de Espada à Cinta','Macedo de Cavaleiros','Miranda do Douro','Mirandela','Mogadouro','Torre de Moncorvo','Vila Flor','Vimioso','Vinhais'];
const TIPOS = ['Tomadas ou interruptores','Disjuntor ou quadro elétrico','Iluminação','Falta de energia numa divisão','Termoacumulador ou eletrodoméstico','Outro'];

const ICON = {
  repair: <path d="M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z" />,
  light: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3 11c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a6 6 0 0 0-3-11z" /></>,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5L16 9.5" /></>,
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></>,
};
const SERVICOS = [
  ['repair', 'Reparações e diagnóstico', 'Deteção da origem de avarias e reparação de circuitos, tomadas e interruptores.'],
  ['light', 'Iluminação', 'Substituição e instalação de candeeiros, focos LED, sensores e reguladores.'],
  ['shield', 'Segurança e atualizações', 'Verificação de disjuntores e quadros elétricos, com reposição das condições de segurança.'],
  ['home', 'Pequenas instalações', 'Novos pontos de tomada e de luz em habitações, sem obras de grande dimensão.'],
];
const PASSOS = [
  ['Envio do pedido', 'Preenchimento do formulário ou contacto direto por telefone ou WhatsApp.'],
  ['Orçamento', 'Contacto no mesmo dia útil, com o valor do serviço comunicado antes da deslocação.'],
  ['Intervenção', 'Execução do trabalho, testes de funcionamento e limpeza do local.'],
];
const FAQ = [
  ['Qual o custo da deslocação?', 'O valor é comunicado antes da deslocação, juntamente com o orçamento do serviço.'],
  ['Existe atendimento urgente?', 'Sempre que possível, o atendimento é feito no próprio dia. Basta selecionar "Urgente" no formulário ou contactar por telefone.'],
  ['É emitida fatura?', 'Sim. Todos os serviços incluem fatura.'],
  ['Que tipo de trabalhos são realizados?', 'Pequenas reparações e intervenções em habitações. Obras completas e instalações de grande dimensão não estão incluídas.'],
];

function WaButton({ children = 'Falar por WhatsApp', className = '' }) {
  const msg = encodeURIComponent('Olá, gostaria de pedir um orçamento.');
  return (
    <a className={`wa-btn ${className}`} href={`https://wa.me/${WHATSAPP}?text=${msg}`} target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5z" /><path d="M9 8.5c0 3.2 3.3 6.5 6.5 6.5l1.2-1.6-2.1-1-.9.8c-1-.4-2-1.4-2.4-2.4l.8-.9-1-2.1z" /></svg>
      {children}
    </a>
  );
}

function Logo({ small }) {
  return (
    <a href="#topo" className={'logo' + (small ? ' small' : '')} aria-label="Horizon Electrical">
      <svg viewBox="0 0 120 64" aria-hidden="true">
        <rect x="26" y="4" width="15" height="54" fill="#F8F9FA" />
        <rect x="79" y="4" width="15" height="54" fill="#F8F9FA" />
        <rect x="41" y="26" width="38" height="9" fill="#F8F9FA" />
        <path d="M2 54C32 20 78 14 118 26 74 22 36 30 2 54z" fill="#F4A261" />
      </svg>
      <span><b>HORIZON</b><em>ELECTRICAL</em></span>
    </a>
  );
}

function LeadForm() {
  const [d, setD] = useState({ nome: '', tel: '', concelho: '', tipo: '', urgencia: 'Esta semana', descricao: '', website: '' });
  const [consent, setConsent] = useState(false);
  const [st, setSt] = useState({ status: 'idle', error: '' });
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (!consent) return setSt({ status: 'idle', error: 'É necessário autorizar o contacto para submeter o pedido.' });
    setSt({ status: 'sending', error: '' });
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Não foi possível submeter o pedido.');
      setSt({ status: 'done', error: '' });
    } catch (err) { setSt({ status: 'idle', error: err.message }); }
  }

  if (st.status === 'done') {
    const msg = encodeURIComponent(`Olá, o meu nome é ${d.nome}. Enviei um pedido pelo site (${d.tipo}, ${d.concelho}).`);
    return (
      <div className="card done" role="status" id="pedido">
        <h2>Pedido recebido</h2>
        <p>O contacto será feito para o número <b>{d.tel}</b> no mais curto espaço de tempo. Em caso de urgência, está disponível o contacto direto por WhatsApp.</p>
        <a className="btn wa" href={`https://wa.me/${WHATSAPP}?text=${msg}`}>Contactar por WhatsApp</a>
      </div>
    );
  }
  return (
    <form className="card" onSubmit={submit} id="pedido">
      <h2>Pedido de orçamento</h2>
      <p className="sub">Resposta no mesmo dia útil. Sem compromisso.</p>
      <input className="hp" tabIndex="-1" autoComplete="off" value={d.website} onChange={set('website')} aria-hidden="true" />
      <label>Nome<input required value={d.nome} onChange={set('nome')} autoComplete="name" /></label>
      <div className="row">
        <label>Telemóvel<input required type="tel" inputMode="tel" placeholder="9XX XXX XXX" value={d.tel} onChange={set('tel')} autoComplete="tel" /></label>
        <label>Concelho<select required value={d.concelho} onChange={set('concelho')}><option value="">Selecionar</option>{CONCELHOS.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label>Tipo de serviço<select required value={d.tipo} onChange={set('tipo')}><option value="">Selecionar</option>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Descrição (opcional)<textarea rows="3" value={d.descricao} onChange={set('descricao')} placeholder="Ex.: a tomada da cozinha deixou de funcionar" /></label>
      <fieldset>
        <legend>Prazo pretendido</legend>
        {['Urgente (hoje)', 'Esta semana', 'Sem pressa'].map((u) => (
          <label key={u} className="pill"><input type="radio" name="urg" checked={d.urgencia === u} onChange={() => setD({ ...d, urgencia: u })} /><span>{u.replace(' (hoje)', '')}</span></label>
        ))}
      </fieldset>
      <label className="consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>Autorizo o contacto para resposta a este pedido. Os dados não são partilhados com terceiros.</span></label>
      {st.error && <p className="err" role="alert">{st.error}</p>}
      <button className="btn" disabled={st.status === 'sending'}>{st.status === 'sending' ? 'A enviar…' : 'Enviar pedido'}</button>
    </form>
  );
}

export default function App() {
  const [hideBar, setHideBar] = useState(false);
  useEffect(() => {
    const check = () => {
      const el = document.getElementById('pedido');
      if (!el) return;
      const r = el.getBoundingClientRect();
      setHideBar(r.top < window.innerHeight - 80 && r.bottom > 80);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return (
    <>
      <div className="hero-bg" id="topo">
        <nav className="wrap nav">
          <Logo small />
          <WaButton>WhatsApp</WaButton>
        </nav>
        <header className="wrap hero">
          <div>
            <p className="tag">Make your own horizon.</p>
            <h1>Reparações elétricas residenciais no distrito de Bragança.</h1>
            <p className="lead">Diagnóstico, reparação e substituição de componentes elétricos em habitações, com orçamento prévio e trabalho garantido.</p>
            <div className="hero-cta"><a className="btn-cta" href="#pedido">Pedir orçamento</a><WaButton className="dark">WhatsApp</WaButton></div>
            <ul className="ticks"><li>Valor comunicado antes do início do trabalho</li><li>Atendimento em todos os concelhos do distrito</li><li>Fatura e garantia em todos os serviços</li></ul>
          </div>
          <LeadForm />
        </header>
      </div>

      <main>
        <section className="wrap"><h2 className="t">Serviços</h2>
          <div className="grid">{SERVICOS.map(([i, t, s]) => (
            <article key={t} className="svc">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#F4A261" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[i]}</svg>
              <h3>{t}</h3><p>{s}</p>
            </article>))}
          </div>
          <p className="note">Serviço dedicado a pequenas reparações residenciais. Obras completas e instalações de grande dimensão não estão incluídas.</p>
        </section>

        <section className="band"><div className="wrap"><h2 className="t">Como funciona</h2>
          <ol className="steps">{PASSOS.map(([t, s]) => <li key={t}><h3>{t}</h3><p>{s}</p></li>)}</ol>
        </div></section>

        <section className="wrap"><h2 className="t">Zona de atuação</h2>
          <div className="chips">{CONCELHOS.map((c) => <span key={c}>{c}</span>)}</div>
        </section>

        <section className="wrap"><h2 className="t">Perguntas frequentes</h2>
          <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>
      </main>

      <footer className="foot"><div className="wrap">
        <Logo small />
        <p>Eletricidade residencial · Distrito de Bragança<br />{EMAIL}</p>
        <WaButton className="foot-wa">Falar por WhatsApp</WaButton>
      </div></footer>
      <div className={`bar${hideBar ? ' hide' : ''}`}><a className="btn-cta" href="#pedido">Pedir orçamento</a><WaButton className="dark">WhatsApp</WaButton></div>
    </>
  );
}
