import { ServicesView } from '@/components/ServicesView';
import { JsonLd } from '@/components/JsonLd';
import { serviceGroups } from '@/data/services';
import { breadcrumbs, jsonLd, navTitle, organizationId, pageMetadata } from '@/lib/seo';

const title = 'ԱՏՀ (GIS) և հիդրոլոգիական ծառայություններ';
const description =
  'Հիդրոլոգիա ջրային օբյեկտների նախագծման համար, ջրհեղեղի ռիսկ, անձրևաջրեր, գեոդեզիա, տեխնիկատնտեսական հիմնավորում, տեղանքի ընտրություն, ESG, առցանց քարտեզներ և GIS դասընթացներ Հայաստանում:';

export const metadata = pageMetadata({
  path: '/services/',
  title,
  description,
  tabTitle: navTitle('nav.services'),
  image: '/assets/img/serv_img/serv_gis.jpg',
});

/** Each service group and its subsections, so they can surface on their own. */
const schema = jsonLd(
  breadcrumbs([
    { name: 'Գլխավոր', path: '/' },
    { name: 'Ծառայություններ', path: '/services/' },
  ]),
  {
    '@type': 'ItemList',
    name: title,
    itemListElement: serviceGroups.map((group, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: group.title,
        description: group.intro,
        provider: { '@id': organizationId },
        areaServed: { '@type': 'Country', name: 'Armenia' },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: group.title,
          itemListElement: group.services.map((service) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: service.title, description: service.desc },
          })),
        },
      },
    })),
  },
);

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={schema} />
      <ServicesView />
    </>
  );
}
