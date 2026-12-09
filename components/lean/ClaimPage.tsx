import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { HeadSEO, updatePageSEO } from '../../utils/seo';
import { FORMSPREE_ENDPOINT } from '../ContactCTA';
import { ProtectedForm } from '../ProtectedForm';
import { CLAIMS, ClaimKey, SITE_URL } from '../../site-map';
import { JsonLd, Photo, rich, trackCheckout } from './Blocks';

// A client result card: who, the result in big type, a line or a quote, and their photo when we have one.
export interface Result { who: string; role: string; win: string; say?: string; img?: string; logo?: string }

// One block of a service page. Headings are the questions buyers ask; `answer` is the one bold line under it.
export type Block =
  | { kind: 'results'; id?: string; h2: string; answer?: string; items: Result[]; after?: string }
  | { kind: 'text'; id?: string; h2: string; answer?: string; list?: string[]; lines?: string[]; after?: string; pic?: Photo }
  | { kind: 'steps'; id?: string; h2: string; answer?: string; steps: { h: string; p: string }[]; pic?: Photo }
  | { kind: 'table'; id?: string; h2: string; answer?: string; head: string[]; rows: string[][]; buy?: { label: string; href: string }[]; after?: string }
  | { kind: 'about'; id?: string; h2: string; answer: string; lines: string[] }
  | { kind: 'faq'; id?: string; h2: string; items: { q: string; a: string; id?: string }[] };

export interface PageVersion {
  answer: string; // the one line under the H1, first person
  blocks: Block[];
}

export interface ClaimContent {
  claim: ClaimKey;
  path: string;
  title: string; // keyword | benefit (brand suffix is added centrally)
  description: string;
  h1: string;
  photo: Photo; // share image
  hero?: Photo; // the page's main picture, shown under the facts strip (made for the page; the main Google Images picture)
  glance: [string, string][]; // four facts under the hero
  serviceType: string;
  primary?: { label: string; href: string; external?: boolean };
  formSubject: string;
  formService: string;
  formTitle: string;
  formBody: string;
  versions: { A: PageVersion; C: PageVersion };
  pick: 'A' | 'C';
}

const FACES = ['yonatan', 'brett', 'sean', 'behfar'];
const ME: Photo = { src: '/images/zechariah-tokar-outdoors.webp', alt: 'Zechariah Tokar', w: 640, h: 800 };

const RbBtn: React.FC<{ href: string; children: React.ReactNode; ghost?: boolean; external?: boolean }> = ({ href, children, ghost, external }) => {
  const cls = `btn ${ghost ? 'ghost' : 'fill'}`;
  if (href.startsWith('/')) return <NavLink className={cls} to={href}>{children}</NavLink>;
  return <a className={cls} href={href} onClick={() => trackCheckout(href)} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
};

const Head2: React.FC<{ h2: string; answer?: string; wide?: boolean }> = ({ h2, answer, wide }) => (
  <>
    <h2>{h2}</h2>
    {answer && <p className={`ans ${wide ? 'widea' : ''}`}>{rich(answer)}</p>}
  </>
);

// A picture made for this section (a graphic or screenshot), full width under the section so the words in it stay readable.
// A real <img> with its own file name, so Google Images can read it.
const Pic: React.FC<{ p: Photo; eager?: boolean; cls?: string }> = ({ p, eager, cls }) => {
  const small = p.src.replace(/-1600\.webp$/, '-800.webp');
  // Made-for-page graphics also come in a tall phone version (900x1200, bigger type): name-m.webp.
  const tall = /-1600\.webp$/.test(p.src) ? p.src.replace(/-1600\.webp$/, '-m.webp') : '';
  return (
    <figure className={cls || 'pic'}>
      <picture>
      {tall && <source media="(max-width: 700px)" srcSet={tall} width={900} height={1200} />}
      <img src={p.src} srcSet={small !== p.src ? `${small} 800w, ${p.src} 1600w` : undefined} sizes="(max-width: 900px) 100vw, 1100px"
        alt={p.alt} width={p.w} height={p.h} loading={eager ? 'eager' : 'lazy'} decoding="async" {...(eager ? { fetchpriority: 'high' } : {})} />
      </picture>
      {p.caption && <figcaption>{p.caption}</figcaption>}
    </figure>
  );
};

