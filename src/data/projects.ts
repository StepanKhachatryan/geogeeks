/**
 * Project seed data, ported from the per-sector pages of the previous site.
 * Sectors and projects are ordered as they should appear; adding a record here
 * is all that is needed for it to show up on the sector grid, the sector page
 * and (when it is the newest of its sector) the "latest projects" row on Home.
 */

const P = '/assets/img/ind_project_img/';
const T = '/assets/img/projects_img/';

export type Project = {
  /** URL segment under /projects/<sector>/ — stable, latin, unique per sector. */
  slug: string;
  title: string;
  client: string;
  /** Displayed verbatim; may be a range such as "2021 - 2024". */
  year: string;
  duration: string;
  tech: string[];
  desc: string;
  /** Card image used in grids. */
  card: string;
  /** Larger image used on the project page. */
  img: string;
  /** A live site the project runs at, linked beside the client on its page. */
  site?: string;
  /** English versions, shown in ENG mode. Duration and tags are translated below. */
  titleEn: string;
  clientEn: string;
  descEn: string;
};

/** Tags written in Armenian; anything not listed is a name and stays as it is. */
const TECH_EN: Record<string, string> = {
  խոցելիություն: 'vulnerability',
  հարմարվողականություն: 'adaptation',
  'Սևանա լիճ': 'Lake Sevan',
  'ջրային հաշվեկշիռ': 'water balance',
  մոնիթորինգ: 'monitoring',
  Կադաստր: 'Cadastre',
  'Համայնքային կառավարում': 'Community management',
};

export function techEn(name: string): string {
  return TECH_EN[name] ?? name;
}

/** "3 ամիս" -> "3 months", "Շարունակական" -> "Ongoing". */
export function durationEn(duration: string): string {
  if (duration === 'Շարունակական') return 'Ongoing';
  const months = /^(\d+)\s*ամիս$/.exec(duration.trim());
  if (months) return `${months[1]} ${months[1] === '1' ? 'month' : 'months'}`;
  return duration;
}

export type Sector = {
  /** URL segment under /projects/ */
  key: string;
  title: string;
  titleEn: string;
  /** Tile image on the projects grid. */
  tile: string;
  items: Project[];
};

