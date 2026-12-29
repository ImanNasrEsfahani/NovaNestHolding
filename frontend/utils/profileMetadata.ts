/** Editorial SEO copy keyed by existing profile slugs. Names and images remain
 * sourced from the localized profile registry; new profiles retain a fallback. */
type Locale = 'en' | 'fa';
type Copy = { specialty: string; description: string };
type Bilingual = Record<Locale, Copy>;

const mentors: Record<string, Bilingual> = {
  'rasoul-moradimehr': {
    en: { specialty: 'Entrepreneurship & Business Development', description: 'Meet Dr. Rasoul Moradimehr, founder and chairman of NovaNest Holding, with experience in entrepreneurship, startup investment, acceleration and business development.' },
    fa: { specialty: 'کارآفرینی و توسعه کسب‌وکار', description: 'با دکتر رسول مرادی‌مهر، بنیان‌گذار و رئیس هیئت‌مدیره نووانست هلدینگ و متخصص کارآفرینی، سرمایه‌گذاری، شتاب‌دهی و توسعه کسب‌وکار آشنا شوید.' },
  },
  'arvin-radan': {
    en: { specialty: 'Business Strategy & Energy', description: 'Meet Dr. Arvin Radan, a business strategist, researcher and energy expert with international experience in industry, research and development.' },
    fa: { specialty: 'استراتژی کسب‌وکار و انرژی', description: 'با دکتر آروین رادان، متخصص استراتژی و توسعه کسب‌وکار، پژوهشگر حوزه انرژی و دارای تجربه بین‌المللی در صنعت و تحقیق و توسعه آشنا شوید.' },
  },
  'majid-soltanzadeh': {
    en: { specialty: 'Personal & Business Coaching', description: 'Meet Dr. Majid Soltanzadeh, known as Dr. Stress, an industrial-organizational psychologist and coach specializing in stress management and personal growth.' },
    fa: { specialty: 'کوچینگ فردی و کسب‌وکار', description: 'با دکتر مجید سلطان‌زاده، معروف به دکتر استرس، روان‌شناس صنعتی و سازمانی و متخصص کوچینگ، مدیریت استرس، رشد فردی و توسعه سازمانی آشنا شوید.' },
  },
  'pouya-azadeh': {
    en: { specialty: 'International Operations & Trade', description: 'Meet Dr. Pouya Azadeh, an international operations specialist with expertise in Chinese language, cross-cultural communication and international trade.' },
    fa: { specialty: 'عملیات و تجارت بین‌المللی', description: 'با دکتر پویا آزاده، متخصص عملیات بین‌المللی، زبان و فرهنگ چینی، ارتباطات میان‌فرهنگی و مذاکرات تجارت بین‌المللی آشنا شوید.' },
  },
  'avesta-narimani': {
    en: { specialty: 'Data Science & AI Mentorship', description: 'Meet Dr. Avesta Narimani, a physicist, data engineer and mentor specializing in applied AI, machine learning, data science and technical education.' },
    fa: { specialty: 'علم داده و هوش مصنوعی', description: 'با دکتر اوستا نریمانی، فیزیک‌دان، مهندس داده و منتور متخصص علم داده، هوش مصنوعی کاربردی، یادگیری ماشین و آموزش فنی آشنا شوید.' },
  },
  'alireza-mobini': {
    en: { specialty: 'Startup & Technology Innovation', description: 'Meet Dr. Alireza Mobini, a startup and innovation mentor focused on technology commercialization, idea validation, industrial innovation and technology transfer.' },
    fa: { specialty: 'استارتاپ و نوآوری فناورانه', description: 'با دکتر علیرضا مبینی، منتور استارتاپ و نوآوری، متخصص تجاری‌سازی فناوری، اعتبارسنجی ایده، شرکت‌های دانش‌بنیان و انتقال فناوری آشنا شوید.' },
  },
  'mojtaba-fadaei': {
    en: { specialty: 'Business Developer | Management Consultant', description: 'Meet Dr. Mojtaba Fadaei, founder of Baramad Holding and Asia Hi-Tech, with expertise in industrial consulting, strategic management and technology development.' },
    fa: { specialty: 'توسعه‌دهنده کسب‌وکار | مشاور مدیریت', description: 'با دکتر مجتبی فدایی، بنیان‌گذار هلدینگ Baramad و Asia Hi-Tech، متخصص توسعه کسب‌وکار، مشاوره صنعتی، مدیریت استراتژیک و توسعه فناوری آشنا شوید.' },
  },
  'soroush-azani': {
    en: { specialty: 'International Communications – English', description: 'Meet Soroush Azani, founder and director of ILIA English Academy, specializing in English education, teacher development and language test preparation.' },
    fa: { specialty: 'ارتباطات بین‌المللی – زبان انگلیسی', description: 'با سروش اذانی، بنیان‌گذار و مدیر آکادمی زبان انگلیسی ایلیا، متخصص آموزش زبان، تربیت مدرس، مدیریت آموزشی و آمادگی آزمون‌های زبان آشنا شوید.' },
  },
  'naji-yazdi': {
    en: { specialty: 'Immigration Consultant – Assistant Professor', description: 'Meet Dr. Naji Yazdi, an academic, entrepreneur and regulated Canadian immigration consultant (RCIC) with expertise in business planning and entrepreneur PNP.' },
    fa: { specialty: 'مشاور مهاجرت – استادیار دانشگاه', description: 'با دکتر ناجی یزدی، مدرس دانشگاه، کارآفرین و مشاور رسمی مهاجرت کانادا (RCIC)، متخصص برنامه‌ریزی کسب‌وکار و کارآفرینی استانی آشنا شوید.' },
  },
};

