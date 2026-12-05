/**
 * What we do, framed from the client's side: each group is a kind of client,
 * each service a piece of their project we take on. Every service names the
 * projects that prove it; those with a page on the site link to it.
 */

const P = '/assets/img/ind_project_img/';
const T = '/assets/img/projects_img/';
const S = '/assets/img/serv_img/';

/** The live 3D scenes in `src/lib/scenes3d.ts`. */
export type SceneKey =
  | 'reservoir'
  | 'flood'
  | 'culvert'
  | 'survey'
  | 'reuse'
  | 'siting'
  | 'farmland'
  | 'climate'
  | 'inventory'
  | 'platform'
  | 'automation'
  | 'training';

export type ServiceRef = {
  label: string;
  labelEn: string;
  /** A project page, a tool on this site, or an outside platform. */
  href?: string;
};

export type Service = {
  key: string;
  title: string;
  titleEn: string;
  /** Who the service is for, one line. */
  who: string;
  whoEn: string;
  desc: string;
  descEn: string;
  /** The live scene shown beside the text. */
  scene: SceneKey;
  /** A looping video (path under /public); when set, it is shown instead of the scene. */
  video?: { src: string; poster: string };
  /** A still for structured data and anywhere a scene cannot run. */
  img: string;
  projects: ServiceRef[];
};

export type ServiceGroup = {
  key: string;
  /** Two-digit index shown on the tab and before each service. */
  n: string;
  /** Accent for fills and bars. */
  color: string;
  /** Accent for text on white, where `color` is too light to read. */
  text: string;
  /** Text on a filled `color` background, for accents too light for white. */
  onColor?: string;
  title: string;
  titleEn: string;
  who: string;
  whoEn: string;
  intro: string;
  introEn: string;
  services: Service[];
};

const ref = (label: string, labelEn: string, href?: string): ServiceRef => ({
  label,
  labelEn,
  href,
});