export const sectors: Sector[] = [
  {
    key: 'hydro',
    title: 'Հիդրոլոգիական հետազոտություններ',
    titleEn: 'Hydrological studies',
    tile: T + 'hydro_projects.jpg',
    items: [
      {
        slug: 'sarnaghbyur-reservoir',
        card: P + 'hydro_proj_02.jpg',
        img: P + 'hydro_proj_02_1.jpg',
        title: 'Սառնաղբյուրի ջրամբարի ջրհավաք ավազանի ջրաբանական ուսումնասիրություն',
        client: 'Մոդուլ ՍՊԸ',
        year: '2025',
        duration: '3 ամիս',
        tech: ['HEC-HMS', 'QGIS', 'RMC-BestFit', 'GEE'],
        desc: 'Նախագծի շրջանակներում իրականացվել է ջրամբարի ջրհավաք ավազանի հիդրոլոգիական տարրերի վերլուծություն: Հաշվարկվել է հոսքի նորմայի ապահովվածություն, առավելագույն ելքերի ապահովվածություն թե ՍՆիՊ-ի, թե ICOLD ստանդարտին համապատասխան։ Կատավել է անձրև-հոսք մոդելավորում։ Գնահատվել է նվազագույն ելքը և կլիմայական հնարավոր ազդեցությունները ըստ սցենարների։',
        titleEn: 'Hydrological study of the Sarnaghbyur reservoir catchment',
        clientEn: 'Modul LLC',
        descEn:
          'The project analysed the hydrological elements of the reservoir\'s catchment. The exceedance probabilities of the mean annual flow and of the maximum discharges were calculated under both the SNiP and the ICOLD standards, rainfall-runoff modelling was carried out, and the minimum flow and the possible climate impacts under different scenarios were assessed.',
      },
      {
        slug: 'sevaberd-reservoir',
        card: P + 'hydro_proj_01.jpg',
        img: P + 'hydro_proj_01_1.jpg',
        title: 'Սևաբերդի ջրամբարի ջրհավաք ավազանի ջրաբանական ուսումնասիրություն',
        client: 'Մոդուլ ՍՊԸ',
        year: '2025',
        duration: '2 ամիս',
        tech: ['HEC-HMS', 'QGIS', 'RMC-BestFit', 'GEE'],
        desc: 'Նախագծի շրջանակներում իրականացվել է ջրամբարի ջրհավաք ավազանի հիդրոլոգիական տարրերի վերլուծություն: Հաշվարկվել է հոսքի նորմայի ապահովվածություն, առավելագույն ելքերի ապահովվածություն թե ՍՆիՊ-ի, թե ICOLD ստանդարտին համապատասխան։ Կատավել է անձրև-հոսք մոդելավորում։ Գնահատվել է նվազագույն ելքը և կլիմայական հնարավոր ազդեցությունները ըստ սցենարների։',
        titleEn: 'Hydrological study of the Sevaberd reservoir catchment',
        clientEn: 'Modul LLC',
        descEn:
          'The project analysed the hydrological elements of the reservoir\'s catchment. The exceedance probabilities of the mean annual flow and of the maximum discharges were calculated under both the SNiP and the ICOLD standards, rainfall-runoff modelling was carried out, and the minimum flow and the possible climate impacts under different scenarios were assessed.',
      },
    ],
  },
  {
    key: 'flood',
    title: 'Ջրհեղեղների մոդելավորում և ռիսկի գնահատում',
    titleEn: 'Flood modelling',
    tile: T + 'flood_projects.jpg',
    items: [
      {
        slug: 'urut-wwtp-flood-risk',
        card: P + 'frm_proj_03.jpg',
        img: P + 'frm_proj_03_1.jpg',
        title: 'Ուռուտ բնակավայրի կոյուղաջրերի մաքրման կայանի ջրհեղեղի ռիսկի գնահատում',
        client: 'Ջրտուք ՍՊԸ',
        year: '2025',
        duration: '2 ամիս',
        tech: ['HEC-RAS', 'HEC-HMS', 'QGIS', 'ArcGIS Pro'],
        desc: 'Ուռուտ բնակավայրի համար Ուռուտ գետի ափին կառուցվելիք կեղտաջրերի մաքրման կայանի համար կատարվել է մոդելավորում գետի առավելագույն ելքերի անցման պարագայում կայանի հնարավոր ջրածածկման ռիսկերը գնահատելու համար։ Բարձրությունների թվային մոդելի և առավելագույն ելքերի մուտքային տվյալներով օգտագործվել է HEC-RAS ծրագիրը, որպեսզի մոդելավորվի ջրի հնարավոր մակարդակները տարբեր ապահովվածության դեպքում։',
        titleEn: 'Flood risk assessment for the wastewater treatment plant of Urut village',
        clientEn: 'Jrtuk LLC',
        descEn:
          'For the wastewater treatment plant to be built for Urut village on the bank of the Urut river, the passage of the river\'s maximum discharges was modelled to assess the risk of the plant being flooded. With a digital elevation model and the maximum discharges as inputs, HEC-RAS was used to model the possible water levels for different exceedance probabilities.',
      },
      {
        slug: 'kamertoon-flood-risk',
        card: P + 'frm_proj_02.jpg',
        img: P + 'frm_proj_02_1.jpg',
        title: 'Կամերտուն բազմաֆունկցիոնալ համալիրի ջրհեղեղի ռիսկի գնահատում',
        client: 'Կամերտուն ՓԲԸ',
        year: '2025',
        duration: '2 ամիս',
        tech: ['HEC-RAS', 'QGIS'],
        desc: 'Կամերտուն բազմաֆունկցիոնալ համալիրը BREEAM սերտեֆիկացում ստանալու նպատակով, պատվիրակել է իրականացնել համալիրի ջրհեղեղի ռիսկի գնահատում։ Մեր կողմից իրականացվել է տարածքի ուսումնասիրություն, ջրհեղեղի հնարավոր աղբյուրների բացահայտում և մոդելավորում:',
        titleEn: 'Flood risk assessment for the Kamertoon multifunctional complex',
        clientEn: 'Kamertoon CJSC',
        descEn:
          'To obtain BREEAM certification, the Kamertoon multifunctional complex commissioned a flood risk assessment of the complex. We studied the site, identified the possible sources of flooding and modelled them.',
      },
      {
        slug: 'anpp-debris-flow',
        card: P + 'frm_proj_01.jpg',
        img: P + 'frm_proj_01_1.jpg',
        title: 'ՀԱԷԿ անվտանգության վրա սելավային հնարավոր հոսքի ազդեցության վերլուծություն',
        client: '«Միջուկային և ռադիացիոն անվտանգության գիտատեխնիկական կենտրոն» ՓԲԸ',
        year: '2023',
        duration: '3 ամիս',
        tech: ['HEC-HMS', 'HEC-RAS', 'QGIS', 'Google Earth Engine'],
        desc: 'Իրականացվել է առկա տոպոգրաֆիական նյութերի ուսումնասիրում և թվայնացում։ Անձրև-հոսք մոդելի միջոցով տարանջատված ջրհավաք ավազանում հնարավոր առավելագույն ելքերի գնահատում։',
        titleEn: 'Analysis of the impact of a possible debris flow on the safety of the Armenian NPP',
        clientEn: 'Scientific and Technical Centre for Nuclear and Radiation Safety CJSC',
        descEn:
          'The available topographic materials were studied and digitised. The possible maximum discharges were estimated in the delineated catchment with a rainfall-runoff model.',
      },
    ],
  },
  {
    key: 'water',
    title: 'Ջրային ռեսուրսների կառավարում',
    titleEn: 'Water resources',
    tile: T + 'wr_projects.jpg',
    items: [
      {
        slug: 'geghi-dam-hydrology',
        card: P + 'wr_proj_04.jpg',
        img: P + 'wr_proj_04_1.jpg',
        title: 'Գեղի գետի պատվարի կետի հիդրոլոգիական վերլուծություն և Գեղիի ջրամբարի ջրապահովման գնահատում',
        client: '«Մոդուլ» ՍՊԸ',
        year: '2026',
        duration: '2 ամիս',
        tech: ['СНиП 2.01.14-83', 'Python', 'Google Earth Engine', 'Sentinel-2', 'DEM'],
        desc: 'Նախագծի շրջանակում որոշվել է Գեղի գետի բնական միջին տարեկան և միջին ամսական ելքերի ապահովվածությունը Գեղիի ջրամբարի պատվարի կետում (ջրհավաք ավազան՝ 283 կմ²)։ 1950-1988 թթ. դիտարկումների շարքը փոխանցվել է պատվարի կետ և ստուգվել համասեռության ու միտումի համար, իսկ ապահովվածությունը հաշվարկվել է ըստ СНиП 2.01.14-83-ի և միջազգային մեթոդներով (Log-Pearson III, GEV, L-մոմենտներ)։ Ռելիեֆի թվային մոդելով հաշվարկվել են ջրհավաք ավազանի մորֆոմետրիկ բնութագրերը, իսկ Sentinel-2 պատկերների Random Forest դասակարգմամբ քարտեզագրվել է հողածածկույթը։ Ջրամբարի ամսական ջրային հաշվեկշռի մոդելով գնահատվել է արդյունաբերական ջրառի և ՀԷԿ-ի համատեղ ջրապահովումը, մշակվել է ձմեռային պահուստի կանոն, որոշվել է բնապահպանական թողքը ըստ ՀՀ կառավարության N 927-Ն որոշման և վերլուծվել են ջրամբարի 2025-2026 թթ. մակարդակի ու ծավալի տվյալները։',
        titleEn: 'Hydrological analysis of the Geghi river at the dam site and assessment of water supply from the Geghi reservoir',
        clientEn: 'Modul LLC',
        descEn:
          'The project determined the exceedance probabilities of the natural mean annual and mean monthly flows of the Geghi river at the dam site of the Geghi reservoir (catchment of 283 km²). The 1950-1988 observation series was transferred to the dam site and tested for homogeneity and trend, and the exceedance probabilities were calculated under SNiP 2.01.14-83 and with international methods (Log-Pearson III, GEV, L-moments). The morphometric characteristics of the catchment were derived from a digital elevation model, and land cover was mapped by Random Forest classification of Sentinel-2 imagery. A monthly water-balance model of the reservoir was used to assess the joint water supply of an industrial abstraction and the hydropower plant; a winter reserve rule was developed, the environmental flow was set under Government of Armenia Decision N 927-N, and the reservoir level and volume records for 2025-2026 were analysed.',
      },
      {
        slug: 'yerevan-stormwater-irrigation',
        card: P + 'wr_proj_03.jpg',
        img: P + 'wr_proj_03_1.jpg',
        title: 'Երևան քաղաքում անձրևաջրերի հավաքման, ֆիլտրման և ոռոգման նպատակով օգտագործման տեխնիկատնտեսական հիմնավորում',
        client: 'Երևանի քաղաքապետարան',
        year: '2026',
        duration: '4 ամիս',
        tech: ['Google Earth Engine', 'Sentinel-2', 'ERA5-Land', 'OpenStreetMap', 'FAO-56'],
        desc: 'Նախագծի շրջանակում գնահատվել է Երևանում անձրևաջրերը կանաչ տարածքների ոռոգման համար օգտագործելու հնարավորությունը։ Վերլուծվել են կլիմայական պայմանները, արբանյակային պատկերներով դասակարգվել են քաղաքի մակերևույթի տեսակները, գնահատվել է ոռոգման ջրապահանջը և մոդելավորվել է հոսքի կուտակումը։ Նոր Նորք վարչական շրջանի երկու պիլոտային այգիների համար առաջարկվել են ջրի պահեստավորման լուծումներ և մշակվել է նախագծման տեխնիկական առաջադրանք։',
        titleEn: 'Feasibility study for collecting, filtering and using stormwater for irrigation in Yerevan',
        clientEn: 'Yerevan Municipality',
        descEn:
          'The project assessed the potential of using stormwater to irrigate Yerevan\'s green spaces. The climate conditions were analysed, the city\'s surface types were classified from satellite imagery, the irrigation water demand was estimated and the accumulation of runoff was modelled. Water storage solutions were proposed for two pilot parks in the Nor Nork district, and a technical brief for their design was prepared.',
      },
      {
        slug: 'yerevan-climate-risk',
        card: P + 'wr_proj_02.jpg',
        img: P + 'wr_proj_02_1.jpg',
        title: 'Երևան քաղաքի համար կլիմայի ռիսկերի և խոցելիության գնահատում',
        client: '«ԸԴՎԱՅԶ բիզնես և իրավաբանական խորհրատվություն» ՍՊԸ',
        year: '2022',
        duration: '4 ամիս',
        tech: ['խոցելիություն', 'հարմարվողականություն', 'QGIS'],
        desc: 'Նախագծի շրջանակում իրականացվել է Երևան քաղաքի ջրային ռեսուրսների ներկա իրավիճակի գնահատում և կլիմայական ռիսկերի վերլուծություն:',
        titleEn: 'Climate risk and vulnerability assessment for the city of Yerevan',
        clientEn: 'ADVISE Business and Legal Consulting LLC',
        descEn:
          'The project assessed the current state of Yerevan\'s water resources and analysed its climate risks.',
      },
      {
        slug: 'sevan-vision-roadmap',
        card: P + 'wr_proj_01.jpg',
        img: P + 'wr_proj_01_1.JPG',
        title: 'Սևանի տեսլականի ճանապարհային քարտեզի մշակում',
        client: '«ԸԴՎԱՅԶ բիզնես և իրավաբանական խորհրատվություն» ՍՊԸ',
        year: '2022',
        duration: '10 ամիս',
        tech: ['Սևանա լիճ', 'ջրային հաշվեկշիռ', 'մոնիթորինգ'],
        desc: 'Նախագծի շրջանակներում իրականացվել է հիդրոլոգիական և ջրային ռեսուրսներին առնչվող հարցերի ուսումնասիրություն և տեսլականի մշակում:',
        titleEn: 'Development of a roadmap for the vision of Lake Sevan',
        clientEn: 'ADVISE Business and Legal Consulting LLC',
        descEn:
          'The project studied the issues related to hydrology and water resources and developed the vision.',
      },
      {
        slug: 'irrigation-demand-automation',
        card: P + 'irrig_proj_01.jpg',
        img: P + 'irrig_proj_01_1.jpg',
        title: 'Պիլոտային տարածքում ոռոգման ջրապահանջի հաշվարկի ավտոմատացում',
        client: '«Ինովացիոն Լուծումների և Տեխնոլոգիաների Կենտրոն» հիմնադրամ',
        year: '2022',
        duration: '1 ամիս',
        tech: ['QGIS', 'QField', 'Database Management'],
        desc: 'Նախագծի շրջանակում իրականացվել է պիլոտային տարածքի ոռոգման ջրապահանջի ավտոմատացում GIS միջավայրում: Հաշվարկվել է ոռոգման ընդհանուր ջրապահանջը՝ ելնելով հողամասի մակերեսից, մշակաբույսի տեսակից և ցանցի կորուստներից:',
        titleEn: 'Automating the calculation of irrigation water demand in a pilot area',
        clientEn: 'Innovative Solutions and Technologies Center Foundation',
        descEn:
          'The project automated the irrigation water demand of a pilot area in a GIS environment. The total irrigation water demand was calculated from the plot area, the crop type and the network losses.',
      },
    ],
  },
  {
    key: 'urban',
    title: 'Քաղաքաշինություն',
    titleEn: 'Urban planning',
    tile: T + 'urban_projects.jpg',
    items: [
      {
        slug: 'stepanavan-landfill-siting',
        card: P + 'urban_proj_01.jpg',
        img: P + 'urban_proj_01_1.jpg',
        title: 'Ստեփանավան, Լոռի Բերդ և Գյուլագարակ համայնքների համար նոր աղբավայրի տեղանքի ընտրության հետազոտություն',
        client: '«Ստեփանավանի երիտասարդական կենտրոն» ՀԿ',
        year: '2025',
        duration: '3 ամիս',
        tech: ['GIS', 'GEE', 'Spatial analysis', 'waste management'],
        desc: 'Նախագծի շրջանակում իրականացվել է Ստեփանավան համայնքի առկա աղբավայրի ծավալի գնահատում։ Կիրառվել է ՀՀ քաղաքաշինական և բնապահպանական ոլորտի օրենսդրությունը աղբավայրի նոր տարածքի ընտրության համար։ Օրենսդրության չափանիշները կիրառվել են GIS միջավայրում և կատարվել է տարածական վերլուծություն։',
        titleEn: 'Site selection study for a new landfill for the Stepanavan, Lori Berd and Gyulagarak communities',
        clientEn: 'Stepanavan Youth Center NGO',
        descEn:
          'The project estimated the volume of Stepanavan community\'s existing landfill. Armenia\'s urban-planning and environmental legislation was applied to select a site for the new landfill: its criteria were applied in a GIS environment and a spatial analysis was carried out.',
      },
    ],
  },
  {
    key: 'agri',
    title: 'Գյուղատնտեսություն',
    titleEn: 'Agriculture',
    tile: T + 'agri_projects.jpg',
    items: [
      {
        slug: 'arable-land-web-map',
        card: P + 'agri_proj_01.jpg',
        img: P + 'agri_proj_01_1.jpg',
        title: 'Գյուղատնտեսական ծրագրի վարելահողերի առցանց քարտեզի ստեղծում',
        client: '«ՀՀ ՇՄՆ Բնապահպանական ծրագրերի իրականացման գրասենյակ» ՊՀ',
        year: '2024',
        duration: '3 ամիս',
        tech: ['ArcGIS Online', 'Experience Builder', 'QGIS'],
        desc: 'Նախագծի շրջանակներում իրականացվել է թիրախային համայնքների վարելահողերի առցանց քարտեզի ստեղծում, որը ցույց է տալիս յուրաքանչյուր վարելահողի վերաբերյալ իրականացված միջոցառումների ծավալը:',
        titleEn: 'Online map of arable land for an agricultural programme',
        clientEn: 'Environmental Projects Implementation Unit SI of the RA Ministry of Environment',
        descEn:
          'The project created an online map of the arable land of the target communities, showing the scope of the measures carried out on each plot.',
      },
    ],
  },
  {
    key: 'forest',
    title: 'Անտառային ոլորտ',
    titleEn: 'Forestry',
    tile: T + 'forest_projects.JPG',
    items: [
      {
        slug: 'beech-distribution-ecocrop',
        card: P + 'forest_proj_01.jpg',
        img: P + 'forest_proj_01_1.jpg',
        title: 'ՀՀ-ում հաճարենու տարածման սահմանների և կլիմայական ցուցանիշների կապի մոդելավորում GIS և EcoCrop մոդելներով',
        client: '«ՀՀ ԳԱԱ Ա․ Թախտանջյանի անվան բուսաբանության ինստիտուտ» ՊՈԱԿ',
        year: '2025',
        duration: '7 ամիս',
        tech: ['QGIS', 'R statistics', 'EcoCrop', 'Regression'],
        desc: 'Նախագծի շրջանակում վերլուծվել է ՀՀ հյուսիսարևելյան շրջանների կլիմայական պայմանները, տրվել տեղումների և ջերմաստիճանի տարածական բաշխում։ EcoCrop մոդելի միջոցով իրականացվել է հաճարենու աճի պայմանների մոդելավորում 2100 կլիմայական սցենարի պայմաններում։',
        titleEn: 'Modelling the link between the distribution limits of beech and climate indicators in Armenia with GIS and EcoCrop',
        clientEn: 'A. Takhtajyan Institute of Botany of the NAS RA SNCO',
        descEn:
          'The project analysed the climate of north-eastern Armenia and mapped the spatial distribution of precipitation and temperature. The EcoCrop model was used to model the growing conditions of beech under a 2100 climate scenario.',
      },
    ],
  },
  {
    key: 'edu',
    title: 'GIS կրթություն',
    titleEn: 'GIS education',
    tile: T + 'edu_projects.jpg',
    items: [
      {
        slug: 'community-gis-seminar',
        card: P + 'edu_proj_04.jpg',
        img: P + 'edu_proj_04_1.jpg',
        title: '«Աշխարհագրական տեղեկատվական համակարգերը համայնքի կառավարման մեջ» սեմինար Ստեփանավան և Տաշիր համայնքների ներկայացուցիչների համար',
        client: '«Ստեփանավանի երիտասարդական կենտրոն» ՀԿ',
        year: '2026',
        duration: '1 ամիս',
        tech: ['QGIS', 'QField', 'Կադաստր', 'Համայնքային կառավարում'],
        desc: 'Սեմինարի ընթացքում Ստեփանավան և Տաշիր համայնքների ներկայացուցիչներին ներկայացվել է ԱՏՀ-ի կիրառությունը համայնքի կառավարման մեջ՝ կադաստրը որպես հարկաբազայի քարտեզ, արոտների և բնական ռեսուրսների կառավարում, ենթակառուցվածքների ռեգիստր և աղետների ռիսկի քարտեզագրում։ Ցույց է տրվել, թե ինչպես կարելի է QGIS-ով և պետական բաց տվյալներով (maparmenia.am, e-cadastre.am) սկսել համայնքի առաջին ԱՏՀ նախագիծը՝ առանց լիցենզիայի ծախսի։',
        titleEn: 'Seminar "Geographic information systems in community management" for representatives of the Stepanavan and Tashir communities',
        clientEn: 'Stepanavan Youth Center NGO',
        descEn:
          'The seminar introduced representatives of the Stepanavan and Tashir communities to the use of GIS in community management: the cadastre as a map of the tax base, the management of pastures and natural resources, an infrastructure register and disaster risk mapping. It showed how to start a community\'s first GIS project with QGIS and open government data (maparmenia.am, e-cadastre.am) at no licence cost.',
      },
      {
        slug: 'eia-center-training',
        card: P + 'edu_proj_03.jpg',
        img: P + 'edu_proj_03_1.jpg',
        title: '«ՀՀ ՇՄՆ Շրջակա միջավայրի վրա ազդեցության փորձաքննական կենտրոն» ՊՈԱԿ աշխատակիցների GIS վերապատրաստում',
        client: '«ՀՀ ՇՄՆ Շրջակա միջավայրի վրա ազդեցության փորձաքննական կենտրոն» ՊՈԱԿ',
        year: '2025',
        duration: '3 ամիս',
        tech: ['QGIS', 'ESIA', 'Spatial Analysis'],
        desc: 'Դասընթացը նախատեսված է մասնագետների համար, ովքեր ցանկանում են տիրապետել QGIS ծրագրային փաթեթին՝ շրջակա միջավայրի վրա ազդեցության գնահատման նպատակով:',
        titleEn: 'GIS training for the staff of the Environmental Impact Expertise Center SNCO of the RA Ministry of Environment',
        clientEn: 'Environmental Impact Expertise Center SNCO of the RA Ministry of Environment',
        descEn:
          'The course is designed for specialists who want to master the QGIS software for environmental impact assessment.',
      },
      {
        slug: 'volios-training',
        card: P + 'edu_proj_02.jpg',
        img: P + 'edu_proj_02_1.jpg',
        title: '«Վոլիոս նախագծային ինստիտուտ» ՓԲԸ աշխատակիցների GIS վերապատրաստում',
        client: '«Վոլիոս նախագծային ինստիտուտ» ՓԲԸ',
        year: '2022',
        duration: '2 ամիս',
        tech: ['QGIS', 'Digital Infrastructure', 'Mapping'],
        desc: 'Անձնակազմի վերապատրաստում ՀԷՑ-ի ենթակառուցվածքների թվայնացման և տարածական տվյալների կառավարման նպատակով:',
        titleEn: 'GIS training for the staff of Volios Design Institute CJSC',
        clientEn: 'Volios Design Institute CJSC',
        descEn:
          'Staff training in digitising the infrastructure of the Electric Networks of Armenia and managing spatial data.',
      },
      {
        slug: 'hetq-media-factory',
        card: P + 'edu_proj_01.jpg',
        img: P + 'edu_proj_01_1.jpg',
        title: 'Հետք մեդիա գործարան - Տվյալահեն լրագրություն',
        client: 'Հետաքննող լրագրողներ ՀԿ',
        year: '2021 - 2024',
        duration: '22 ամիս',
        tech: ['QGIS', 'Data Journalism', 'Spatial Media'],
        desc: 'Հայաստանում առաջին փորձն է արվել GIS կիրառել լրագրությունում։ Ուսանողների կողմից իրականացվել են բազմաթիվ հետաքննական աշխատանքներ՝ հիմնված տարածական վերլուծությունների վրա:',
        titleEn: 'Hetq Media Factory - data-driven journalism',
        clientEn: 'Investigative Journalists NGO',
        descEn:
          'The first attempt in Armenia to apply GIS in journalism. Students carried out numerous investigative pieces based on spatial analysis.',
      },
    ],
  },
  {
    key: 'survey',
    title: 'Չափագրում և քարտեզագրում',
    titleEn: 'Surveying and mapping',
    tile: T + 'survey_projects.jpg',
    items: [
      {
        slug: 'solar-site-mapping',
        card: P + 'survey_proj_01.jpg',
        img: P + 'survey_proj_01_1.jpg',
        title: 'Արևային կայանների տեղադրման համար համայնքային հողամասերի քարտեզագրում',
        client: 'Արամ Պետրոսյան Լեոնիդի ԱՁ',
        year: '2026',
        duration: '2 ամիս',
        tech: ['AutoCAD', 'QGIS', 'ALOS DEM', 'Կադաստր'],
        desc: 'Շիրակի, Լոռու, Գեղարքունիքի և Տավուշի մարզերի վեց համայնքում (Ամասիա, Սպիտակ, Ախուրյան, Անի, Մարտունի, Նոյեմբերյան) ուսումնասիրվել են համայնքային սեփականություն հանդիսացող հողամասեր՝ արևային կայանների տեղադրման համար։ Յուրաքանչյուրի համար գնահատվել է արևային ճառագայթման տարեկան ներուժը և հեռավորությունը 10 կՎ գծից, կազմվել են իրադրային հատակագծեր, կոորդինատներով հողամասի հատակագծեր և ռելիեֆի քարտեզներ։',
        titleEn: 'Mapping community land plots for solar power plants',
        clientEn: 'Aram Petrosyan Leonid IE',
        descEn:
          'Community-owned land plots in six communities of the Shirak, Lori, Gegharkunik and Tavush provinces (Amasia, Spitak, Akhuryan, Ani, Martuni, Noyemberyan) were studied for solar power plants. For each, the annual solar radiation potential and the distance to a 10 kV line were assessed, and site layout plans, plot plans with coordinates and relief maps were prepared.',
      },
    ],
  },
  {
    key: 'our',
    title: 'Մեր նախագծերը',
    titleEn: 'All our projects',
    tile: T + 'our_projects.jpg',
    items: [
      {
        slug: 'flood-information-platform',
        card: P + 'our_proj_01.jpg',
        img: P + 'our_proj_01_1.jpg',
        title: 'ՀՀ-ում ջրհեղեղների տեղեկատվական հարթակ',
        client: 'Սեփական նախաձեռնություն',
        site: 'https://floods.geogeeks.am/',
        year: '2026',
        duration: 'Շարունակական',
        tech: ['HTML', 'CSS', 'JavaScript', 'GitHub'],
        desc: 'Հարթակը մեր մտահաղացումն ու նախաձեռնությունն է, որը նպատակ ունի հավաքագրելու տարբեր սոցիալական հարթակներում օգտատերերի կողմից ջրհեղեղների վերաբերյալ տեսանյութերի հրապարակումները։',
        titleEn: 'Flood information platform for Armenia',
        clientEn: 'Own initiative',
        descEn:
          'The platform is our own idea and initiative: it gathers the videos about floods that users publish on various social platforms.',
      },
      {
        slug: 'berqategh',
        card: P + 'our_proj_02.jpg',
        img: P + 'our_proj_02_1.jpg',
        title: 'ԲերքաՏեղ - գյուղմթերքի քարտեզային հարթակ',
        client: 'Սեփական նախաձեռնություն',
        site: 'https://berqategh.am/',
        year: '2026',
        duration: 'Շարունակական',
        tech: ['React', 'TypeScript', 'MapLibre', 'Supabase'],
        desc: 'Հարթակը մեր նախաձեռնությունն է, որը կապում է Հայաստանի փոքր ֆերմերային տնտեսություններին անմիջապես գնորդի հետ՝ առանց միջնորդի։ Վաճառողը մեկ րոպեում քարտեզի վրա տեղադրում է իր բերքի հայտարարությունը, իսկ գնորդը ֆիլտրերով գտնում է իրեն ամենամոտ առաջարկը և կապվում ուղիղ։',
        titleEn: 'BerqaTegh - a map platform for farm produce',
        clientEn: 'Own initiative',
        descEn:
          'The platform is our initiative that connects Armenia\'s small farms directly with buyers, with no middleman. A seller puts a listing of their produce on the map in a minute, and a buyer uses filters to find the nearest offer and gets in touch directly.',
      },
    ],
  },
];

export function getSector(key: string): Sector | undefined {
  return sectors.find((s) => s.key === key);
}

export function getProject(sectorKey: string, slug: string): Project | undefined {
  return getSector(sectorKey)?.items.find((p) => p.slug === slug);
}

/** Last four digits of the year field, so ranges such as "2021 - 2024" sort by their end. */
function yearNum(year: string): number {
  return parseInt(year.slice(-4), 10) || 0;
}

/**
 * The three newest projects across sectors: the most recent project of each
 * sector, own-initiative work excluded (it already carries the home hero),
 * sorted by year and cut to three. Computed so the row follows new data.
 */
export function latestProjects(limit = 3) {
  return sectors
    .filter((sector) => sector.key !== 'our' && sector.items.length > 0)
    .map((sector) => {
      const newest = sector.items.reduce((a, b) => (yearNum(b.year) > yearNum(a.year) ? b : a));
      return { sector, project: newest };
    })
    .sort((a, b) => yearNum(b.project.year) - yearNum(a.project.year))
    .slice(0, limit);
}