const affiliates: Record<string, { profile: Bilingual; application: Bilingual }> = {
  'sama-owj-middle-east': {
    profile: {
      en: { specialty: 'Travel & Tourism', description: 'Discover NovaNest Holding’s affiliate partnership with Sama Owj Middle East Travel Agency, a Tehran-based provider of tours, flights, hotels and tourist visa services.' },
      fa: { specialty: 'گردشگری و خدمات مسافرتی', description: 'با همکاری نووانست هلدینگ و آژانس مسافرتی سمااوج خاورمیانه، فعال در زمینه تورهای داخلی و خارجی، بلیت پرواز، رزرو هتل و ویزای گردشگری آشنا شوید.' },
    },
    application: {
      en: { specialty: 'Sama Owj Application', description: 'Submit your request to NovaNest Holding through the dedicated Sama Owj Middle East affiliate application form for an initial review of your information.' },
      fa: { specialty: 'فرم اختصاصی سمااوج', description: 'درخواست خود را از طریق فرم اختصاصی آژانس مسافرتی سمااوج خاورمیانه، شریک تجاری نووانست هلدینگ، برای بررسی اولیه ثبت کنید.' },
    },
  },
  'gohar-afarinan-farda': {
    profile: {
      en: { specialty: 'Gold & Jewelry Industry', description: 'Discover NovaNest Holding’s partnership with Gohar Afarinan Farda, supporting gold and jewelry entrepreneurs exploring international business expansion in Canada.' },
      fa: { specialty: 'صنعت طلا و جواهر', description: 'با همکاری نووانست هلدینگ و گوهرآفرینان فردا در حمایت از فعالان صنعت طلا و جواهر برای بررسی فرصت‌های توسعه بین‌المللی کسب‌وکار در کانادا آشنا شوید.' },
    },
    application: {
      en: { specialty: 'Gohar Afarinan Application', description: 'Apply through Gohar Afarinan Farda, NovaNest’s gold and jewelry affiliate, to explore opportunities for business expansion in Canada.' },
      fa: { specialty: 'فرم اختصاصی گوهرآفرینان فردا', description: 'درخواست خود را از طریق گوهرآفرینان فردا، شریک تجاری نووانست در صنعت طلا و جواهر، برای بررسی فرصت‌های توسعه کسب‌وکار در کانادا ثبت کنید.' },
    },
  },
  'iran-job': {
    profile: {
      en: { specialty: 'Recruitment & Immigration Consulting', description: 'Discover Iran Job (Namavaran Danesh), a NovaNest affiliate specializing in international recruitment, overseas employment and immigration consulting.' },
      fa: { specialty: 'کاریابی و مشاوره مهاجرت', description: 'با ایران جاب (نام‌آوران دانش)، شریک تجاری نووانست هلدینگ در زمینه کاریابی بین‌المللی، اشتغال در خارج از کشور و مشاوره مهاجرتی آشنا شوید.' },
    },
    application: {
      en: { specialty: 'Iran Job Application', description: 'Submit your request through Iran Job, NovaNest Holding’s international recruitment and immigration consulting affiliate, for initial assessment.' },
      fa: { specialty: 'فرم اختصاصی ایران جاب', description: 'درخواست خود را از طریق فرم اختصاصی ایران جاب، شریک تجاری نووانست در حوزه کاریابی و مشاوره مهاجرت، برای بررسی اولیه ثبت کنید.' },
    },
  },
};

export function mentorMetadataCopy(slug: string, lang: Locale): Copy | undefined {
  return Object.prototype.hasOwnProperty.call(mentors, slug) ? mentors[slug][lang] : undefined;
}

export function affiliateMetadataCopy(slug: string, lang: Locale, kind: 'profile' | 'application'): Copy | undefined {
  return Object.prototype.hasOwnProperty.call(affiliates, slug) ? affiliates[slug][kind][lang] : undefined;
}
