'use client';

import Link from 'next/link';
import { latestProjects } from '@/data/projects';
import { useLanguage } from '@/i18n/LanguageProvider';
import { HomeVideo } from './HomeVideo';
import styles from './HomeView.module.css';

const latest = latestProjects();

export function HomeView() {
  const { t, pick } = useLanguage();

  return (
    <>
      <HomeVideo />
      <section className={styles.hero}>
        <div className={styles.inner}>
          <h1 className="gg-sr-only">{t('h1.home')}</h1>
          <div className={styles.latest}>
            <h2 data-reveal className={styles.latestTitle}>
              {t('home.latest')}
            </h2>
            <div className={styles.latestGrid}>
              {latest.map(({ sector, project }) => (
                <Link
                  key={`${sector.key}/${project.slug}`}
                  href={`/projects/${sector.key}/${project.slug}`}
                  className={styles.card}
                  data-reveal
                >
                  <div className={styles.cardMedia}>
                    <div
                    className={styles.cardImage}
                    style={{ backgroundImage: `url('${project.card}')` }}
                    role="img"
                    aria-label={pick(project.title, project.titleEn)}
                  />
                    <span className={styles.year}>{project.year}</span>
                  </div>
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{pick(project.title, project.titleEn)}</h3>
                    <p className={styles.cardClient}>{pick(project.client, project.clientEn)}</p>
                    <span className={styles.cardCta}>{t('home.openProject')}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
