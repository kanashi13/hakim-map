import type {
  CameraPreset,
  CampusCategory,
  CampusLocation,
  ComputedRoute,
  RouteEdge,
  RouteNode,
} from '../types/campus';
const asset = (p: string) =>
  `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

/**
 * Verified main campus center of Hakim Sabzevari University
 * (سبزوار، توحیدشهر، جاده سبزوار - طبس)
 */
export const HSU_CENTER = {
  lat: 36.2971,
  lng: 57.6798,
  elevationMeters: 1018,
  areaHectares: 210,
  foundedYear: 1987,
  city: 'سبزوار، خراسان رضوی',
  address: 'سبزوار، توحیدشهر، جاده سبزوار - طبس (بلوار شهدای هسته‌ای)، پردیس دانشگاه حکیم سبزواری',
  website: 'https://hsu.ac.ir',
  timezone: 'Asia/Tehran',
};

export const OFFICIAL_MAP_IMAGE = asset('assets/campus/hsu_official_map.jpg');

/**
 * Rotated affine georeference solved via least-squares fit against 13 verified
 * OpenStreetMap landmarks inside Hakim Sabzevari University campus (accounts for ~7° NNE tilt).
 */
export function worldToLatLng(x: number, z: number): { lat: number; lng: number } {
  const sx = x / SCENE_SCALE;
  const sz = z / SCENE_SCALE;
  return {
    lat: 36.2970186 - 0.000004312 * sx - 0.000068731 * sz,
    lng: 57.6797235 + 0.000062827 * sx - 0.000007628 * sz,
  };
}

export const SCENE_SCALE = 5.2;

export const CATEGORY_META: Record<
  CampusCategory,
  { label: string; color: string; darkColor: string; short: string }
> = {
  faculty: {
    label: 'دانشکده‌ها',
    color: '#0d7377',
    darkColor: '#2dd4bf',
    short: 'دانشکده',
  },
  admin: {
    label: 'اداری و ورودی‌ها',
    color: '#334155',
    darkColor: '#94a3b8',
    short: 'اداری',
  },
  culture: {
    label: 'فرهنگی، مسجد و کتابخانه',
    color: '#0f766e',
    darkColor: '#5eead4',
    short: 'فرهنگی',
  },
  dormitory: {
    label: 'مجتمع‌های خوابگاهی',
    color: '#b45309',
    darkColor: '#fbbf24',
    short: 'خوابگاه',
  },
  welfare: {
    label: 'رفاهی، تغذیه و خدمات',
    color: '#475569',
    darkColor: '#cbd5e1',
    short: 'رفاهی',
  },
  sports: {
    label: 'مجموعه‌های ورزشی',
    color: '#0369a1',
    darkColor: '#38bdf8',
    short: 'ورزشی',
  },
  research: {
    label: 'کارگاه‌ها و فناوری',
    color: '#1e40af',
    darkColor: '#60a5fa',
    short: 'کارگاهی',
  },
  landmark: {
    label: 'پارک و فضاهای سبز',
    color: '#15803d',
    darkColor: '#4ade80',
    short: 'فضای سبز',
  },
};

/**
 * Optional exact verified OpenStreetMap GPS override for zero-meter map alignment.
 */
function makeLocation(
  data: Omit<CampusLocation, 'lat' | 'lng'> & { exactLatLng?: [number, number] }
): CampusLocation {
  const { exactLatLng, ...rest } = data;
  if (exactLatLng) {
    return { ...rest, lat: exactLatLng[0], lng: exactLatLng[1] };
  }
  const { lat, lng } = worldToLatLng(
    data.pos3d.x * SCENE_SCALE,
    data.pos3d.z * SCENE_SCALE
  );
  return { ...rest, lat, lng };
}

/**
 * Complete HSU campus catalog reconstructed EXACTLY from the official university map
 * (`نقشه‌ی راهنمای دانشگاه حکیم سبزواری — روابط عمومی دانشگاه`).
 * North = -Z (top of official map), South = +Z (bottom), West = -X (left), East = +X (right: Sabzevar–Tabas Rd).
 */
export const CAMPUS_LOCATIONS: CampusLocation[] = [
  // ---- FAR NORTH: North of خیابان کارآفرینی ----
  makeLocation({
    id: 'workshops-labs',
    name: 'سوله‌های کارگاهی و آزمایشگاهی',
    englishName: 'Workshop & Laboratory Hangars',
    shortLabel: 'سوله‌های کارگاهی',
    category: 'research',
    archetype: 'workshops',
    zone: 'شمال خیابان کارآفرینی',
    description:
      'مجموعه سوله‌های صنعتی، کارگاه‌های فنی و آزمایشگاه‌های تخصصی در شمالی‌ترین بخش پردیس دانشگاه حکیم سبزواری در امتداد خیابان کارآفرینی.',
    departments: ['کارگاه‌های ماشین‌ابزار و جوش', 'آزمایشگاه‌های بتن و خاک', 'واحدهای کارگاهی مهندسی مکانیک و مواد'],
    floors: 1,
    areaSqm: 9600,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۷:۰۰',
    accessNote: 'دسترسی از خیابان کارآفرینی و خیابان دانش.',
    pos3d: { x: 20, z: -85, rotation: 0 },
    footprint: { w: 56, d: 14, h: 6.5 },
    accentColor: '#0284c7',
    roofColor: '#38bdf8',
    wallTone: 'modern-white',
    routeNodeId: 'n_workshops',
    exactLatLng: [36.30228, 57.68135],
  }),

  // ---- NORTH-EAST ZONE (East of خیابان دانش) ----
  makeLocation({
    id: 'faculty-engineering',
    name: 'دانشکده فنی‌مهندسی و برق و کامپیوتر',
    englishName: 'Faculty of Engineering, Electrical & Computer',
    shortLabel: 'فنی‌مهندسی و برق',
    category: 'faculty',
    archetype: 'engineering-dumbbell',
    zone: 'شرق خیابان دانش (شمال)',
    description:
      'بنای شاخص و چندضلع‌ی دوباله (فرم هندسی خاص نقشه رسمی) در ضلع شرقی خیابان دانش، میزبان دانشکده‌های فنی‌مهندسی و مهندسی برق و کامپیوتر.',
    departments: [
      'مهندسی مکانیک و عمران',
      'مهندسی مواد، پلیمر و صنایع',
      'مهندسی برق (الکترونیک، قدرت، کنترل، مخابرات)',
      'مهندسی کامپیوتر و هوش مصنوعی',
    ],
    floors: 4,
    areaSqm: 15800,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۲۰:۰۰',
    accessNote: 'قرارگرفته در جنوب خیابان کارآفرینی با دسترسی مستقیم از خیابان دانش.',
    pos3d: { x: 7, z: -55, rotation: 0 },
    footprint: { w: 28, d: 12, h: 13.5 },
    accentColor: '#0369a1',
    roofColor: '#60a5fa',
    wallTone: 'slate-glass',
    routeNodeId: 'n_eng',
    photoUrl: asset('assets/campus/hsu_promenade.jpg'),
    photoCaption: 'ورودی و نمای آجری محور دانشکده‌ها',
    exactLatLng: [36.30101, 57.680382],
    featured: true,
  }),
  makeLocation({
    id: 'faculty-petroleum',
    name: 'دانشکده مهندسی نفت و پتروشیمی',
    englishName: 'Faculty of Petroleum & Chemical Engineering',
    shortLabel: 'نفت و پتروشیمی',
    category: 'faculty',
    archetype: 'petroleum-cross',
    zone: 'شرق خیابان دانش (شمال)',
    description:
      'ساختمان با پلان صلیبی‌شکل آبی‌رنگ در نقشه رسمی دانشگاه، ویژه گروه‌های مهندسی نفت، شیمی و پتروشیمی در شرق دانشکده فنی‌مهندسی.',
    departments: ['مهندسی نفت و مخازن', 'مهندسی شیمی و پتروشیمی', 'آزمایشگاه‌های فرآیند و ترمودینامیک'],
    floors: 3,
    areaSqm: 8200,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۸:۳۰',
    accessNote: 'همجوار خیابان کارآفرینی و مسیر پیاده به تریا و علوم پایه.',
    pos3d: { x: 30, z: -55, rotation: 0 },
    footprint: { w: 14, d: 14, h: 11.5 },
    accentColor: '#1e3a8a',
    roofColor: '#3b82f6',
    wallTone: 'modern-white',
    routeNodeId: 'n_petro',
    exactLatLng: [36.301, 57.68172],
    featured: true,
  }),
  makeLocation({
    id: 'faculty-new-tech',
    name: 'دانشکده فناوری‌های نوین و علوم میان‌رشته‌ای',
    englishName: 'New Technologies & Interdisciplinary Wing',
    shortLabel: 'فناوری‌های نوین',
    category: 'faculty',
    archetype: 'new-tech',
    zone: 'شرق دانشکده نفت و پتروشیمی',
    description:
      'ساختمان مربعی شمال شرق پردیس (بخش صورتی‌رنگ نقشه رسمی) مختص آزمایشگاه‌های فناوری‌های نوین، انرژی‌های تجدیدپذیر و گروه‌های جدید.',
    departments: ['نانوفناوری و مواد نوین', 'انرژی‌های تجدیدپذیر', 'زیست‌فناوری'],
    floors: 3,
    areaSqm: 5600,
    hours: 'شنبه تا چهارشنبه: ۸:۰۰ تا ۱۸:۰۰',
    accessNote: 'نزدیک خیابان سربداران و خیابان کارآفرینی.',
    pos3d: { x: 47, z: -55, rotation: 0 },
    footprint: { w: 10, d: 10, h: 10 },
    accentColor: '#be185d',
    roofColor: '#f472b6',
    wallTone: 'modern-white',
    routeNodeId: 'n_newtech',
    exactLatLng: [36.30098, 57.68276],
  }),
  makeLocation({
    id: 'central-cafeteria',
    name: 'تریا مرکزی دانشجویی',
    englishName: 'Central Campus Cafeteria (Teria)',
    shortLabel: 'تریا',
    category: 'welfare',
    archetype: 'cafeteria',
    zone: 'محور میان دانشکده‌ها',
    description:
      'تریا و فضای استراحت دانشجویی واقع در حد فاصل دانشکده نفت و پتروشیمی و مجتمع آموزشی علوم انسانی (بلاک قرمزرنگ نقشه رسمی).',
    departments: ['کافی‌شاپ و بوفه دانشجویی', 'فضای نشیمن باز و مسقف'],
    floors: 1,
    areaSqm: 1650,
    hours: 'همه‌روزه در ساعات آموزشی: ۷:۳۰ تا ۱۸:۳۰',
    accessNote: 'در مجاورت فضای سبز و مسیر پیاده میان علوم پایه و مهندسی.',
    pos3d: { x: 26, z: -38, rotation: 0 },
    footprint: { w: 11, d: 8, h: 5.5 },
    accentColor: '#b91c1c',
    roofColor: '#dc2626',
    wallTone: 'brick',
    routeNodeId: 'n_cafeteria',
    exactLatLng: [36.29965, 57.681367],
  }),
  makeLocation({
    id: 'faculty-sciences',
    name: 'مجتمع آموزشی علوم پایه',
    englishName: 'Basic Sciences Educational Complex',
    shortLabel: 'علوم پایه',
    category: 'faculty',
    archetype: 'sciences-combo',
    zone: 'شرق خیابان دانش (میانی)',
    description:
      'مجتمع دوقسمتی شامل بلوک Cشکل صورتی در غرب و بلوک پلکانی آبی‌رنگ در شرق، میزبان کلاس‌ها و آزمایشگاه‌های فیزیک، شیمی، زیست‌شناسی، ریاضی و علوم کامپیوتر.',
    departments: ['فیزیک و شیمی', 'زیست‌شناسی و زمین‌شناسی', 'ریاضی و آمار', 'علوم کامپیوتر'],
    floors: 4,
    areaSqm: 13800,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۹:۰۰',
    accessNote: 'دارای مسیر مستقیم به صحن چمن‌کاری‌شده مرکزی و دانشکده علوم انسانی.',
    pos3d: { x: 6, z: -24, rotation: 0 },
    footprint: { w: 28, d: 16, h: 12.5 },
    accentColor: '#0284c7',
    roofColor: '#e879f9',
    wallTone: 'travertine',
    routeNodeId: 'n_sciences',
    photoUrl: asset('assets/campus/hsu_promenade.jpg'),
    photoCaption: 'راهروی ورودی آجری مجتمع‌های آموزشی',
    exactLatLng: [36.298748, 57.680142],
    featured: true,
  }),
  makeLocation({
    id: 'faculty-humanities',
    name: 'مجتمع آموزشی علوم انسانی',
    englishName: 'Humanities & Social Sciences Complex',
    shortLabel: 'علوم انسانی',
    category: 'faculty',
    archetype: 'humanities-court',
    zone: 'مرکز شرق پردیس',
    description:
      'مجموعه بزرگ حیاط‌مرکزی آبی‌رنگ در نقشه رسمی، شامل دانشکده‌های ادبیات و علوم انسانی، الهیات و معارف اسلامی و جغرافیا و علوم محیطی.',
    departments: [
      'زبان و ادبیات فارسی، عربی و انگلیسی',
      'تاریخ، حقوق و علوم تربیتی',
      'الهیات و معارف اسلامی',
      'جغرافیا، اقلیم‌شناسی و GIS',
    ],
    floors: 3,
    areaSqm: 15200,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۹:۰۰',
    accessNote: 'دارای حیاط مرکزی و میدانچه سنگ‌فرش شرقی به سمت ورودی شرقی.',
    pos3d: { x: 34, z: -24, rotation: 0 },
    footprint: { w: 24, d: 18, h: 11.5 },
    accentColor: '#0284c7',
    roofColor: '#38bdf8',
    wallTone: 'travertine',
    routeNodeId: 'n_hum',
    photoUrl: asset('assets/campus/hsu_promenade.jpg'),
    photoCaption: 'ورودی و پل ارتباطی مجتمع آموزشی علوم انسانی',
    exactLatLng: [36.298671, 57.682223],
    featured: true,
  }),

  // ---- NORTH-WEST ZONE (West of خیابان دانش) ----
  makeLocation({
    id: 'central-dining',
    name: 'غذاخوری مرکزی (سلف‌سرویس)',
    englishName: 'Central Dining Hall (Self-Service)',
    shortLabel: 'غذاخوری مرکزی',
    category: 'welfare',
    archetype: 'dining-octagon',
    zone: 'غرب خیابان دانش (شمال)',
    description:
      'ساختمان شاخص هشت‌ضلعی/پروانه‌ای با سقف قرمزرنگ در نقشه رسمی، با نمای آجری کرم‌رنگ و پلکان پهن ورودی طبق تصویر مستند دانشگاه.',
    departments: ['سالن تغذیه برادران و خواهران', 'اداره امور تغذیه', 'رزرو و توزیع وعده‌های غذایی'],
    floors: 2,
    areaSqm: 5800,
    hours: 'صبحانه ۷-۸:۳۰ · ناهار ۱۱:۳۰-۱۳:۳۰ · شام ۱۸-۱۹:۳۰',
    accessNote: 'دسترسی از خیابان دانش و خیابان بیهقی در مجاورت باغ شمالی.',
    pos3d: { x: -32, z: -40, rotation: 0 },
    footprint: { w: 18, d: 16, h: 8.5 },
    accentColor: '#b91c1c',
    roofColor: '#991b1b',
    wallTone: 'travertine',
    routeNodeId: 'n_dining',
    photoUrl: asset('assets/campus/hsu_dining.jpg'),
    photoCaption: 'تصویر واقعی سردر و پلکان غذاخوری مرکزی دانشگاه حکیم سبزواری',
    exactLatLng: [36.299743, 57.678404],
    featured: true,
  }),
  makeLocation({
    id: 'central-admin',
    name: 'سازمان مرکزی و ریاست دانشگاه',
    englishName: 'Central Administration & Presidency',
    shortLabel: 'سازمان مرکزی',
    category: 'admin',
    archetype: 'admin-tower',
    zone: 'غرب خیابان دانش (هسته مرکزی)',
    description:
      'بنای باشکوه نئوکلاسیک با نمای سنگ تراورتن کرم، ستون‌های بلند متقارن، ورودی شیشه‌ای آبی‌رنگ و حوض و میدانچه سنگ‌فرش مقابل (مطابق عکس رسمی دانشگاه).',
    departments: ['حوزه ریاست', 'دبیرخانه و روابط عمومی', 'معاونت اداری و مالی', 'مدیریت حراست و امور عمومی'],
    floors: 4,
    areaSqm: 11400,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۴:۳۰',
    accessNote: 'مستقر در ضلع غربی خیابان دانش روبه‌روی محور چمن‌کاری‌شده مرکزی.',
    pos3d: { x: -21, z: -15, rotation: -Math.PI / 2 },
    footprint: { w: 22, d: 10, h: 13.5 },
    accentColor: '#334155',
    roofColor: '#475569',
    wallTone: 'travertine',
    routeNodeId: 'n_admin',
    photoUrl: asset('assets/campus/hsu_admin.jpg'),
    photoCaption: 'نمای واقعی سازمان مرکزی و صحن سنگ‌فرش مقابل آن',
    exactLatLng: [36.29788, 57.67862],
    featured: true,
  }),
  makeLocation({
    id: 'central-library',
    name: 'کتابخانه مرکزی، معاونت پژوهشی و فناوری اطلاعات',
    englishName: 'Central Library, Research & IT Center',
    shortLabel: 'کتابخانه مرکزی',
    category: 'culture',
    archetype: 'library',
    zone: 'غرب سازمان مرکزی',
    description:
      'مجموعه کتابخانه مرکزی، موزه زیست‌بوم‌گرایی، مرکز اسناد، معاونت پژوهشی و مرکز فناوری اطلاعات در امتداد خیابان بیهقی.',
    departments: ['مخزن و امانت کتاب', 'تالارهای مطالعه', 'معاونت پژوهشی', 'مرکز فناوری اطلاعات (IT)'],
    floors: 3,
    areaSqm: 9800,
    hours: 'شنبه تا پنج‌شنبه: ۷:۴۵ تا ۲۰:۰۰',
    accessNote: 'دسترسی مستقیم از میدانچه سازمان مرکزی و خیابان بیهقی.',
    pos3d: { x: -42, z: -14, rotation: 0 },
    footprint: { w: 15, d: 13, h: 11 },
    accentColor: '#0f766e',
    roofColor: '#0d9488',
    wallTone: 'travertine',
    routeNodeId: 'n_library',
    exactLatLng: [36.29795, 57.67702],
    featured: true,
  }),
  makeLocation({
    id: 'international-conference',
    name: 'مجتمع همایش‌های بین‌المللی',
    englishName: 'International Conference Complex',
    shortLabel: 'مجتمع همایش‌ها',
    category: 'culture',
    archetype: 'auditorium',
    zone: 'شرق مسجد دانشگاه',
    description:
      'تالارهای برگزاری همایش‌ها، سمینارهای ملی و بین‌المللی و آیین‌های دانشگاهی در مجاورت کتابخانه مرکزی و مسجد دانشگاه.',
    departments: ['تالار اصلی کنفرانس‌ها', 'سالن‌های نشست تخصصی', 'لابی نمایشگاهی'],
    floors: 2,
    areaSqm: 4400,
    hours: 'مطابق جدول رویدادها (۸:۰۰ تا ۲۰:۰۰)',
    accessNote: 'در ضلع غربی خیابان دانش، شمال مهدیه.',
    pos3d: { x: -24, z: -1, rotation: 0 },
    footprint: { w: 12, d: 16, h: 9 },
    accentColor: '#1e3a5f',
    roofColor: '#334155',
    wallTone: 'slate-glass',
    routeNodeId: 'n_conf',
    exactLatLng: [36.2976, 57.67778],
  }),
  makeLocation({
    id: 'imam-reza-mosque',
    name: 'مسجد دانشگاه حکیم سبزواری',
    englishName: 'University Mosque',
    shortLabel: 'مسجد دانشگاه',
    category: 'culture',
    archetype: 'mosque',
    zone: 'غرب خیابان دانش (محور فرهنگی)',
    description:
      'مسجد دانشگاه با سردر باشکوه دوپایه‌ای کرم‌رنگ، کتیبه «مسجد دانشگاه» و گنبد فیروزه‌ای کاشی‌کاری‌شده در پسِ قاب ورودی (مطابق عکس رسمی).',
    departments: ['شبستان برادران و خواهران', 'کانون قرآن و عترت', 'برگزاری نماز جماعت و مراسم‌ها'],
    floors: 2,
    areaSqm: 3800,
    hours: 'همه‌روزه در اوقات شرعی تا ۲۲:۰۰',
    accessNote: 'در جنوب کتابخانه مرکزی و مجاور خیابان بیهقی.',
    pos3d: { x: -42, z: +2, rotation: 0 },
    footprint: { w: 16, d: 12, h: 12.5 },
    accentColor: '#0f766e',
    roofColor: '#14b8a6',
    wallTone: 'travertine',
    routeNodeId: 'n_mosque',
    photoUrl: asset('assets/campus/hsu_mosque.jpg'),
    photoCaption: 'تصویر واقعی سردر دوپایه‌ای و گنبد فیروزه‌ای مسجد دانشگاه',
    exactLatLng: [36.29588, 57.67798],
    featured: true,
  }),
  makeLocation({
    id: 'mahdiyeh',
    name: 'مهدیه دانشگاه',
    englishName: 'Mahdiyeh Religious Hall',
    shortLabel: 'مهدیه',
    category: 'culture',
    archetype: 'mahdiyeh',
    zone: 'شمال خیابان نیایش',
    description:
      'تالار مذهبی و فرهنگی مهدیه با سقف سبزرنگ در نقشه رسمی، واقع در جنوب شرقی مسجد و در تقاطع خیابان دانش و خیابان نیایش.',
    departments: ['محافل مذهبی و فرهنگی', 'آیین‌های دانشجویی'],
    floors: 1,
    areaSqm: 1900,
    hours: 'مطابق برنامه مراسم‌های فرهنگی',
    accessNote: 'در مجاورت فضای سبز تقاطع خیابان‌های دانش و نیایش.',
    pos3d: { x: -24, z: +10, rotation: 0 },
    footprint: { w: 11, d: 7, h: 6.5 },
    accentColor: '#15803d',
    roofColor: '#22c55e',
    wallTone: 'travertine',
    routeNodeId: 'n_mahdiyeh',
    exactLatLng: [36.295941, 57.678251],
  }),

  // ---- CENTRAL CULTURAL STRIP & EAST GATE ----
  makeLocation({
    id: 'edu-vp',
    name: 'معاونت آموزشی و تحصیلات تکمیلی',
    englishName: 'Educational & Graduate Affairs VC',
    shortLabel: 'معاونت آموزشی',
    category: 'admin',
    archetype: 'office-bar',
    zone: 'جنوب محور باغ مرکزی',
    description:
      'ساختمان اداری معاونت آموزشی در ضلع جنوبی محور باغ مرکزی و مقابل مجتمع علوم انسانی.',
    departments: ['اداره آموزش کل', 'تحصیلات تکمیلی', 'برنامه‌ریزی درسی'],
    floors: 2,
    areaSqm: 3400,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۴:۳۰',
    accessNote: 'متصل به گذر سنگ‌فرش مرکزی.',
    pos3d: { x: 24, z: -8, rotation: 0 },
    footprint: { w: 22, d: 6, h: 8 },
    accentColor: '#475569',
    roofColor: '#94a3b8',
    wallTone: 'travertine',
    routeNodeId: 'n_eduvp',
    exactLatLng: [36.29695, 57.68072],
  }),
  makeLocation({
    id: 'rahbari-office',
    name: 'نهاد نمایندگی مقام معظم رهبری',
    englishName: 'Cultural & Advisory Representation Office',
    shortLabel: 'نهاد رهبری',
    category: 'culture',
    archetype: 'office-bar',
    zone: 'محور فرهنگی میانی',
    description:
      'دفتر نهاد نمایندگی مقام معظم رهبری در دانشگاه حکیم سبزواری، واقع در ضلع شرقی خیابان دانش و جنوب باغ مرکزی.',
    departments: ['معاونت فرهنگی و سیاسی', 'مشاوره و کرسی‌های آزاداندیشی'],
    floors: 2,
    areaSqm: 2400,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۴:۳۰',
    accessNote: 'در مجاورت معاونت فرهنگی.',
    pos3d: { x: 5, z: -2, rotation: 0 },
    footprint: { w: 12, d: 7, h: 7.5 },
    accentColor: '#9d174d',
    roofColor: '#ec4899',
    wallTone: 'travertine',
    routeNodeId: 'n_rahbari',
    exactLatLng: [36.29698, 57.67978],
  }),
  makeLocation({
    id: 'cultural-vp',
    name: 'معاونت فرهنگی، اجتماعی و دانشجویی',
    englishName: 'Cultural, Social & Student Affairs VC',
    shortLabel: 'معاونت فرهنگی',
    category: 'admin',
    archetype: 'office-bar',
    zone: 'محور فرهنگی میانی',
    description:
      'مرکز امور فرهنگی، تشکل‌ها و کانون‌های دانشجویی، امور رفاهی، وام و خوابگاه‌ها در شرق نهاد رهبری.',
    departments: ['اداره امور خوابگاه‌ها', 'کانون‌ها و انجمن‌های علمی', 'صندوق رفاه دانشجویی'],
    floors: 2,
    areaSqm: 3200,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۴:۳۰',
    accessNote: 'دسترسی آسان به غذاخوری پردیسان و ورودی شرقی.',
    pos3d: { x: 28, z: -1, rotation: 0 },
    footprint: { w: 12, d: 7, h: 8 },
    accentColor: '#334155',
    roofColor: '#64748b',
    wallTone: 'travertine',
    routeNodeId: 'n_cultvp',
    exactLatLng: [36.29692, 57.6818],
  }),
  makeLocation({
    id: 'pardisan-dining',
    name: 'غذاخوری پردیسان',
    englishName: 'Pardisan Dining Hall',
    shortLabel: 'غذاخوری پردیسان',
    category: 'welfare',
    archetype: 'dining-hall',
    zone: 'شمال خیابان نیایش',
    description:
      'مجموعه تغذیه پردیسان در شمال خیابان نیایش و مجاورت بوستان و بلوار درخت‌کاری‌شده دانشگاه (مطابق عکس رسمی).',
    departments: ['سالن تغذیه پردیسان', 'خدمات پذیرایی همایش‌ها'],
    floors: 2,
    areaSqm: 4100,
    hours: 'ناهار ۱۱:۳۰ تا ۱۳:۳۰ · شام ۱۸:۰۰ تا ۱۹:۳۰',
    accessNote: 'نزدیک به ورودی شرقی و خوابگاه گلستان.',
    pos3d: { x: 18, z: +9, rotation: 0 },
    footprint: { w: 18, d: 8, h: 7.5 },
    accentColor: '#0d7377',
    roofColor: '#475569',
    wallTone: 'travertine',
    routeNodeId: 'n_pardisan',
    photoUrl: asset('assets/campus/hsu_park.jpg'),
    photoCaption: 'معبر درخت‌کاری‌شده و نمای غذاخوری پردیسان دانشگاه',
    exactLatLng: [36.29687, 57.68278],
  }),
  makeLocation({
    id: 'east-gate',
    name: 'ورودی شرقی (جاده سبزوار - طبس)',
    englishName: 'Main East Entrance Gate (Sabzevar–Tabas Rd)',
    shortLabel: 'ورودی شرقی',
    category: 'admin',
    archetype: 'east-gate',
    zone: 'ضلع شرقی — جاده سبزوار - طبس',
    description:
      'سردر اصلی و معروف آجری دانشگاه حکیم سبزواری رو به جاده سبزوار-طبس با طاق مربع آجری، نگهبانی، باغچه گل‌های سفید و دسترسی مستقیم به خیابان سربداران.',
    departments: ['انتظامات و نگهبانی شرقی', 'ایستگاه سرویس‌های ایاب‌وذهاب'],
    floors: 1,
    areaSqm: 1400,
    hours: 'شبانه‌روزی (۲۴ ساعته)',
    accessNote: 'ورودی اصلی از جاده سبزوار - طبس روبه‌روی مهمانسرای صبا.',
    pos3d: { x: 60, z: -12, rotation: -Math.PI / 2 },
    footprint: { w: 16, d: 7, h: 9.5 },
    accentColor: '#9a3412',
    roofColor: '#7c2d12',
    wallTone: 'brick',
    routeNodeId: 'n_eastgate',
    photoUrl: asset('assets/campus/hsu_east_gate.jpg'),
    photoCaption: 'تصویر واقعی سردر آجری ورودی شرقی از جاده سبزوار - طبس',
    exactLatLng: [36.29732, 57.68362],
    featured: true,
  }),
  makeLocation({
    id: 'saba-guesthouse',
    name: 'مهمانسرای صبا',
    englishName: 'Saba Guesthouse',
    shortLabel: 'مهمانسرای صبا',
    category: 'welfare',
    archetype: 'guesthouse',
    zone: 'شرق جاده سبزوار - طبس',
    description:
      'مهمانسرای دانشگاه در آن‌سوی جاده سبزوار - طبس، درست مقابل ورودی شرقی پردیس جهت اسکان مهمانان و اساتید مدعو.',
    departments: ['پذیرش مهمانان همایش‌ها', 'اسکان اساتید مدعو'],
    floors: 2,
    areaSqm: 2200,
    hours: 'شبانه‌روزی با هماهنگی قبلی',
    accessNote: 'خارج از ضلع شرقی پردیس اصلی در حاشیه جاده سبزوار-طبس.',
    pos3d: { x: 82, z: -14, rotation: 0 },
    footprint: { w: 12, d: 10, h: 7.5 },
    accentColor: '#b45309',
    roofColor: '#92400e',
    wallTone: 'travertine',
    routeNodeId: 'n_eastgate',
    exactLatLng: [36.29735, 57.68455],
  }),

  // ---- MIDDLE-SOUTH ZONE: between خیابان نیایش & خیابان بوستان ----
  makeLocation({
    id: 'sports-hall-1',
    name: 'سالن ورزشی شماره ۱',
    englishName: 'Sports Hall No. 1',
    shortLabel: 'سالن ورزشی ۱',
    category: 'sports',
    archetype: 'sports-arena',
    zone: 'مجموعه ورزشی (غرب خیابان دانش)',
    description:
      'سالن سرپوشیده شماره ۱ ویژه فوتسال، والیبال، بسکتبال و رویدادهای ورزشی دانشجویی در جنوب خیابان نیایش.',
    departments: ['سالن چندمنظوره', 'رختکن و انبار تجهیزات'],
    floors: 1,
    areaSqm: 3800,
    hours: '۸:۰۰ تا ۲۲:۰۰',
    accessNote: 'مجاور دانشکده تربیت بدنی و استخر.',
    pos3d: { x: -42, z: +24, rotation: 0 },
    footprint: { w: 14, d: 8, h: 8.5 },
    accentColor: '#b91c1c',
    roofColor: '#991b1b',
    wallTone: 'modern-white',
    routeNodeId: 'n_sports1',
    exactLatLng: [36.2953, 57.67682],
  }),
  makeLocation({
    id: 'faculty-sports',
    name: 'دانشکده تربیت بدنی و علوم ورزشی',
    englishName: 'Faculty of Physical Education & Sport Sciences',
    shortLabel: 'تربیت بدنی',
    category: 'faculty',
    archetype: 'office-bar',
    zone: 'مجموعه ورزشی (غرب خیابان دانش)',
    description:
      'ساختمان آموزشی دانشکده علوم ورزشی واقع بین سالن ورزشی شماره ۱ و مجموعه استخر و سالن بدنسازی.',
    departments: ['فیزیولوژی ورزشی', 'مدیریت ورزشی', 'رفتار حرکتی و آسیب‌شناسی'],
    floors: 3,
    areaSqm: 4200,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۸:۰۰',
    accessNote: 'دسترسی مستقیم از خیابان بیهقی و خیابان دانش.',
    pos3d: { x: -43, z: +33, rotation: 0 },
    footprint: { w: 12, d: 7, h: 9.5 },
    accentColor: '#0284c7',
    roofColor: '#2563eb',
    wallTone: 'modern-white',
    routeNodeId: 'n_pedu',
    exactLatLng: [36.29498, 57.67668],
  }),
  makeLocation({
    id: 'indoor-pool',
    name: 'استخر سرپوشیده و سالن بدنسازی',
    englishName: 'Indoor Swimming Pool & Gym',
    shortLabel: 'استخر و بدنسازی',
    category: 'sports',
    archetype: 'pool',
    zone: 'مجموعه ورزشی (غرب خیابان دانش)',
    description:
      'استخر سرپوشیده دانشگاه حکیم سبزواری همراه با سونا، جکوزی و سالن بدنسازی مجهز.',
    departments: ['استخر بزرگسالان و آموزشی', 'سونا و جکوزی', 'سالن بدنسازی'],
    floors: 1,
    areaSqm: 4600,
    hours: 'همه‌روزه مطابق جدول سانس‌ها',
    accessNote: 'جنوب دانشکده تربیت بدنی در حاشیه خیابان بیهقی.',
    pos3d: { x: -42, z: +42, rotation: 0 },
    footprint: { w: 14, d: 9, h: 7 },
    accentColor: '#0284c7',
    roofColor: '#b91c1c',
    wallTone: 'slate-glass',
    routeNodeId: 'n_pool',
    exactLatLng: [36.294634, 57.676676],
    featured: true,
  }),
  makeLocation({
    id: 'sports-hall-2',
    name: 'سالن ورزشی شماره ۲',
    englishName: 'Sports Hall No. 2',
    shortLabel: 'سالن ورزشی ۲',
    category: 'sports',
    archetype: 'sports-arena',
    zone: 'غرب خیابان بیهقی',
    description:
      'سالن ورزشی شماره ۲ واقع در ضلع بیرونی غربی خیابان بیهقی مقابل مجموعه ورزشی شماره ۱.',
    departments: ['سالن ورزش‌های رزمی و توپی', 'اتاق‌های تمرینی'],
    floors: 1,
    areaSqm: 3100,
    hours: '۸:۰۰ تا ۲۲:۰۰',
    accessNote: 'روبه‌روی سالن ورزشی شماره ۱ در غرب خیابان بیهقی.',
    pos3d: { x: -65, z: +27, rotation: 0 },
    footprint: { w: 10, d: 13, h: 8 },
    accentColor: '#15803d',
    roofColor: '#166534',
    wallTone: 'modern-white',
    routeNodeId: 'n_sports2',
    exactLatLng: [36.29532, 57.67576],
  }),
  makeLocation({
    id: 'campus-guesthouse',
    name: 'مهمانسرای دانشگاه',
    englishName: 'Campus Guesthouse',
    shortLabel: 'مهمانسرا',
    category: 'welfare',
    archetype: 'guesthouse',
    zone: 'شمال خیابان بوستان',
    description:
      'مهمانسرای داخل پردیس در جنوب استخر و شمال خیابان بوستان جهت اقامت مهمانان علمی و اداری.',
    departments: ['اتاق‌های اقامتی', 'پذیرش و تشریفات'],
    floors: 2,
    areaSqm: 2600,
    hours: 'شبانه‌روزی',
    accessNote: 'در مجاورت خیابان بیهقی.',
    pos3d: { x: -43, z: +54, rotation: 0 },
    footprint: { w: 13, d: 8, h: 7 },
    accentColor: '#c2410c',
    roofColor: '#ea580c',
    wallTone: 'travertine',
    routeNodeId: 'n_guesthouse',
    exactLatLng: [36.29356, 57.6767],
  }),
  makeLocation({
    id: 'dorm-golestan',
    name: 'مجتمع خوابگاهی دخترانه گلستان',
    englishName: 'Golestan Female Dormitory Complex',
    shortLabel: 'خوابگاه گلستان',
    category: 'dormitory',
    archetype: 'dorm-cluster',
    zone: 'شرق خیابان دانش (جنوب نیایش)',
    description:
      'مجتمع خوابگاهی بزرگ گلستان شامل ۴ بلوک مسکونی (مریم، نرگس، شقایق، یاس) با آرایش زاویه‌دار در چهار گوشه و ساختمان مرکزی در نقشه رسمی.',
    departments: ['بلوک مریم', 'بلوک نرگس', 'بلوک شقایق', 'بلوک یاس', 'ساختمان مرکزی خدمات خوابگاه'],
    floors: 4,
    areaSqm: 22400,
    hours: 'مقیم شبانه‌روزی',
    accessNote: 'بین خیابان نیایش (شمال)، خیابان دانش (غرب) و خیابان جهاد (شرق).',
    pos3d: { x: 7, z: +30, rotation: 0 },
    footprint: { w: 28, d: 22, h: 12 },
    accentColor: '#b45309',
    roofColor: '#eab308',
    wallTone: 'travertine',
    routeNodeId: 'n_golestan',
    exactLatLng: [36.29475, 57.68005],
    featured: true,
  }),
  makeLocation({
    id: 'stadium-track',
    name: 'زمین‌های ورزشی روباز و زمین چمن فوتبال',
    englishName: 'Sports Courts & Football Grass Field',
    shortLabel: 'زمین چمن و ورزشی',
    category: 'sports',
    archetype: 'sports-complex-fields',
    zone: 'جنوب مجتمع خوابگاهی گلستان',
    description:
      'مجموعه زمین‌های ورزشی روباز (چندزمین توپی و زمین چمن فوتبال) مستقر بین مجتمع خوابگاهی گلستان و خیابان بوستان.',
    departments: ['زمین چمن فوتبال', '۶ زمین روباز والیبال و بسکتبال', 'فضای تماشاگران'],
    floors: 1,
    areaSqm: 16200,
    hours: '۷:۰۰ تا ۲۱:۰۰',
    accessNote: 'در تقاطع خیابان دانش و خیابان بوستان.',
    pos3d: { x: 6, z: +52, rotation: 0 },
    footprint: { w: 28, d: 18, h: 0.6 },
    accentColor: '#15803d',
    roofColor: '#22c55e',
    wallTone: 'modern-white',
    routeNodeId: 'n_fields',
    exactLatLng: [36.292886, 57.67915],
    featured: true,
  }),
  makeLocation({
    id: 'botanical-greenhouse',
    name: 'گلخانه تحقیقاتی',
    englishName: 'Research Greenhouse',
    shortLabel: 'گلخانه',
    category: 'research',
    archetype: 'greenhouse',
    zone: 'شرق خیابان جهاد',
    description:
      'گلخانه آموزشی و پژوهشی گیاهان دارویی و منطقه‌ای واقع در میان کمربند سبز شرقی بین خیابان جهاد و خیابان سربداران.',
    departments: ['پرورش گیاهان مقاوم به خشکی', 'آزمایشگاه گیاه‌شناسی'],
    floors: 1,
    areaSqm: 2100,
    hours: 'شنبه تا چهارشنبه: ۸:۰۰ تا ۱۵:۰۰',
    accessNote: 'دسترسی از خیابان جهاد در مجاورت خوابگاه ولیعصر.',
    pos3d: { x: 34, z: +41, rotation: 0 },
    footprint: { w: 12, d: 8, h: 5 },
    accentColor: '#15803d',
    roofColor: '#94a3b8',
    wallTone: 'slate-glass',
    routeNodeId: 'n_greenhouse',
    exactLatLng: [36.29332, 57.68136],
  }),
  makeLocation({
    id: 'dorm-valiasr',
    name: 'خوابگاه پسرانه ولیعصر',
    englishName: 'Valiasr Male Dormitory',
    shortLabel: 'خوابگاه ولیعصر',
    category: 'dormitory',
    archetype: 'dorm-bahar',
    zone: 'شرق خیابان جهاد (مجاور گلخانه)',
    description:
      'خوابگاه دانشجویی پسرانه ۴ طبقه ولیعصر در محدوده سرسبز شرق پردیس اصلی دانشگاه حکیم سبزواری و درست در شرق گلخانه تحقیقاتی. امور ثبت‌نام، تخصیص اتاق و قوانین اسکان از طریق سامانه گلستان و پورتال رسمی دانشگاه (hsu.ac.ir) انجام می‌شود.',
    departments: [
      'بلوک اسکان ۴ طبقه دانشجویان پسر',
      'دفتر سرپرستی (تلفن: ۰۵۱-۴۴۰۱۲۴۶۳ و ۰۵۱-۴۴۰۱۲۴۶۴)',
      'اداره امور خوابگاه‌ها (۰۵۱-۴۴۰۱۲۵۸۴)',
    ],
    floors: 4,
    areaSqm: 5800,
    hours: 'مقیم شبانه‌روزی',
    accessNote: 'واقع در شرق خیابان جهاد، مجاور گلخانه تحقیقاتی دانشگاه (اطلاعات تکمیلی در hsu.ac.ir).',
    pos3d: { x: 49, z: +41, rotation: 0 },
    footprint: { w: 12, d: 7, h: 11.5 },
    accentColor: '#b45309',
    roofColor: '#eab308',
    wallTone: 'travertine',
    routeNodeId: 'n_valiasr',
    exactLatLng: [36.29338, 57.68214],
    featured: true,
  }),
  makeLocation({
    id: 'east-forest-park',
    name: 'بوستان و پارک جنگلی شرق پردیس',
    englishName: 'East Campus Forest Park',
    shortLabel: 'پارک جنگلی شرق',
    category: 'landmark',
    archetype: 'forest-park',
    zone: 'شرق خیابان جهاد تا سربداران',
    description:
      'پهنه وسیع جنگل‌کاری و کمربند سبز شرق دانشگاه در مجاورت خیابان سربداران و خیابان بوستان.',
    departments: ['فضای سبز متراکم', 'مسیر پیاده‌روی شرقی'],
    floors: 1,
    areaSqm: 28000,
    hours: 'شبانه‌روزی',
    accessNote: 'تفرجگاه طبیعی و تعدیل‌کننده اقلیم بخش شرقی پردیس.',
    pos3d: { x: 42, z: +70, rotation: 0 },
    footprint: { w: 22, d: 18, h: 0.4 },
    accentColor: '#15803d',
    roofColor: '#166534',
    wallTone: 'travertine',
    routeNodeId: 'n_forest',
    exactLatLng: [36.292, 57.68178],
  }),

  // ---- FAR SOUTH ZONE: between خیابان بوستان & خیابان ابن یمین ----
  makeLocation({
    id: 'dorm-andisheh',
    name: 'مجتمع خوابگاهی اندیشه',
    englishName: 'Andisheh Male Dormitory Complex',
    shortLabel: 'خوابگاه اندیشه',
    category: 'dormitory',
    archetype: 'dorm-rows',
    zone: 'جنوب غرب پردیس (خیابان ابن یمین)',
    description:
      'مجتمع خوابگاهی پسرانه اندیشه متشکل از دو ردیف منظم بلوک‌های مسکونی (۱۰ بلوک زاویه‌دار مطابق نقشه رسمی) در محدوده خیابان بوستان تا ابن یمین.',
    departments: ['بلوک‌های اسکان برادران', 'دفتر سرپرستی', 'سالن مطالعه و نمازخانه'],
    floors: 4,
    areaSqm: 14800,
    hours: 'مقیم شبانه‌روزی',
    accessNote: 'دسترسی مستقیم از ورودی جنوب غربی و خیابان بوستان.',
    pos3d: { x: -35, z: +73, rotation: 0 },
    footprint: { w: 28, d: 14, h: 11 },
    accentColor: '#d97706',
    roofColor: '#eab308',
    wallTone: 'travertine',
    routeNodeId: 'n_andisheh',
    exactLatLng: [36.29215, 57.6774],
    featured: true,
  }),
  makeLocation({
    id: 'campus-bakery',
    name: 'نانوایی دانشگاه',
    englishName: 'University Bakery',
    shortLabel: 'نانوایی',
    category: 'welfare',
    archetype: 'bakery',
    zone: 'گوشه شمال شرقی خوابگاه اندیشه',
    description:
      'نانوایی فعال داخل پردیس جهت تأمین نان تازه برای مجتمع‌های خوابگاهی اندیشه، بهار و گلستان.',
    departments: ['پخت نان سنتی', 'تأمین نان مجتمع‌های خوابگاهی'],
    floors: 1,
    areaSqm: 480,
    hours: 'روزانه در دو نوبت صبح و عصر',
    accessNote: 'در حاشیه خیابان دانش مقابل زمین چمن.',
    pos3d: { x: -16, z: +67, rotation: 0 },
    footprint: { w: 5, d: 5, h: 4.5 },
    accentColor: '#b91c1c',
    roofColor: '#dc2626',
    wallTone: 'brick',
    routeNodeId: 'n_bakery',
    exactLatLng: [36.29238, 57.67822],
  }),
  makeLocation({
    id: 'health-clinic',
    name: 'درمانگاه و مرکز مشاوره',
    englishName: 'Health Clinic & Counseling Center',
    shortLabel: 'درمانگاه و مشاوره',
    category: 'welfare',
    archetype: 'clinic',
    zone: 'تقاطع خیابان دانش و ابن یمین',
    description:
      'مرکز خدمات پزشکی، دندانپزشکی، اورژانس دانشجویی و مرکز مشاوره دانشگاه مستقر در حاشیه خیابان ابن یمین.',
    departments: ['پزشک عمومی', 'دندانپزشکی', 'مرکز مشاوره و سلامت روان'],
    floors: 2,
    areaSqm: 2400,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۴:۳۰',
    accessNote: 'روبه‌روی بانک تجارت در ضلع جنوبی خوابگاه اندیشه.',
    pos3d: { x: -18, z: +81, rotation: 0 },
    footprint: { w: 8, d: 5, h: 6.5 },
    accentColor: '#0f766e',
    roofColor: '#334155',
    wallTone: 'modern-white',
    routeNodeId: 'n_clinic',
    exactLatLng: [36.29164, 57.67818],
  }),
  makeLocation({
    id: 'tejarat-bank',
    name: 'شعبه بانک تجارت',
    englishName: 'Tejarat Bank Branch',
    shortLabel: 'بانک تجارت',
    category: 'welfare',
    archetype: 'bank',
    zone: 'جنوب خیابان ابن یمین',
    description:
      'شعبه اختصاصی بانک تجارت و خودپرداز جهت ارائه خدمات بانکی و رفاهی به دانشجویان، اساتید و کارکنان.',
    departments: ['خدمات بانکی و وام دانشجویی', 'دستگاه‌های خودپرداز (ATM)'],
    floors: 1,
    areaSqm: 620,
    hours: 'شنبه تا چهارشنبه: ۷:۳۰ تا ۱۳:۳۰ (ATM شبانه‌روزی)',
    accessNote: 'جنوب درمانگاه در حاشیه خیابان ابن یمین.',
    pos3d: { x: -18, z: +89, rotation: 0 },
    footprint: { w: 6, d: 4.5, h: 5 },
    accentColor: '#1e3a8a',
    roofColor: '#7c2d12',
    wallTone: 'brick',
    routeNodeId: 'n_clinic',
    exactLatLng: [36.291451, 57.678331],
  }),
  makeLocation({
    id: 'dorm-bahar',
    name: 'مجتمع خوابگاهی بهار',
    englishName: 'Bahar Dormitory Complex',
    shortLabel: 'خوابگاه بهار',
    category: 'dormitory',
    archetype: 'dorm-bahar',
    zone: 'جنوب شرق خیابان دانش',
    description:
      'مجتمع خوابگاهی بهار متشکل از بلوک‌های منظم زاویه‌دار در شرق خیابان دانش، جنوب خیابان بوستان و شمال خیابان ابن یمین.',
    departments: ['بلوک‌های اسکان دانشجویی', 'محوطه و فضای سبز خوابگاه'],
    floors: 4,
    areaSqm: 13400,
    hours: 'مقیم شبانه‌روزی',
    accessNote: 'در شرق درمانگاه و جنوب زمین چمن فوتبال.',
    pos3d: { x: 7, z: +73, rotation: 0 },
    footprint: { w: 26, d: 14, h: 11 },
    accentColor: '#b45309',
    roofColor: '#facc15',
    wallTone: 'travertine',
    routeNodeId: 'n_bahar',
    exactLatLng: [36.292, 57.67985],
  }),
  makeLocation({
    id: 'south-gate',
    name: 'ورودی جنوبی پردیس',
    englishName: 'South Entrance Gate (Ebn-e Yamin – Daneshjoo)',
    shortLabel: 'ورودی جنوبی',
    category: 'admin',
    archetype: 'gate',
    zone: 'اتصال خیابان ابن یمین و خیابان دانشجو',
    description:
      'درب ورودی جنوبی دانشگاه واقع در ضلع جنوبی مجتمع خوابگاهی بهار، دقیقاً در محل اتصال خیابان ابن یمین به خیابان دانشجو.',
    departments: ['نگهبانی و انتظامات جنوبی', 'دسترسی مستقیم خوابگاه بهار و پارک جنگلی شرق'],
    floors: 1,
    areaSqm: 850,
    hours: 'مطابق ساعات تردد دانشگاه',
    accessNote: 'دسترسی از خیابان دانشجو و خیابان ابن یمین در پایین خوابگاه بهار.',
    pos3d: { x: 7, z: +84, rotation: 0 },
    footprint: { w: 10, d: 4.5, h: 7 },
    accentColor: '#334155',
    roofColor: '#475569',
    wallTone: 'brick',
    routeNodeId: 'n_southgate',
    exactLatLng: [36.29147, 57.68095],
  }),
  makeLocation({
    id: 'southwest-gate',
    name: 'ورودی جنوب غربی پردیس',
    englishName: 'Southwest Entrance Gate (Danesh – Daneshjoo)',
    shortLabel: 'ورودی جنوب غربی',
    category: 'admin',
    archetype: 'gate',
    zone: 'اتصال خیابان دانش و خیابان دانشجو',
    description:
      'درب ورودی جنوب غربی دانشگاه واقع در محل اتصال خیابان دانش و خیابان دانشجو، با دسترسی مستقیم به مجتمع خوابگاهی اندیشه و درمانگاه.',
    departments: ['نگهبانی و انتظامات جنوب غربی', 'دسترسی سریع خوابگاه‌های اندیشه و بهار'],
    floors: 1,
    areaSqm: 900,
    hours: 'مطابق ساعات تردد دانشگاه',
    accessNote: 'در تقاطع خیابان‌های دانش و دانشجو (ضلع جنوب غربی پردیس).',
    pos3d: { x: -54, z: +81, rotation: Math.PI / 2 },
    footprint: { w: 10, d: 5, h: 7 },
    accentColor: '#334155',
    roofColor: '#475569',
    wallTone: 'brick',
    routeNodeId: 'n_swgate',
    exactLatLng: [36.2917, 57.67623],
  }),
];

/**
 * Official HSU street grid nodes for Dijkstra shortest-path routing:
 * Vertical: بیهقی (-54), دانش (-12), جهاد (26), سربداران (58)
 * Horizontal: کارآفرینی (-74), نیایش (14), بوستان (62), ابن یمین (84)
 */
const RAW_NODES: Array<{ id: string; x: number; z: number; label?: string }> = [
  { id: 'n_workshops', x: 20, z: -74, label: 'خیابان کارآفرینی (مقابل سوله‌ها)' },
  { id: 'n_nw', x: -54, z: -74, label: 'تقاطع بیهقی و کارآفرینی' },
  { id: 'n_dan_kar', x: -12, z: -74, label: 'تقاطع دانش و کارآفرینی' },
  { id: 'n_sar_kar', x: 58, z: -74, label: 'تقاطع سربداران و کارآفرینی' },
  { id: 'n_eng', x: -12, z: -55, label: 'خیابان دانش (مقابل فنی‌مهندسی)' },
  { id: 'n_dining', x: -12, z: -40, label: 'خیابان دانش (مقابل غذاخوری مرکزی)' },
  { id: 'n_petro', x: 30, z: -55, label: 'مقابل دانشکده نفت و پتروشیمی' },
  { id: 'n_newtech', x: 47, z: -55, label: 'مقابل فناوری‌های نوین' },
  { id: 'n_cafeteria', x: 26, z: -38, label: 'مقابل تریا' },
  { id: 'n_sciences', x: 6, z: -18, label: 'محور مجتمع علوم پایه' },
  { id: 'n_hum', x: 34, z: -18, label: 'محور مجتمع علوم انسانی' },
  { id: 'n_admin', x: -12, z: -15, label: 'خیابان دانش (مقابل سازمان مرکزی)' },
  { id: 'n_library', x: -54, z: -14, label: 'خیابان بیهقی (مقابل کتابخانه مرکزی)' },
  { id: 'n_conf', x: -12, z: -2, label: 'خیابان دانش (مقابل مجتمع همایش‌ها)' },
  { id: 'n_mosque', x: -54, z: +2, label: 'خیابان بیهقی (مقابل مسجد دانشگاه)' },
  { id: 'n_eduvp', x: 24, z: -12, label: 'مقابل معاونت آموزشی' },
  { id: 'n_rahbari', x: 5, z: -2, label: 'مقابل نهاد رهبری' },
  { id: 'n_cultvp', x: 28, z: -2, label: 'مقابل معاونت فرهنگی' },
  { id: 'n_eastgate', x: 58, z: -12, label: 'ورودی شرقی (خیابان سربداران)' },
  { id: 'n_pardisan', x: 18, z: +14, label: 'خیابان نیایش (غذاخوری پردیسان)' },
  { id: 'n_mahdiyeh', x: -12, z: +14, label: 'تقاطع دانش و نیایش (مهدیه)' },
  { id: 'n_bey_nia', x: -54, z: +14, label: 'تقاطع بیهقی و نیایش' },
  { id: 'n_jah_nia', x: 26, z: +14, label: 'تقاطع جهاد و نیایش' },
  { id: 'n_sar_nia', x: 58, z: +14, label: 'تقاطع سربداران و نیایش' },
  { id: 'n_sports1', x: -54, z: +24, label: 'خیابان بیهقی (سالن ورزشی ۱)' },
  { id: 'n_sports2', x: -54, z: +27, label: 'خیابان بیهقی (سالن ورزشی ۲)' },
  { id: 'n_pedu', x: -54, z: +33, label: 'مقابل دانشکده تربیت بدنی' },
  { id: 'n_pool', x: -54, z: +42, label: 'خیابان بیهقی (استخر و بدنسازی)' },
  { id: 'n_guesthouse', x: -54, z: +54, label: 'مقابل مهمانسرا' },
  { id: 'n_golestan', x: -12, z: +30, label: 'خیابان دانش (خوابگاه گلستان)' },
  { id: 'n_fields', x: -12, z: +52, label: 'خیابان دانش (زمین چمن و ورزشی)' },
  { id: 'n_greenhouse', x: 26, z: +41, label: 'خیابان جهاد (مقابل گلخانه)' },
  { id: 'n_valiasr', x: 49, z: +41, label: 'مقابل خوابگاه ولیعصر' },
  { id: 'n_bey_boo', x: -54, z: +62, label: 'تقاطع بیهقی و بوستان' },
  { id: 'n_dan_boo', x: -12, z: +62, label: 'تقاطع دانش و بوستان' },
  { id: 'n_jah_boo', x: 26, z: +62, label: 'تقاطع جهاد و بوستان' },
  { id: 'n_sar_boo', x: 58, z: +62, label: 'تقاطع سربداران و بوستان' },
  { id: 'n_bakery', x: -12, z: +67, label: 'مقابل نانوایی' },
  { id: 'n_andisheh', x: -35, z: +62, label: 'خیابان بوستان (خوابگاه اندیشه)' },
  { id: 'n_bahar', x: 7, z: +62, label: 'خیابان بوستان (خوابگاه بهار)' },
  { id: 'n_forest', x: 26, z: +72, label: 'خیابان جهاد (پارک جنگلی شرق)' },
  { id: 'n_swgate', x: -54, z: +84, label: 'ورودی جنوب غربی (دانش و دانشجو)' },
  { id: 'n_clinic', x: -12, z: +84, label: 'تقاطع دانش و ابن یمین (درمانگاه)' },
  { id: 'n_southgate', x: 7, z: +84, label: 'ورودی جنوبی (ابن یمین و دانشجو)' },
  { id: 'n_jah_ebn', x: 26, z: +84, label: 'تقاطع جهاد و ابن یمین' },
  { id: 'n_sar_ebn', x: 58, z: +84, label: 'تقاطع سربداران و ابن یمین' },
];

export const ROUTE_NODES: RouteNode[] = RAW_NODES.map((n) => {
  const { lat, lng } = worldToLatLng(n.x * SCENE_SCALE, n.z * SCENE_SCALE);
  return { ...n, lat, lng };
});

export const ROUTE_EDGES: RouteEdge[] = [
  // Karafarini St
  { from: 'n_nw', to: 'n_dan_kar' },
  { from: 'n_dan_kar', to: 'n_workshops' },
  { from: 'n_workshops', to: 'n_sar_kar' },
  // Danesh St (North -> South)
  { from: 'n_dan_kar', to: 'n_eng' },
  { from: 'n_eng', to: 'n_dining' },
  { from: 'n_dining', to: 'n_admin' },
  { from: 'n_admin', to: 'n_conf' },
  { from: 'n_conf', to: 'n_mahdiyeh' },
  { from: 'n_mahdiyeh', to: 'n_golestan' },
  { from: 'n_golestan', to: 'n_fields' },
  { from: 'n_fields', to: 'n_dan_boo' },
  { from: 'n_dan_boo', to: 'n_bakery' },
  { from: 'n_bakery', to: 'n_clinic' },
  // Beyhaqi St (West spine)
  { from: 'n_nw', to: 'n_library' },
  { from: 'n_library', to: 'n_mosque' },
  { from: 'n_mosque', to: 'n_bey_nia' },
  { from: 'n_bey_nia', to: 'n_sports1' },
  { from: 'n_sports1', to: 'n_sports2' },
  { from: 'n_sports2', to: 'n_pedu' },
  { from: 'n_pedu', to: 'n_pool' },
  { from: 'n_pool', to: 'n_guesthouse' },
  { from: 'n_guesthouse', to: 'n_bey_boo' },
  { from: 'n_bey_boo', to: 'n_swgate' },
  // Sarbedaran St (East spine)
  { from: 'n_sar_kar', to: 'n_eastgate' },
  { from: 'n_eastgate', to: 'n_sar_nia' },
  { from: 'n_sar_nia', to: 'n_sar_boo' },
  { from: 'n_sar_boo', to: 'n_sar_ebn' },
  // Jahad St (Inner-east)
  { from: 'n_jah_nia', to: 'n_greenhouse' },
  { from: 'n_greenhouse', to: 'n_valiasr' },
  { from: 'n_greenhouse', to: 'n_jah_boo' },
  { from: 'n_jah_boo', to: 'n_forest' },
  { from: 'n_forest', to: 'n_jah_ebn' },
  // Niayesh St
  { from: 'n_bey_nia', to: 'n_mahdiyeh' },
  { from: 'n_mahdiyeh', to: 'n_pardisan' },
  { from: 'n_pardisan', to: 'n_jah_nia' },
  { from: 'n_jah_nia', to: 'n_sar_nia' },
  // Boostan St
  { from: 'n_bey_boo', to: 'n_andisheh' },
  { from: 'n_andisheh', to: 'n_dan_boo' },
  { from: 'n_dan_boo', to: 'n_bahar' },
  { from: 'n_bahar', to: 'n_jah_boo' },
  { from: 'n_jah_boo', to: 'n_sar_boo' },
  // Ebn-e Yamin St
  { from: 'n_swgate', to: 'n_clinic' },
  { from: 'n_clinic', to: 'n_southgate' },
  { from: 'n_southgate', to: 'n_jah_ebn' },
  { from: 'n_jah_ebn', to: 'n_sar_ebn' },
  // Internal Academic & Cultural connectors
  { from: 'n_eng', to: 'n_petro' },
  { from: 'n_petro', to: 'n_newtech' },
  { from: 'n_petro', to: 'n_cafeteria' },
  { from: 'n_cafeteria', to: 'n_hum' },
  { from: 'n_admin', to: 'n_sciences' },
  { from: 'n_sciences', to: 'n_hum' },
  { from: 'n_hum', to: 'n_eduvp' },
  { from: 'n_eduvp', to: 'n_eastgate' },
  { from: 'n_conf', to: 'n_rahbari' },
  { from: 'n_rahbari', to: 'n_cultvp' },
  { from: 'n_cultvp', to: 'n_eastgate' },
  { from: 'n_sciences', to: 'n_eduvp' },
  { from: 'n_cultvp', to: 'n_pardisan' },
  { from: 'n_admin', to: 'n_library' },
];

export const CAMPUS_BOUNDARY_LATLNG: [number, number][] = [
  [36.30275, 57.67665],
  [36.30255, 57.68400],
  [36.29732, 57.68368],
  [36.29135, 57.68275],
  [36.29176, 57.67618],
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'نمای کلی',
    position: [122, 92, 138],
    target: [0, 2, -4],
  },
  {
    id: 'east-gate',
    label: 'ورودی شرقی و علوم انسانی',
    position: [104, 28, -28],
    target: [32, 6, -16],
  },
  {
    id: 'admin-mosque',
    label: 'سازمان مرکزی و مسجد',
    position: [-86, 32, 16],
    target: [-32, 6, -12],
  },
  {
    id: 'engineering',
    label: 'فنی، نفت و کارگاه‌ها',
    position: [-4, 48, -110],
    target: [18, 6, -54],
  },
  {
    id: 'dorms-sports',
    label: 'خوابگاه‌ها و ورزشی',
    position: [-44, 48, 128],
    target: [-10, 4, 54],
  },
  {
    id: 'top',
    label: 'نقشه از بالا',
    position: [0, 225, 22],
    target: [0, 0, -4],
  },
];

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeShortestRoute(
  fromLocationId: string,
  toLocationId: string
): ComputedRoute | null {
  const fromLoc = CAMPUS_LOCATIONS.find((l) => l.id === fromLocationId);
  const toLoc = CAMPUS_LOCATIONS.find((l) => l.id === toLocationId);
  if (!fromLoc || !toLoc || fromLoc.id === toLoc.id) return null;

  const nodeMap = new Map(ROUTE_NODES.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ to: string; w: number }>>();
  for (const n of ROUTE_NODES) adj.set(n.id, []);

  for (const e of ROUTE_EDGES) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const dist = Math.hypot((a.x - b.x) * SCENE_SCALE, (a.z - b.z) * SCENE_SCALE);
    adj.get(e.from)?.push({ to: e.to, w: dist });
    adj.get(e.to)?.push({ to: e.from, w: dist });
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set(ROUTE_NODES.map((n) => n.id));
  for (const id of unvisited) {
    dist.set(id, Infinity);
    prev.set(id, null);
  }
  dist.set(fromLoc.routeNodeId, 0);

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        curr = id;
      }
    }
    if (!curr || curr === toLoc.routeNodeId || best === Infinity) break;
    unvisited.delete(curr);
    for (const edge of adj.get(curr) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = best + edge.w;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, curr);
      }
    }
  }

  const pathIds: string[] = [];
  let cursor: string | null = toLoc.routeNodeId;
  while (cursor) {
    pathIds.unshift(cursor);
    cursor = prev.get(cursor) ?? null;
  }
  if (pathIds.length === 0 || pathIds[0] !== fromLoc.routeNodeId) return null;

  const nodes = pathIds
    .map((id) => nodeMap.get(id))
    .filter((n): n is RouteNode => Boolean(n));

  const startConn: RouteNode = {
    id: `start_${fromLoc.id}`,
    x: fromLoc.pos3d.x,
    z: fromLoc.pos3d.z,
    lat: fromLoc.lat,
    lng: fromLoc.lng,
    label: fromLoc.shortLabel,
  };
  const endConn: RouteNode = {
    id: `end_${toLoc.id}`,
    x: toLoc.pos3d.x,
    z: toLoc.pos3d.z,
    lat: toLoc.lat,
    lng: toLoc.lng,
    label: toLoc.shortLabel,
  };

  const fullNodes = [startConn, ...nodes, endConn];
  let totalMeters = 0;
  for (let i = 1; i < fullNodes.length; i++) {
    totalMeters += Math.hypot(
      (fullNodes[i].x - fullNodes[i - 1].x) * SCENE_SCALE,
      (fullNodes[i].z - fullNodes[i - 1].z) * SCENE_SCALE
    );
  }

  const instructions: string[] = [`حرکت از «${fromLoc.name}»`];
  for (let i = 1; i < nodes.length - 1; i++) {
    if (nodes[i].label) {
      instructions.push(`عبور از ${nodes[i].label}`);
    }
  }
  instructions.push(`رسیدن به «${toLoc.name}»`);

  const distanceMeters = Math.round(totalMeters);
  return {
    fromId: fromLoc.id,
    toId: toLoc.id,
    nodes: fullNodes,
    distanceMeters,
    walkMinutes: Math.max(1, Math.round(distanceMeters / 76)),
    stepsCount: Math.round(distanceMeters / 0.74),
    instructions,
  };
}
