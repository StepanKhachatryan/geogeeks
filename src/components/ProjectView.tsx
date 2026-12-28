'use client';

import Link from 'next/link';
import { durationEn, techEn, type Project, type Sector } from '@/data/projects';
import { useLanguage } from '@/i18n/LanguageProvider';
import styles from './ProjectView.module.css';

export function ProjectView({ sector, project }: { sector: Sector; project: Project }) {
  const { t, pick } = useLanguage();

  return (
    <section className="gg-section">
      <div className="gg-inner">
        <div className="gg-page-header">
          <div className="gg-kicker">{pick(sector.title, sector.titleEn)}</div>
          <Link href={`/projects/${sector.key}`} className="gg-back">
            {t('common.back')}
          </Link>
        </div>

        <div className={styles.layout}>
          <div
            data-reveal
            className={styles.image}
            style={{ backgroundImage: `url('${project.img}')` }}
            role="img"
            aria-label={pick(project.title, project.titleEn)}
          />
          <div data-reveal>
            <h1 className={styles.title}>{pick(project.title, project.titleEn)}</h1>
            <div className={styles.client}>
              {t('project.client')}
              {pick(project.client, project.clientEn)}
              {project.site && (
                <>
                  {' · '}
                  <a
                    className={styles.site}
                    href={project.site}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {new URL(project.site).hostname}
                  </a>
                </>
              )}
            </div>
            <div className={styles.meta}>
              <div>
                <span className={styles.metaLabel}>{t('project.year')}</span>
                <p className={styles.metaValue}>{project.year}</p>
              </div>
              <div>
                <span className={styles.metaLabel}>{t('project.duration')}</span>
                <p className={styles.metaValue}>{pick(project.duration, durationEn(project.duration))}</p>
              </div>
            </div>
            <p className={styles.desc}>{pick(project.desc, project.descEn)}</p>
            <div className={styles.tech}>
              {project.tech.map((name) => (
                <span key={name} className={styles.tag}>
                  {pick(name, techEn(name))}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