export const renderBlock = (b: Block, i: number) => {
  switch (b.kind) {
    case 'results':
      return (
        <section key={i} id={b.id} className="sec"><div className="wrap">
          <Head2 h2={b.h2} answer={b.answer} wide />
          <div className="cards">
            {b.items.map((r, n) => (
              <article key={r.who + r.win} className={`card ${n === 0 ? 'wide' : ''} ${r.img || r.logo ? '' : 'noimg'}`}>
                <div className="txt">
                  <p className="who"><b>{r.who}</b> {r.role}</p>
                  <p className="win">{r.win}</p>
                  {r.say && <p className="say">{r.say}</p>}
                </div>
                {r.img && <img src={r.img} alt={r.who} width={360} height={450} loading="lazy" decoding="async" />}
                {r.logo && <img className="logo" src={r.logo} alt={r.who} width={392} height={120} loading="lazy" decoding="async" />}
              </article>
            ))}
          </div>
          {b.after && <p className="after">{rich(b.after)}</p>}
        </div></section>
      );
    case 'text':
      return (
        <section key={i} id={b.id} className="sec"><div className="wrap cols">
          <div><Head2 h2={b.h2} answer={b.answer} /></div>
          <div>
            {b.list && <ul className="ticks">{b.list.map((t) => <li key={t}>{rich(t)}</li>)}</ul>}
            {b.lines && <div className="plain">{b.lines.map((t) => <p key={t}>{rich(t)}</p>)}</div>}
            {b.after && <p className="after">{rich(b.after)}</p>}
          </div>
        </div>{b.pic && <div className="wrap"><Pic p={b.pic} /></div>}</section>
      );
    case 'steps':
      return (
        <section key={i} id={b.id} className="sec"><div className="wrap cols">
          <div><Head2 h2={b.h2} answer={b.answer} /></div>
          <ol className="steps">{b.steps.map((s) => <li key={s.h}><h3>{s.h}</h3><p>{rich(s.p)}</p></li>)}</ol>
        </div>{b.pic && <div className="wrap"><Pic p={b.pic} /></div>}</section>
      );
    case 'table':
      return (
        <section key={i} id={b.id} className="sec"><div className="wrap">
          <Head2 h2={b.h2} answer={b.answer} wide />
          <div className="tbl"><table>
            <thead><tr>{b.head.map((h, n) => <th key={n} scope="col">{h}</th>)}</tr></thead>
            <tbody>{b.rows.map((r, n) => <tr key={n}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{rich(c)}</th> : <td key={j}>{rich(c)}</td>))}</tr>)}</tbody>
          </table></div>
          {b.buy && <div className="actions left">{b.buy.map((x, n) => <RbBtn key={x.href} href={x.href} ghost={n > 0} external>{x.label}</RbBtn>)}</div>}
          {b.after && <p className="after">{rich(b.after)}</p>}
        </div></section>
      );
    case 'about':
      return (
        <section key={i} id={b.id} className="photo"><div className="wrap photo-grid">
          <img src={ME.src} alt={ME.alt} width={ME.w} height={ME.h} loading="lazy" decoding="async" />
          <div><Head2 h2={b.h2} answer={b.answer} />{b.lines.map((t) => <p key={t}>{rich(t)}</p>)}</div>
        </div></section>
      );
    case 'faq':
      return (
        <section key={i} id={b.id} className="sec"><div className="wrap">
          <h2>{b.h2}</h2>
          <div className="faq">{b.items.map((f) => <div key={f.q} id={f.id}><h3>{f.q}</h3><p>{rich(f.a)}</p></div>)}</div>
        </div></section>
      );
    default:
      return null;
  }
};

// The other main service pages, one line each (the only sideways links a main page carries).
const Siblings: React.FC<{ current: ClaimKey }> = ({ current }) => (
  <section className="sec"><div className="wrap">
    <h2>Other ways I get you found</h2>
    <div className="sibs">
      {(Object.keys(CLAIMS) as ClaimKey[]).filter((k) => k !== current).map((k) => (
        <NavLink key={k} to={CLAIMS[k].path} className="sib"><b>{CLAIMS[k].label}</b><span>{CLAIMS[k].line}</span></NavLink>
      ))}
    </div>
  </div></section>
);

