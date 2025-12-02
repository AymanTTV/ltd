// src/constants/emailTemplates.ts

export type EmailType = 'custom' | 'finance';

export type EmailTemplate = {
  id: string;
  name: string;
  language: 'en' | 'so';
  subjectTemplate: string;
  bodyTemplate: string;
  /** If a template needs a finance record (or deadline), list them so the UI can enforce it */
  requiredFields?: Array<'finance' | 'deadline'>;
};

type TemplatesByType = Record<EmailType, EmailTemplate[]>;

export const emailTemplates: TemplatesByType = {
  /* =========================
     CUSTOM (no finance record)
     ========================= */
  custom: [
    // EN: General annual notice
    {
      id: 'en_custom_annual_notice_2025',
      language: 'en',
      name: 'Annual Contribution Notice (EN)',
      subjectTemplate: 'Reer Nuur UK – Annual Community Charity Contribution 2025',
      bodyTemplate: [
        'Assalamu Alaikum dear brothers and sisters,',
        'We kindly remind all members of Reer Nuur UK that the 2025 annual community charity contribution is now due.',
        '',
        '- Purpose: Reer Nuur UK Community Charity Contribution (£100 per person, anyone aged 18 and above)',
        '',
        'Please make your payment using the details below:',
        'UK Bank Transfers:',
        'Name: MR A ISMAIL',
        'Account Type: Personal',
        'Account Number: 26003355',
        'Sort Code: 23-05-80',
        'Reference: Your Full Name',
        'May Allah reward you for your generosity and commitment to our community.',
        '',
        'Jazakallahu Khairan,',
        'Reer Nuur UK Committee',
      ].join('\n'),
    },

    // SO: General annual notice
    {
      id: 'so_custom_annual_notice_2025',
      language: 'so',
      name: 'Tabarucaadka Sanadlaha (SO)',
      subjectTemplate: 'Reer Nuur UK – Tabarucaadka Sanadlaha 2025',
      bodyTemplate: [
        'Asalaamu Calaykum walaalayaal,',
        'Waxaan idin xasuusinaynaa dhammaan xubnaha Reer Nuur UK in tabarucaadka sanadlaha ah ee 2025 uu bilowday aruurintiisi.',
        '',
        '- Ujeeddo: Tabarucaadka Samafalka Bulshada Reer Nuur UK (£100 qof kasta oo 18 sano iyo ka weyn)',
        '',
        'Fadlan lacagta ku bixi faahfaahinta hoos ku qoran and u soo dhiib mamulka reer nur uk qofkii kuugu dhow:',
        'Faahfaahinta Bangiga:',
        'Magaca: MR A ISMAIL',
        'Nooca Akoonka: Personal',
        'Lambarka Akoonka: 26003355',
        'Sort Code: 23-05-80',
        'Tixraac: Magacaaga Buuxa',
        'Alle ha idinka abaal mariyo deeqsinimadaada iyo taageerada aad u fidisay bulshada.',
        '',
        'Jazaakallaahu Khayr,',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
    },

    // SO: Personal request (no finance record needed)
    {
      id: 'so_custom_personal_request_2025',
      language: 'so',
      name: 'Codsi Shaqsiyeed (SO)',
      subjectTemplate: 'Codsi Shaqsiyeed – Tabarucaadka 2025',
      bodyTemplate: [
        'Asalaamu Calaykum [Walaal Magaca],',
        'Xasuusin naxariis leh: Tabarucaadka sanadlaha ah ee 2025 ee Reer Nuur UK ayaa lagaaray.',
        '',
        '- Ujeeddo: Tabarucaadka Samafalka Bulshada Reer Nuur UK (£100 qof kasta oo 18 sano iyo ka weyn)',
        '',
        'Fadlan lacagta ku bixi faahfaahinta hoos ku qoran:',
        'Faahfaahinta Bangiga:',
        'Magaca: MR A ISMAIL',
        'Nooca Akoonka: Personal',
        'Lambarka Akoonka: 26003355',
        'Sort Code: 23-05-80',
        'Tixraac: Magacaaga Buuxa',
        'Tabarucaadkaaga wuxuu ka caawinayaa bulshada taageero iyo midnimo.',
        '',
        'Jazaakallaahu Khayr,',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
    },
  ],

  /* =========================
     FINANCE (requires record)
     ========================= */
  finance: [
    // EN: Payment confirmation
    {
      id: 'en_finance_payment_confirmation',
      language: 'en',
      name: 'Payment Confirmation (EN)',
      subjectTemplate: 'Reer Nuur UK – Payment Confirmation',
      bodyTemplate: [
        'Assalamu Alaikum [Name],',
        'We confirm receipt of your Reer Nuur UK Community Charity Contribution (£100) for the year 2025.',
        '',
        'On behalf of Reer Nuur UK, we sincerely thank you for your timely support and commitment to our community.',
        '',
        'Your contribution helps us support families in times of need and build a stronger community together.',
        '',
        'May Allah bless you and your family.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // EN: Personal request
    {
      id: 'en_finance_personal_request',
      language: 'en',
      name: 'Personal Request (EN)',
      subjectTemplate: 'Personal Request – Reer Nuur UK Contribution 2025',
      bodyTemplate: [
        'Assalamu Alaikum [Brother/Sister Name],',
        'This is a kind reminder that your 2025 annual community charity contribution to Reer Nuur UK is now due.',
        '',
        '- Purpose: Reer Nuur UK Community Charity Contribution (£100 per person, aged 18 and above)',
        '',
        'Please make your payment using the details below:',
        'UK Bank Transfers:',
        'Name: MR A ISMAIL',
        'Account Type: Personal',
        'Account Number: 26003355',
        'Sort Code: 23-05-80',
        'Reference: Your Full Name',
        'Your contribution helps us support families in times of need and keep our community united.',
        '',
        'Jazakallahu Khairan,',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // EN: Personal payment confirmation
    {
      id: 'en_finance_personal_payment_confirmation',
      language: 'en',
      name: 'Personal Payment Confirmation (EN)',
      subjectTemplate: 'Personal Payment Confirmation – Reer Nuur UK Contribution 2025',
      bodyTemplate: [
        'Assalamu Alaikum [Brother/Sister Name],',
        'We confirm receipt of your Reer Nuur UK Community Charity Contribution (£100) for the year 2025.',
        '',
        'On behalf of the community, we sincerely thank you for your support and commitment. Your generosity strengthens our ability to assist families and build unity.',
        '',
        'May Allah bless you and your family.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // EN: Reminder – outstanding
    {
      id: 'en_finance_reminder_outstanding',
      language: 'en',
      name: 'Reminder – Outstanding (EN)',
      subjectTemplate: 'Reminder – Outstanding Contribution 2025',
      bodyTemplate: [
        'Assalamu Alaikum [Brother/Sister Name],',
        'We hope you and your family are well. Our records show that we have not yet received your Reer Nuur UK Community Charity Contribution (£100) for the year 2025.',
        '',
        'As you know, this contribution (£100 per person, aged 18+) is essential in keeping our community fund strong, helping families in times of need, and maintaining unity within Reer Nuur UK.',
        '',
        'We kindly ask you to complete your payment at your earliest convenience.',
        'UK Bank Transfers:',
        'Name: MR A ISMAIL',
        'Account Type: Personal',
        'Account Number: 26003355',
        'Sort Code: 23-05-80',
        'Reference: Your Full Name',
        'Jazakallahu Khairan for your cooperation and continued support.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // EN: Final notice – with deadline
    {
      id: 'en_finance_final_notice_deadline',
      language: 'en',
      name: 'Final Notice – With Deadline (EN)',
      subjectTemplate: 'Final Notice – Outstanding Contribution 2025',
      bodyTemplate: [
        'Assalamu Alaikum [Brother/Sister Name],',
        'This is a final reminder regarding your Reer Nuur UK Community Charity Contribution (£100) for the year 2025.',
        '',
        'Despite earlier reminders, our records show that your payment remains outstanding. As every adult member (18+) is required to contribute, it is important that this obligation is fulfilled in order to keep our community fund strong and fair for all.',
        '',
        '👉 Please ensure your payment is made no later than [Deadline Date].',
        'UK Bank Transfers:',
        'Name: MR A ISMAIL',
        'Account Type: Personal',
        'Account Number: 26003355',
        'Sort Code: 23-05-80',
        'Reference: Your Full Name',
        'Failure to pay by the deadline may be referred to the committee for further action.',
        '',
        'We sincerely hope you will complete your contribution promptly and continue to be part of the strength and unity of Reer Nuur UK.',
        '',
        'May Allah guide and reward you.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance', 'deadline'],
    },

    // EN: Payment confirmation – received & cleared
    {
      id: 'en_finance_received_cleared',
      language: 'en',
      name: 'Payment Confirmation – Received & Cleared (EN)',
      subjectTemplate: 'Payment Confirmation – Received & Cleared',
      bodyTemplate: [
        'Assalamu Alaikum [Brother/Sister Name],',
        'We are pleased to confirm that we have received and cleared your payment of £100 for the Reer Nuur UK Community Charity Contribution (2025) on [DD/MM/YYYY] via [Payment Method].',
        '',
        'Your contribution has now been recorded, and your account with the community fund is fully up to date.',
        '',
        'On behalf of Reer Nuur UK, we sincerely thank you for your support and commitment. Your generosity helps us:',
        '- Provide funeral support for families in need',
        '- Strengthen unity and responsibility within our community',
        '- Ensure fairness by every member fulfilling their duty',
        '',
        'May Allah reward you and your family abundantly.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // EN: Receipt
    {
      id: 'en_finance_receipt',
      language: 'en',
      name: 'Receipt (EN)',
      subjectTemplate: 'Reer Nuur UK – Community Charity Contribution Receipt',
      bodyTemplate: [
        'Reer Nuur UK – Community Charity Contribution Receipt',
        'Receipt Number: [Ref]',
        'Date Issued: [DD/MM/YYYY]',
        'Received From: [Full Name of Contributor]',
        'Amount Paid: £100',
        'Year: 2025',
        'Purpose: Reer Nuur UK Community Charity Contribution',
        'Payment Method: [Payment Method]',
        'Date of Payment: [DD/MM/YYYY]',
        'Bank Details (For Reference):',
        'Name: MR A ISMAIL',
        'Account Type: Personal',
        'Account Number: 26003355',
        'Sort Code: 23-05-80',
        'This receipt confirms that the above contribution has been received and cleared by Reer Nuur UK Community Charity Fund.',
        '',
        'Reer Nuur UK Committee',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    /* -------- Somali Finance -------- */

    // SO: Xaqiijin Lacag La Helay
    {
      id: 'so_finance_payment_confirmation',
      language: 'so',
      name: 'Xaqiijin Lacag La Helay (SO)',
      subjectTemplate: 'Reer Nuur UK – Xaqiijin Lacag La Helay',
      bodyTemplate: [
        'Asalaamu Calaykum [Magaca],',
        'Waxaan xaqiijineynaa inaan helnay Tabarucaadka Samafalka Bulshada Reer Nuur UK (£100) ee sanadka 2025.',
        '',
        'Anaga oo ku hadleyna magaca bulshada, waxaan si qalbi furan uga mahadcelineynaa taageeradaada iyo ka go’naantaada.',
        '',
        'Alle ha ku barakeeyo adiga iyo qoyskaga.',
        '',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // SO: Xasuusin – Baaqi
    {
      id: 'so_finance_reminder_outstanding',
      language: 'so',
      name: 'Xasuusin – Baaqi (SO)',
      subjectTemplate: 'Xasuusin – Tabarucaadka Baaqiga ah 2025',
      bodyTemplate: [
        'Asalaamu Calaykum [Walaal Magaca],',
        'Waxaan rajeyneynaa inaad adiga iyo qoyskaagaba caafimaad qabtaan. Diiwaanadeenu waxay muujinayaan inaan weli helin Tabarucaadkaaga Samafalka Bulshada Reer Nuur UK (£100) ee sanadka 2025.',
        '',
        'Fadlan lacagta sida ugu dhaqsaha badan u soo dir si loo ilaaliyo kalsoonida iyo awoodda sanduuqa bulshada.',
        'Faahfaahinta Bangiga:',
        'Magaca: MR A ISMAIL',
        'Nooca Akoonka: Personal',
        'Lambarka Akoonka: 26003355',
        'Sort Code: 23-05-80',
        'Tixraac: Magacaaga Buuxa',
        'Jazaakallaahu Khayr taageeradaada joogtada ah.',
        '',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // SO: Digniin Ugu Dambeysa – leh taariikh
    {
      id: 'so_finance_final_notice_deadline',
      language: 'so',
      name: 'Digniin Ugu Dambeysa (SO)',
      subjectTemplate: 'Digniin Ugu Dambeysa – Tabarucaadka Baaqiga ah 2025',
      bodyTemplate: [
        'Asalaamu Calaykum [Walaal Magaca],',
        'Tani waa xusuusin ugu dambeysa ee ku saabsan Tabarucaadka Samafalka Bulshada Reer Nuur UK (£100) ee sanadka 2025.',
        '',
        'Inkasta oo hore laguu xasuusiyay, haddana lacagtaada wali ma aadan bixin. Dhammaan xubnaha qaangaarka ah (18+) waxaa waajib ku ah inay bixiyaan tabarucaadkan.',
        '',
        '👉 Fadlan lacagta ku soo shubo ugu dambeyn [Deadline Date].',
        'Faahfaahinta Bangiga:',
        'Magaca: MR A ISMAIL',
        'Nooca Akoonka: Personal',
        'Lambarka Akoonka: 26003355',
        'Sort Code: 23-05-80',
        'Tixraac: Magacaaga Buuxa',
        'Haddii lacagta la bixin waayo taariikhdaas kadib, arrinta waxaa loo gudbin doonaa guddiga.',
        '',
        'Alle ha idin hanuuniyo oo ha idin abaal mariyo.',
        '',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
      requiredFields: ['finance', 'deadline'],
    },

    // SO: Xaqiijin – La Helay & La Diiwaangeliyay
    {
      id: 'so_finance_received_cleared',
      language: 'so',
      name: 'Xaqiijin – La Helay & La Diiwaangeliyay (SO)',
      subjectTemplate: 'Xaqiijin – Lacag La Helay & La Diiwaangeliyay',
      bodyTemplate: [
        'Asalaamu Calaykum [Walaal Magaca],',
        'Waxaan ku faraxsanahay inaan xaqiijino in aan helnay lacagtaada £100 ee Tabarucaadka Samafalka Bulshada Reer Nuur UK (2025) taariikhda [DD/MM/YYYY] adigoo isticmaalay [Payment Method].',
        '',
        'Tabarucaadkaaga waxaa si rasmi ah loo diiwaan geliyay, waana la xaqiijiyay.',
        'Mahadsanid taageeradaada. Tabarucaadkaagu wuxuu naga caawiyaa:',
        '- Taageerada qoysaska u baahan marka ay masiibo dhacdo',
        '- Xoojinta midnimada bulshada',
        '- Caddaalad iyo waajib wadajir ah',
        '',
        'Alle ha ku barakeeyo adiga iyo qoyskaga.',
        '',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
      requiredFields: ['finance'],
    },

    // SO: Receipt
    {
      id: 'so_finance_receipt',
      language: 'so',
      name: 'Rasiid (SO)',
      subjectTemplate: 'Reer Nuur UK – Rasiidka Tabarucaadka Bulshada',
      bodyTemplate: [
        'Reer Nuur UK – Rasiidka Tabarucaadka Bulshada',
        'Lambarka Rasiidka: [Ref]',
        'Taariikhda: [DD/MM/YYYY]',
        'Laga Helay: [Magaca Buuxa]',
        'Lacagta: £100',
        'Sanadka: 2025',
        'Ujeeddo: Tabarucaadka Samafalka Bulshada Reer Nuur UK',
        'Habka Lacag Bixinta: [Payment Method]',
        'Taariikhda Lacag Bixinta: [DD/MM/YYYY]',
        'Faahfaahinta Bangiga (Tixraac ahaan):',
        'Magaca: MR A ISMAIL',
        'Nooca Akoonka: Personal',
        'Lambarka Akoonka: 26003355',
        'Sort Code: 23-05-80',
        'IBAN: GB62MYMB23058026003355',
        'SWIFT/BIC: MYMBGB2L',
        'Rasiidkan wuxuu cadeynayaa in tabarucaadka kor ku xusan la helay lana diiwaan geliyay.',
        '',
        'Guddiga Reer Nuur UK',
      ].join('\n'),
      requiredFields: ['finance'],
    },
  ],
};