export const serviceGroups: ServiceGroup[] = [
  {
    key: 'engineering',
    n: '01',
    color: '#0c8495',
    text: '#0c8495',
    title: 'Ջուր և ինժեներական նախագծեր',
    titleEn: 'Water and engineering projects',
    who: 'Նախագծային ինստիտուտների, շինարարական և ինժեներական ընկերությունների համար',
    whoEn: 'For design institutes, construction and engineering firms',
    intro:
      'Ջրամբարը, ՀԷԿ-ը, մաքրման կայանը կամ ճանապարհը նախագծում եք դուք։ Մենք հաշվում ենք այն թվերը և կազմում այն քարտեզները, որոնց վրա հենվում է նախագիծը։',
    introEn:
      'You design the reservoir, the hydropower plant, the treatment plant or the road. We work out the numbers and draw the maps the design stands on.',
    services: [
      {
        key: 'design-hydrology',
        title: 'Հիդրոլոգիական հիմնավորում ջրային օբյեկտների նախագծման համար',
        titleEn: 'Hydrology for the design of water structures',
        who: 'Ջրամբարներ, ՀԷԿ-եր և ջրանցքներ նախագծողների համար',
        whoEn: 'For designers of reservoirs, hydropower plants and canals',
        desc: 'Վերլուծում ենք ջրհավաք ավազանը, հաշվում հոսքի նորման և առավելագույն ելքերի ապահովվածությունը ՍՆիՊ-ի և ICOLD-ի պահանջներով։ Կառուցում ենք անձրև-հոսք մոդել, գնահատում նվազագույն ելքը և կլիմայի փոփոխության ազդեցությունը։',
        descEn:
          'We analyse the catchment and calculate mean flow and design floods by return period to SNiP and ICOLD requirements. We build a rainfall-runoff model and assess minimum flow and the effect of climate change.',
        scene: 'reservoir',
        img: P + 'hydro_proj_02.jpg',
        projects: [
          ref('Սառնաղբյուրի ջրամբար', 'Sarnaghbyur reservoir', '/projects/hydro/sarnaghbyur-reservoir/'),
          ref('Սևաբերդի ջրամբար', 'Sevaberd reservoir', '/projects/hydro/sevaberd-reservoir/'),
          ref('Աստղաձորի ջրամբար', 'Astghadzor reservoir'),
          ref('Լիճքի ջրամբար', 'Lichk reservoir'),
          ref('Արգիճիի ջրամբար', 'Argichi reservoir'),
        ],
      },
      {
        key: 'flood-risk',
        title: 'Ջրհեղեղի և սելավի ռիսկի գնահատում',
        titleEn: 'Flood and debris-flow risk assessment',
        who: 'Գետի կամ հեղեղատի մոտ կառուցողների, BREEAM կամ անվտանգության փորձաքննություն անցնողների համար',
        whoEn: 'For anyone building near a river or gully, or facing BREEAM or a safety review',
        desc: 'Մոդելավորում ենք գետի կամ հեղեղատի հոսքը HEC-RAS 1D/2D մոդելներով, որոշում ջրի մակարդակներն ըստ ապահովվածության և քարտեզագրում ջրածածկման գոտիները։ Առաջարկում ենք պաշտպանական լուծումներ։',
        descEn:
          'We model the river or gully with HEC-RAS 1D/2D, set water levels by return period and map the areas that flood. We propose ways to protect the site.',
        scene: 'flood',
        video: { src: '/assets/video/flood-risk.mp4', poster: '/assets/video/flood-risk.jpg' },
        img: P + 'frm_proj_03.jpg',
        projects: [
          ref('Ուռուտի ԿՄԿ', 'Urut treatment plant', '/projects/flood/urut-wwtp-flood-risk/'),
          ref('Կամերտուն', 'Kamertoon', '/projects/flood/kamertoon-flood-risk/'),
          ref('ՀԱԷԿ', 'Armenian NPP', '/projects/flood/anpp-debris-flow/'),
          ref('Բագրևանդ թաղամաս', 'Bagrevand district'),
        ],
      },
      {
        key: 'stormwater',
        title: 'Անձրևաջրեր, ջրահեռացում և ճանապարհային ջրանցումներ',
        titleEn: 'Stormwater, drainage and road crossings',
        who: 'Քաղաքապետարանների, ճանապարհաշինարարների և ցանցերի նախագծողների համար',
        whoEn: 'For municipalities, road builders and network designers',
        desc: 'Մոդելավորում ենք մակերևութային հոսքը և դրա կուտակումը, ընտրում հաշվարկային անձրևը և գնահատում ջրընդունիչ ցանցի թողունակությունը։ Հաշվում ենք ջրթողների և կամուրջների հաշվարկային ելքերը։',
        descEn:
          'We model surface run-off and where it gathers, choose the design storm and check the capacity of the drainage network. We calculate design flows for culverts and bridges.',
        scene: 'culvert',
        img: P + 'wr_proj_03_1.jpg',
        projects: [
          ref(
            'Երևանի անձրևաջրերի ՏՏՀ',
            'Yerevan stormwater feasibility study',
            '/projects/water/yerevan-stormwater-irrigation/',
          ),
        ],
      },
      {
        key: 'survey',
        title: 'Գեոդեզիա, հատակագծեր և ռելիեֆ',
        titleEn: 'Surveying, site plans and relief',
        who: 'Հողամաս ընտրողների, նախագծողների և համայնքների համար',
        whoEn: 'For those choosing land, designers and communities',
        desc: 'Չափագրում ենք տեղանքը, կազմում իրադրային հատակագծեր, կոորդինատներով հողամասի հատակագծեր և ռելիեֆի քարտեզներ՝ DWG և GIS ձևաչափերով։',
        descEn:
          'We survey the site and draw situation plans, plot plans with coordinates and relief maps, in DWG and GIS formats.',
        scene: 'survey',
        img: P + 'survey_proj_01.jpg',
        projects: [
          ref('Արևային կայանների հողամասեր', 'Solar plant sites', '/projects/survey/solar-site-mapping/'),
        ],
      },
    ],
  },
  {
    key: 'planning',
    n: '02',
    color: '#00a97a',
    text: '#00875f',
    title: 'Տարածք, բնություն և որոշումների հիմնավորում',
    titleEn: 'Land, nature and the case for decisions',
    who: 'Համայնքների, նախարարությունների, խորհրդատվական ընկերությունների և միջազգային ծրագրերի համար',
    whoEn: 'For communities, ministries, consultancies and international programmes',
    intro:
      'Երբ պետք է որոշել՝ որտեղ կառուցել, ինչ մշակել, ինչ ռիսկ կա կամ արդյոք արժե ներդրումը, մենք պատրաստում ենք որոշման տարածական հիմքը՝ ՀՀ օրենսդրության և միջազգային մեթոդաբանությունների համաձայն։',
    introEn:
      'When you must decide where to build, what to grow, what the risks are or whether an investment is worth it, we prepare the spatial ground for that decision, under Armenian law and international methods.',
    services: [
      {
        key: 'feasibility',
        title: 'Տեխնիկատնտեսական հիմնավորման տարածական և ջրային բաժին',
        titleEn: 'The spatial and water chapters of a feasibility study',
        who: 'ՏՏՀ մշակողների և պատվիրատուների համար',
        whoEn: 'For those writing or commissioning feasibility studies',
        desc: 'Վերլուծում ենք կլիման, արբանյակային պատկերներով դասակարգում մակերևույթը, հաշվում ջրապահանջը FAO-56 մեթոդով և գնահատում հասանելի ծավալները։ Ուսումնասիրում ենք օրենսդրական դաշտը և կազմում նախագծման տեխնիկական առաջադրանքը։',
        descEn:
          'We analyse the climate, classify land cover from satellite imagery, calculate water demand with FAO-56 and estimate the volumes available. We review the legal framework and write the terms of reference for design.',
        scene: 'reuse',
        img: P + 'wr_proj_03.jpg',
        projects: [
          ref(
            'Երևանի անձրևաջրերի ՏՏՀ',
            'Yerevan stormwater feasibility study',
            '/projects/water/yerevan-stormwater-irrigation/',
          ),
        ],
      },
      {
        key: 'siting',
        title: 'Տեղանքի ընտրություն',
        titleEn: 'Site selection',
        who: 'Աղբավայր, արևային կայան կամ այլ օբյեկտ տեղադրողների համար',
        whoEn: 'For anyone placing a landfill, a solar plant or another facility',
        desc: 'Կիրառում ենք օրենսդրական սահմանափակումները GIS միջավայրում, կատարում բազմաչափանիշ վերլուծություն, գնահատում արևային ներուժը և հեռավորությունը մինչև էլեկտրական ցանց։ Համեմատում ենք տարբերակները քարտեզներով։',
        descEn:
          'We apply the legal constraints in GIS, run a multi-criteria analysis, and assess solar potential and the distance to the grid. We compare the options on maps.',
        scene: 'siting',
        img: P + 'urban_proj_01.jpg',
        projects: [
          ref('Ստեփանավանի աղբավայր', 'Stepanavan landfill', '/projects/urban/stepanavan-landfill-siting/'),
          ref('Արևային կայանների հողամասեր', 'Solar plant sites', '/projects/survey/solar-site-mapping/'),
        ],
      },
      {
        key: 'agriculture',
        title: 'Գյուղատնտեսություն և հող',
        titleEn: 'Agriculture and land',
        who: 'Գյուղատնտեսական ծրագրերի, համայնքների և հետազոտական կենտրոնների համար',
        whoEn: 'For agricultural programmes, communities and research centres',
        desc: 'Մոդելավորում ենք տարածքների հարմարավետությունը մշակաբույսերի համար, գնահատում հողերի դեգրադացիան և ոռոգման ջրապահանջը։ Հետևում ենք բուսականության վիճակին արբանյակային պատկերներով (NDVI)։',
        descEn:
          'We model where crops will do well and assess land degradation and irrigation demand. We follow the state of vegetation from satellite imagery (NDVI).',
        scene: 'farmland',
        img: T + 'agri_projects.jpg',
        projects: [
          ref('Վարելահողերի առցանց քարտեզ', 'Arable land web map', '/projects/agri/arable-land-web-map/'),
          ref(
            'Ոռոգման ջրապահանջի ավտոմատացում',
            'Irrigation demand automation',
            '/projects/water/irrigation-demand-automation/',
          ),
          ref('Հողերի դեգրադացիա (ԱՄՊԵՐԱ)', 'Land degradation (AMPERA)'),
        ],
      },
      {
        key: 'environment',
        title: 'Շրջակա միջավայր, կլիմա և ESG',
        titleEn: 'Environment, climate and ESG',
        who: 'ՇՄԱԳ և ESG զեկույցներ պատրաստողների և կլիմայական ծրագրերի համար',
        whoEn: 'For those preparing ESIA and ESG reports, and climate programmes',
        desc: 'Գնահատում ենք կլիմայական ռիսկերը և խոցելիությունը, մոդելավորում էկոհամակարգերի փոփոխությունները կլիմայական սցենարներով։ Պատրաստում ենք ՇՄԱԳ և ESG զեկույցների տարածական բաժինը և քարտեզները։',
        descEn:
          'We assess climate risks and vulnerability and model how ecosystems change under climate scenarios. We prepare the spatial chapter and the maps of ESIA and ESG reports.',
        scene: 'climate',
        img: P + 'forest_proj_01.jpg',
        projects: [
          ref('Երևանի կլիմայական ռիսկեր', 'Yerevan climate risks', '/projects/water/yerevan-climate-risk/'),
          ref('Սևանի ճանապարհային քարտեզ', 'Sevan roadmap', '/projects/water/sevan-vision-roadmap/'),
          ref('Հաճարենու մոդելավորում', 'Beech modelling', '/projects/forest/beech-distribution-ecocrop/'),
          ref('Բուսաբանական այգի', 'Botanical garden'),
        ],
      },
    ],
  },
  {
    key: 'digital',
    n: '03',
    color: '#d9b51f',
    text: '#8a7414',
    onColor: '#16302c',
    title: 'Թվային գործիքներ, տվյալներ և կրթություն',
    titleEn: 'Digital tools, data and training',
    who: 'Կազմակերպությունների համար, որոնք ուզում են իրենց թիմով աշխատել տարածական տվյալների հետ',
    whoEn: 'For organisations that want their own teams working with spatial data',
    intro:
      'Թղթային արխիվները վերածում ենք տվյալների բազայի, կրկնվող աշխատանքը՝ ավտոմատ գործիքի, իսկ ձեր թիմին սովորեցնում ենք աշխատել դրանցով։',
    introEn:
      'We turn paper archives into databases and repetitive work into automated tools, and teach your team to work with them.',
    services: [
      {
        key: 'inventory',
        title: 'Գույքագրում և թվայնացում',
        titleEn: 'Inventory and digitisation',
        who: 'Ջրային և այլ ենթակառուցվածքներ կառավարողների համար',
        whoEn: 'For those who run water and other infrastructure',
        desc: 'Դաշտում հաշվառում ենք ցանցերը, հորերը, ջրթողները և այլ ենթակառուցվածքներ QField-ով, թվայնացնում արխիվային քարտեզները և կազմում աուդիտի քարտեզներ։',
        descEn:
          'We record networks, wells, outlets and other assets in the field with QField, digitise archive maps and draw audit maps.',
        scene: 'inventory',
        img: S + 'serv_gis_01.jpg',
        projects: [
          ref('ՀՀ ոռոգման ցանցի աուդիտ', 'Irrigation network audit'),
          ref('Մելիորացիայի հորերի թվայնացում', 'Drainage well digitisation'),
          ref('Ջրանցքների ջրթողների գույքագրում', 'Canal outlet inventory'),
        ],
      },
      {
        key: 'platforms',
        title: 'Առցանց քարտեզներ և հարթակներ',
        titleEn: 'Web maps and platforms',
        who: 'Կառավարման մարմինների, ծրագրերի և հանրային նախաձեռնությունների համար',
        whoEn: 'For public bodies, programmes and civic initiatives',
        desc: 'Ստեղծում ենք web քարտեզներ և հարթակներ, որոնցով ձեր թիմը կամ հանրությունը տեսնում և թարմացնում է տվյալները։',
        descEn: 'We build web maps and platforms where your team or the public can see and update the data.',
        scene: 'platform',
        img: P + 'our_proj_02_1.jpg',
        projects: [
          ref('Վարելահողերի առցանց քարտեզ', 'Arable land web map', '/projects/agri/arable-land-web-map/'),
          ref('Ջրհեղեղների հարթակ', 'Flood platform', '/projects/our/flood-information-platform/'),
          ref('ԲերքաՏեղ', 'Berqategh', '/projects/our/berqategh/'),
          ref('ՋՌԿ հարթակ', 'Water management platform', 'https://wmpa.geogeeks.am'),
        ],
      },
      {
        key: 'automation',
        title: 'Աշխատանքի ավտոմատացում',
        titleEn: 'Automating the work',
        who: 'GIS-ով ամեն օր աշխատող թիմերի համար',
        whoEn: 'For teams who work in GIS every day',
        desc: 'Ավտոմատացնում ենք GIS-ում կրկնվող հաշվարկները և ստեղծում ձևաչափերի փոխարկման գործիքներ, որ կրկնվող աշխատանքն արվի մեկ քայլով։',
        descEn:
          'We automate repetitive GIS calculations and build format converters, so repeated work is done in one step.',
        scene: 'automation',
        img: P + 'irrig_proj_01.jpg',
        projects: [
          ref(
            'Ոռոգման ջրապահանջի ավտոմատացում',
            'Irrigation demand automation',
            '/projects/water/irrigation-demand-automation/',
          ),
          ref('Shapefile → DXF փոխարկիչ', 'Shapefile → DXF converter', '/tools/shp-to-dxf/'),
        ],
      },
      {
        key: 'training',
        title: 'Դասընթացներ և վերապատրաստում',
        titleEn: 'Courses and training',
        who: 'Պետական մարմինների, ընկերությունների, համայնքների և լրագրողների համար',
        whoEn: 'For public bodies, companies, communities and journalists',
        desc: 'Անցկացնում ենք QGIS, ArcGIS Pro, HEC-RAS և Google Earth Engine դասընթացներ՝ ձեր թիմի խնդիրների և տվյալների վրա։ Օգնում ենք սկսել առաջին սեփական GIS նախագիծը։',
        descEn:
          'We run QGIS, ArcGIS Pro, HEC-RAS and Google Earth Engine courses on your team’s own problems and data, and help you start your first GIS project of your own.',
        scene: 'training',
        img: P + 'edu_proj_03_1.jpg',
        projects: [
          ref('ՇՄԱԳ փորձաքննական կենտրոն', 'EIA expertise centre', '/projects/edu/eia-center-training/'),
          ref('Վոլիոս', 'Volios', '/projects/edu/volios-training/'),
          ref('Հետք մեդիա գործարան', 'Hetq media factory', '/projects/edu/hetq-media-factory/'),
          ref('Համայնքային սեմինար', 'Community seminar', '/projects/edu/community-gis-seminar/'),
        ],
      },
    ],
  },
];

export function getServiceGroup(key: string): ServiceGroup | undefined {
  return serviceGroups.find((g) => g.key === key);
}
