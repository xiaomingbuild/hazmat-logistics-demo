// Platform panorama: four layers, the six business domains with their phase,
// the command centre across all layers, and the three AI tiers.
import React from 'react';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {AI_TIERS, CROSS_CUTTING, DOMAINS, LAYERS} from '../../data/platform.mjs';
import {pageAllowed, pageByKey} from '../../domain/pages.mjs';

function DomainCard({d, roleId}) {
  const target = d.page && pageAllowed(pageByKey(d.page), roleId) ? d.page : null;
  const body = (
    <>
      <span className="domain-head">
        <strong>
          {d.key} {d.name}
        </strong>
        <PhaseBadge phase={d.phase} />
      </span>
      <small>{d.note}</small>
      {d.children && (
        <ul>
          {d.children.map(c => (
            <li key={c.name}>
              {c.name} <PhaseBadge phase={c.phase} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
  return target ? (
    <button type="button" className="domain-card" data-phase={d.phase} onClick={() => navigate(target)}>
      {body}
    </button>
  ) : (
    <div className="domain-card" data-phase={d.phase}>
      {body}
    </div>
  );
}

export function PanoramaPage({page}) {
  const {role} = useStore();
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle="一套数据底座 + 一套能力中台 + 一个运行监测与指挥中心，六个业务域在其上复用；危化品是第一个跑通的场景"
      />
      <div className="panorama">
        <div className="panorama-layers">
          {LAYERS.map(layer => (
            <section key={layer.key} className={`surface panorama-layer layer-${layer.key}`}>
              <h5>{layer.name}</h5>
              {layer.domains ? (
                <div className="domain-grid">
                  {DOMAINS.map(d => (
                    <DomainCard key={d.key} d={d} roleId={role.id} />
                  ))}
                </div>
              ) : (
                <>
                  <div className="layer-items">
                    {layer.items.map(item => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                  <small className="save-state">{layer.phase}</small>
                </>
              )}
            </section>
          ))}
        </div>
        <aside className="surface panorama-cross">
          <h5>{CROSS_CUTTING.name}</h5>
          <p className="save-state">横向贯穿各层</p>
          {CROSS_CUTTING.items.map(i => (
            <span key={i}>{i}</span>
          ))}
          <PhaseBadge phase="一期" />
        </aside>
      </div>
      <section className="surface">
        <h5>AI 落地三档</h5>
        <div className="ai-tiers">
          {AI_TIERS.map(t => (
            <div key={t.name} className="ai-tier">
              <span className="domain-head">
                <strong>{t.name}</strong>
                <PhaseBadge phase={t.phase} />
              </span>
              <p>{t.items.join('、')}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