// The green ball (his pick 2026-11-18, ideas page round 2): it draws a winding route down the right edge of the screen as the page scrolls.
// Each section of the page is a stop that lights up when the ball passes it. Before the first scroll the ball bobs to invite scrolling.
// Decorative only: no pointer events, hidden from assistive tech.
export const ScrollOrb: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const svg = el?.querySelector('svg');
    const track = el?.querySelector<SVGPathElement>('.track');
    const done = el?.querySelector<SVGPathElement>('.done');
    const stops = el?.querySelector('g');
    const ball = el?.querySelector('.ball');
    if (!el || !svg || !track || !done || !stops || !ball) return;
    let raf = 0;
    let len = 0;
    let marks: [number, Element][] = [];
    const span = () => document.documentElement.scrollHeight - window.innerHeight;
    const place = () => {
      raf = 0;
      const max = span();
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const pt = track.getPointAtLength(len * p);
      ball.setAttribute('cx', pt.x.toFixed(1));
      ball.setAttribute('cy', pt.y.toFixed(1));
      done.style.strokeDashoffset = `${len * (1 - p)}`;
      marks.forEach(([f, c]) => c.classList.toggle('on', p >= f - 0.004));
      el.classList.toggle('moved', window.scrollY > 40);
    };
    const build = () => {
      const small = window.innerWidth <= 820;
      const w = small ? 11 : 40;
      const amp = small ? 3 : 12;
      const h = Math.max(200, window.innerHeight - 124);
      svg.setAttribute('width', `${w}`);
      svg.setAttribute('height', `${h}`);
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const pts: string[] = [];
      for (let k = 0; k <= 96; k += 1) pts.push(`${(w / 2 + Math.sin((k / 96) * Math.PI * 5) * amp).toFixed(1)} ${(10 + (k / 96) * (h - 20)).toFixed(1)}`);
      const d = `M${pts.join('L')}`;
      track.setAttribute('d', d);
      done.setAttribute('d', d);
      len = track.getTotalLength();
      done.style.strokeDasharray = `${len}`;
      ball.setAttribute('r', small ? '3.5' : '6');
      stops.textContent = '';
      marks = [];
      const max = span();
      let last = 0;
      if (max > 0) el.closest('.rb')?.querySelectorAll('section.sec, section.photo').forEach((s) => {
        const f = Math.min(1, (s.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.5) / max);
        if (f < 0.03 || f - last < 0.035) return;
        last = f;
        const pt = track.getPointAtLength(len * f);
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('class', 'stop');
        c.setAttribute('cx', pt.x.toFixed(1));
        c.setAttribute('cy', pt.y.toFixed(1));
        c.setAttribute('r', small ? '2' : '4');
        stops.appendChild(c);
        marks.push([f, c]);
      });
      el.classList.add('ready');
      place();
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(place); };
    build();
    const later = window.setTimeout(build, 1600);
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', build);
    window.addEventListener('load', build);
    return () => { window.clearTimeout(later); window.removeEventListener('scroll', on); window.removeEventListener('resize', build); window.removeEventListener('load', build); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <div className="orb" ref={ref} aria-hidden="true"><svg><path className="track" /><path className="done" /><g /><circle className="ball" r="6" /></svg></div>;
};

// Motion (his pick 2026-11-18): result cards rise in and their numbers count up once; with a mouse, a green light follows the pointer
// and the card leans toward it (phones get a passing shine in rb.css). Cards stay visible without scripting or with reduced motion.
export const useRise = (c: unknown) => {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.add('anim');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('in');
      const win = e.target.querySelector('.win');
      const text = win?.textContent || '';
      const m = text.match(/\d[\d,]*/);
      const to = m ? Number(m[0].replace(/,/g, '')) : 0;
      if (!win || !m || to < 10) return;
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1300);
        win.textContent = text.replace(m[0], Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US'));
        if (k < 1) requestAnimationFrame(tick); else win.textContent = text;
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.25 });
    const move = (ev: Event) => {
      const e = ev as PointerEvent;
      const card = e.currentTarget as HTMLElement;
      if (e.pointerType !== 'mouse' || !card.classList.contains('in')) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.style.transition = 'transform .15s ease-out';
      card.style.transform = `perspective(1100px) rotateY(${((x - 0.5) * 5).toFixed(2)}deg) rotateX(${((0.5 - y) * 5).toFixed(2)}deg)`;
    };
    const leave = (ev: Event) => {
      const card = ev.currentTarget as HTMLElement;
      card.style.transition = 'transform .4s ease-out';
      card.style.transform = '';
    };
    const cards = el.querySelectorAll('.card');
    cards.forEach((n) => { io.observe(n); n.addEventListener('pointermove', move); n.addEventListener('pointerleave', leave); });
    return () => { io.disconnect(); el.classList.remove('anim'); cards.forEach((n) => { n.removeEventListener('pointermove', move); n.removeEventListener('pointerleave', leave); }); };
  }, [c]);
  return root;
};

