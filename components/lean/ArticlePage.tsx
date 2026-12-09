import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { HeadSEO, updatePageSEO } from '../../utils/seo';
import type { RedditGuide } from '../../content/redditGuides';
import '../../ul-article.css';

// The Unfair Links article layout (house style section 6): back link, H1, banner card, one text column.
// The site's header, footer and the shared page end (author line, Article schema, breadcrumbs) stay as they are.

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

const BudgetTool: React.FC = () => {
  const [budget, setBudget] = useState(100);
  const [days, setDays] = useState(14);
  const [purchase, setPurchase] = useState(false);
  const b = Math.max(0, budget || 0);
  const d = Math.max(0, days || 0);
  return (
    <div className="ul-tool">
      <label>Daily budget ($)<input type="number" min={1} value={budget} onChange={(e) => setBudget(+e.target.value)} /></label>
      <label>Days<input type="number" min={1} value={days} onChange={(e) => setDays(+e.target.value)} /></label>
      <label className="chk"><input type="checkbox" checked={purchase} onChange={(e) => setPurchase(e.target.checked)} /> This is a sales (Purchase) campaign</label>
      <output aria-live="polite">
        <b>{money(b * 1.2)} a day, at most</b>
        Your plan: {money(b * d)} over {d} days. Without a spend cap, Reddit could bill up to {money(b * 1.2)} on any one day. Add a campaign spend cap of {money(b * d)} to stop the total there.
        {purchase && b < 100 && <><br /><br />Reddit suggests at least $100 a day for sales campaigns, and a PageVisit goal below that.</>}
      </output>
    </div>
  );
};

export const ArticlePage: React.FC<{ guide: RedditGuide; parent: { path: string; label: string } }> = ({ guide: g, parent }) => {
  useEffect(() => { updatePageSEO({ title: g.title, description: g.description, path: g.path, image: g.image.src, type: 'article' }); }, [g]);
  return (
    <div className="ulw">
      <HeadSEO title={g.title} description={g.description} path={g.path} image={g.image.src} type="article" />
      <article className="ul-article">
        <NavLink className="ul-back" to={parent.path}><span aria-hidden="true">&larr;</span> {parent.label}</NavLink>
        <h1>{g.h1}</h1>
        <figure className="ul-cover">
          <div className="ul-cover-t" aria-hidden="true"><span className="r" /><p className="k">Reddit guide</p><p className="ct">{g.h1}</p><p className="b">Zechariah Tokar</p></div>
          <img src={g.image.src} srcSet={`${g.image.small} 600w, ${g.image.src} 1200w`} sizes="(max-width: 560px) 100vw, 360px"
            alt={g.image.alt} width={g.image.w} height={g.image.h} loading="eager" decoding="async" {...{ fetchpriority: 'high' }} />
        </figure>
        <div className="ul-prose">
          {g.parts.map((html, i) => (
            <React.Fragment key={i}>
              {i > 0 && g.tool === 'budget' && <BudgetTool />}
              <div className="ul-part" dangerouslySetInnerHTML={{ __html: html }} />
            </React.Fragment>
          ))}
        </div>
      </article>
    </div>
  );
};
