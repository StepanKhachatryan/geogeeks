'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { serviceGroups } from '@/data/services';
import { useLanguage } from '@/i18n/LanguageProvider';
import { Scene3DView } from './services/Scene3DView';
import { ServiceVideo } from './services/ServiceVideo';
import styles from './ServicesView.module.css';

/**
 * Three groups as tabs, the first one open. Each service is a row: text on one
 * side, a live 3D scene (or a still) on the other, sides alternating.
 */
export function ServicesView() {
  const { t, pick } = useLanguage();
  const [openKey, setOpenKey] = useState(serviceGroups[0].key);
  const group = serviceGroups.find((item) => item.key === openKey) ?? serviceGroups[0];
  const accent = { '--c': group.color, '--t': group.text } as CSSProperties;

  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <h1 className="gg-sr-only">{t('h1.services')}</h1>

        <div className={styles.tabs} role="tablist">
          {serviceGroups.map((item) => {
            const on = item.key === group.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="services-panel"
                className={`${styles.tab} ${on ? styles.tabOn : ''}`}
                style={{ '--c': item.color, '--on': item.onColor ?? '#fff' } as CSSProperties}
                onClick={() => setOpenKey(item.key)}
              >
                <span className={styles.tabNum}>{item.n}</span>
                {pick(item.title, item.titleEn)}
              </button>
            );
          })}
        </div>

        <div id="services-panel" role="tabpanel" style={accent}>
          <div className={styles.intro}>
            <p className={styles.who}>{pick(group.who, group.whoEn)}</p>
            <p className={styles.lead}>{pick(group.intro, group.introEn)}</p>
          </div>

          {group.services.map((service, index) => {
            const title = pick(service.title, service.titleEn);
            return (
              <article
                key={service.key}
                className={`${styles.row} ${index % 2 ? styles.flip : ''}`}
              >
                <div className={styles.text}>
                  <div className={styles.index}>
                    {group.n}.{index + 1}
                  </div>
                  <h2 className={styles.title}>{title}</h2>
                  <p className={styles.rowWho}>{pick(service.who, service.whoEn)}</p>
                  <p className={styles.desc}>{pick(service.desc, service.descEn)}</p>
                  <div className={styles.refsLabel}>{t('services.projects')}</div>
                  <div className={styles.refs}>
                    {service.projects.map((ref) => {
                      const label = pick(ref.label, ref.labelEn);
                      if (!ref.href) {
                        return (
                          <span key={ref.label} className={styles.ref}>
                            {label}
                          </span>
                        );
                      }
                      if (ref.href.startsWith('http')) {
                        return (
                          <a
                            key={ref.label}
                            href={ref.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${styles.ref} ${styles.refLink}`}
                          >
                            {label} ↗
                          </a>
                        );
                      }
                      return (
                        <Link key={ref.label} href={ref.href} className={`${styles.ref} ${styles.refLink}`}>
                          {label} →
                        </Link>
                      );
                    })}
                  </div>
                </div>
                <div className={service.video ? `${styles.visual} ${styles.visualWide}` : styles.visual}>
                  {service.video ? (
                    <ServiceVideo key={service.key} src={service.video.src} poster={service.video.poster} label={title} />
                  ) : (
                    <Scene3DView key={service.key} scene={service.scene} label={title} />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