export const RB_FACES = ['yonatan', 'brett', 'sean', 'behfar'];

export const ClaimPage: React.FC<{ content: ClaimContent; version?: 'A' | 'C'; leaf?: boolean }> = ({ content: c, version, leaf }) => {
  const v = c.versions[version || c.pick];
  useEffect(() => { updatePageSEO({ title: c.title, description: c.description, path: c.path }); }, [c]);
  const root = useRise(c);
  const faq = v.blocks.find((b) => b.kind === 'faq') as Extract<Block, { kind: 'faq' }> | undefined;
  const results = v.blocks.find((b) => b.kind === 'results');
  const primary = c.primary || { label: 'Send your site', href: '#contact' };
  const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '');
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE_URL}${c.path}#service`,
    name: c.h1,
    serviceType: c.serviceType,
    url: `${SITE_URL}${c.path}`,
    description: c.description,
    provider: { '@id': `${SITE_URL}/#organization` },
    areaServed: ['United States', 'United Kingdom', 'Canada', 'Australia'].map((name) => ({ '@type': 'Country', name })),
  };
  const faqSchema = faq && {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: plain(f.a) } })),
  };
  return (
    <div className="rb" ref={root}>
      <HeadSEO title={c.title} description={c.description} path={c.path} image={c.photo.src} />
      <section className="hero"><div className="wrap">
        {leaf && <nav className="crumb" aria-label="Breadcrumb"><NavLink to="/">Home</NavLink><span aria-hidden="true">/</span><NavLink to={CLAIMS[c.claim].path}>{CLAIMS[c.claim].label}</NavLink></nav>}
        <h1 className={c.h1.length > 22 ? 'long' : undefined}>{c.h1}</h1>
        <p className="lead">{rich(v.answer)}</p>
        <div className="actions">
          <RbBtn href={primary.href} external={primary.external}>{primary.label}</RbBtn>
          {results?.id ? <RbBtn href={`#${results.id}`} ghost>See results</RbBtn> : <RbBtn href="#included" ghost>See what you get</RbBtn>}
        </div>
        <p className="faces"><span>{FACES.map((f) => <img key={f} src={`/images/clients/${f}.webp`} alt="" width={40} height={40} />)}</span>Trusted by 45+ brands</p>
        <dl className="glance">{c.glance.slice(0, 4).map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{rich(val)}</dd></div>)}</dl>
        {c.hero && <Pic p={c.hero} eager cls="heropic" />}
      </div></section>
      <ScrollOrb />
      {v.blocks.map(renderBlock)}
      {!leaf && <Siblings current={c.claim} />}
      <section id="contact" className="sec"><div className="wrap cols">
        <div>
          <h2>How do I start?</h2>
          <p className="ans">{c.formTitle}</p>
          <p className="sub">{c.formBody} Want to talk? Message me first. If it’s a fit, I’ll set up a quick call.</p>
        </div>
        <div className="rbform">
          <ProtectedForm
            formspreeEndpoint={FORMSPREE_ENDPOINT}
            subject={c.formSubject}
            submitButtonText="Send your site"
            showMessage
            messageLabel="What do you want to be found for?"
            messagePlaceholder="The search or question you want to show up for"
            extraFields={<input type="hidden" name="service" value={c.formService} />}
          />
        </div>
      </div></section>
      <JsonLd data={schema} />
      {faqSchema && <JsonLd data={faqSchema} />}
    </div>
  );
};
