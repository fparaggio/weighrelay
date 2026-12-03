/**
 * Single source of truth for the WeighRelay validation experiment.
 *
 * Copy, CTAs, option lists, prices, SEO text, brand landing pages, FAQ and legal
 * placeholders all live here. Change this file and redeploy the static site; the API
 * validates the *format* of answers (slugs, lengths), not membership in these lists,
 * so editing options or prices needs no backend deploy.
 *
 * Bump `experimentId` whenever you change something that affects how answers should be
 * compared (headline, prices, options). Every stored response and event carries it.
 *
 * Template tokens: {product}, {heroPrice}, {brand} (brand landing pages only), {services} (consent banner).
 */

export interface Option {
  id: string
  label: string
}

export interface ExclusiveOption extends Option {
  /** Selecting this option clears the others (and vice versa). */
  exclusive?: boolean
}

export interface BrandLandingPage {
  headline: string
  subtitle: string
  seoTitle: string
  seoDescription: string
}

export interface ScaleBrandOption extends Option {
  /** When set, a prerendered page is generated at /sync/<id>/ with this brand preselected. */
  landingPage?: BrandLandingPage
}

export interface PriceOption {
  id: string
  amountCents: number
  label: string
}

export interface FaqItem {
  question: string
  answer: string
}

export interface ContentItem {
  title: string
  body: string
  icon: 'scale' | 'apps' | 'wallet' | 'relay' | 'watch'
}

export interface ExperimentConfig {
  experimentId: string
  variant: string
  product: { name: string }
  site: {
    defaultUrl: string
    themeColor: string
  }
  legal: {
    operatorName: string
    operatorAddress: string
    contactEmail: string
    lastUpdated: string
    retention: string
  }
  seo: {
    home: { title: string; description: string }
    ogImageAlt: string
  }
  nav: { howItWorks: string; faq: string; cta: string; ariaHome: string }
  hero: {
    eyebrow: string
    headline: string
    subtitle: string
    supporting: string
    primaryCta: string
    secondaryCta: string
    disclaimer: string
    visualCaption: string
  }
  problem: { title: string; items: ContentItem[] }
  howItWorks: { title: string; steps: ContentItem[]; note: string }
  earlyAccess: { title: string; intro: string; savingLabel: string; retryLabel: string; partialNotice: string }
  compatibility: {
    stepLabel: string
    title: string
    intro: string
    labels: {
      scaleBrand: string
      scaleModel: string
      scaleModelPlaceholder: string
      scaleModelPlaceholderOther: string
      garminDevice: string
      phone: string
      country: string
      countryPlaceholder: string
      countrySuggested: string
      countryAll: string
      workaround: string
      problemSignal: string
      measurements: string
      measurementsHint: string
      required: string
      optional: string
    }
    options: {
      scaleBrands: ScaleBrandOption[]
      garminDevices: Option[]
      phones: Option[]
      workarounds: Option[]
      problemSignals: Option[]
      measurements: ExclusiveOption[]
    }
    /** ISO 3166-1 alpha-2 codes listed first in the country select. */
    commonCountries: string[]
    submitLabel: string
    savedMessage: string
  }
  pricing: {
    stepLabel: string
    title: string
    intro: string
    question: string
    currency: string
    /** BCP 47 locale used to format prices, e.g. en-IE → €9.99 */
    locale: string
    randomizePaidOrder: boolean
    paidOptions: PriceOption[]
    otherOptions: Option[]
    /** Paid option whose price is shown in the hero CTA via {heroPrice}. */
    heroAnchorOptionId: string
    note: string
    continueLabel: string
    savedMessage: string
  }
  signup: {
    stepLabel: string
    title: string
    text: string
    emailLabel: string
    emailPlaceholder: string
    emailSuggestion: string
    devicesLabel: string
    devicesMissing: string
    editDevices: string
    priceLabel: string
    commentLabel: string
    commentPlaceholder: string
    consentLabel: string
    /** Stored with each signup. Bump when you change consentLabel. */
    consentTextVersion: string
    privacyLinkText: string
    submitLabel: string
    submittingLabel: string
    confirmationTitle: string
    confirmation: string
    errors: {
      emailInvalid: string
      consentRequired: string
      requiredChoice: string
      network: string
      verification: string
      rateLimited: string
    }
  }
  faq: { title: string; items: FaqItem[] }
  footer: { nonAffiliation: string; trademarks: string; privacy: string; cookies: string; cookieSettings: string; contact: string }
  consent: {
    /** Bump to ask everyone again (e.g. when you add a new vendor). */
    version: number
    title: string
    body: string
    acceptAll: string
    rejectAll: string
    preferences: string
    save: string
    analyticsLabel: string
    analyticsDescription: string
    adsLabel: string
    adsDescription: string
    necessaryLabel: string
    necessaryDescription: string
  }
  stickyCta: string
  noscript: string
}

export const experiment: ExperimentConfig = {
  experimentId: 'wr-2026-12-v2',
  variant: 'a',
  product: { name: 'WeighRelay' },
  site: {
    defaultUrl: 'https://weighrelay.com',
    themeColor: '#0c302b',
  },
  legal: {
    operatorName: 'greendata.solutions di Francesco Paraggio',
    operatorAddress: 'Via Duomo 3, 84067 Santa Marina (SA), Italia',
    // Confirm this mailbox is active before collecting personal data.
    contactEmail: 'info@greendata.solutions',
    lastUpdated: '3 December 2026',
    retention:
      'We keep survey answers and email addresses for the duration of the validation phase and delete them at the latest 12 months after it ends, unless you ask us to delete them earlier.',
  },
  seo: {
    home: {
      title: 'Sync your smart scale to Garmin Connect | {product}',
      description:
        'Get weight and body fat from Xiaomi, Renpho, Eufy or Withings scales into Garmin Connect, without a Garmin Index. Early validation: tell us your setup.',
    },
    ogImageAlt: '{product}: your smart scale and Garmin, finally in sync (concept)',
  },
  nav: { howItWorks: 'How it works', faq: 'FAQ', cta: 'Early access', ariaHome: '{product} home' },
  hero: {
    eyebrow: 'For Garmin users with a non-Garmin smart scale',
    headline: 'Your smart scale. Your Garmin. Finally in sync.',
    subtitle:
      'Automatically transfer weight and body composition data from Xiaomi, Renpho, Withings and other smart scales to Garmin Connect.',
    supporting: 'Keep your existing scale. No manual data entry. No need to buy a Garmin Index.',
    primaryCta: 'Get early access — {heroPrice} one-time',
    secondaryCta: 'Check compatibility',
    disclaimer:
      'Currently validating demand. We are exploring technical compatibility and have not launched the product yet.',
    visualCaption: 'Concept illustration — not a real product screenshot.',
  },
  problem: {
    title: "Your weight data shouldn't be trapped in different apps.",
    items: [
      {
        icon: 'scale',
        title: 'Garmin only sees part of the picture',
        body: "Your smart scale records weight and body composition, but Garmin Connect doesn't receive all the data.",
      },
      {
        icon: 'apps',
        title: 'Too many apps to check',
        body: 'You have to open multiple apps to follow your progress.',
      },
      {
        icon: 'wallet',
        title: 'A second scale feels like overkill',
        body: 'Buying a Garmin Index just to get weight data into Garmin Connect may feel unnecessary.',
      },
    ],
  },
  howItWorks: {
    title: 'How it would work',
    steps: [
      {
        icon: 'scale',
        title: 'Step on your existing smart scale.',
        body: 'Weigh yourself as usual, on the scale you already own.',
      },
      {
        icon: 'relay',
        title: '{product} transfers your measurement.',
        body: 'Weight and body composition are passed on automatically. No typing, no exports.',
      },
      {
        icon: 'watch',
        title: 'Your data appears in Garmin Connect.',
        body: 'Next to your training, sleep and recovery data.',
      },
    ],
    note: 'This is the proposed product experience. It is subject to technical validation and may not be possible for every scale or Garmin setup.',
  },
  earlyAccess: {
    title: 'Get early access',
    intro: 'Three quick steps, under a minute. No payment, no commitment.',
    savingLabel: 'Saving…',
    retryLabel: 'Try again',
    partialNotice: 'Device and price answers are saved as you submit each step, even if you do not leave an email.',
  },
  compatibility: {
    stepLabel: 'Step 1 of 3',
    title: 'Which devices do you use?',
    intro: 'This tells us which setups to investigate first.',
    labels: {
      scaleBrand: 'Smart scale brand',
      scaleModel: 'Scale model',
      scaleModelPlaceholder: 'e.g. Body Composition Scale 2',
      scaleModelPlaceholderOther: 'Brand and model, if you know it',
      garminDevice: 'Garmin device',
      phone: 'Smartphone',
      country: 'Country',
      countryPlaceholder: 'Select your country',
      countrySuggested: 'Suggested',
      countryAll: 'All countries',
      workaround: 'How do you handle it today?',
      problemSignal: 'Is getting your scale measurements into Garmin Connect a problem for you?',
      measurements: 'What would you most like to synchronize?',
      measurementsHint: 'Choose any.',
      required: 'required',
      optional: 'optional',
    },
    options: {
      scaleBrands: [
        {
          id: 'xiaomi',
          label: 'Xiaomi',
          landingPage: {
            headline: 'Your Xiaomi scale. Your Garmin. Finally in sync.',
            subtitle:
              'Automatically transfer weight and body composition data from your Xiaomi smart scale to Garmin Connect.',
            seoTitle: 'Sync a Xiaomi scale to Garmin Connect | {product}',
            seoDescription:
              'Want weight and body fat from your Xiaomi scale in Garmin Connect, without manual entry? {product} is in early validation. Tell us your devices.',
          },
        },
        {
          id: 'renpho',
          label: 'Renpho',
          landingPage: {
            headline: 'Your Renpho scale. Your Garmin. Finally in sync.',
            subtitle:
              'Automatically transfer weight and body composition data from your Renpho smart scale to Garmin Connect.',
            seoTitle: 'Sync a Renpho scale to Garmin Connect | {product}',
            seoDescription:
              'Want weight and body fat from your Renpho scale in Garmin Connect, without manual entry? {product} is in early validation. Tell us your devices.',
          },
        },
        {
          id: 'eufy',
          label: 'Eufy',
          landingPage: {
            headline: 'Your Eufy scale. Your Garmin. Finally in sync.',
            subtitle:
              'Automatically transfer weight and body composition data from your Eufy smart scale to Garmin Connect.',
            seoTitle: 'Sync a Eufy scale to Garmin Connect | {product}',
            seoDescription:
              'Want weight and body fat from your Eufy scale in Garmin Connect, without manual entry? {product} is in early validation. Tell us your devices.',
          },
        },
        {
          id: 'withings',
          label: 'Withings',
          landingPage: {
            headline: 'Your Withings scale. Your Garmin. Finally in sync.',
            subtitle:
              'Automatically transfer weight and body composition data from your Withings smart scale to Garmin Connect.',
            seoTitle: 'Withings to Garmin Connect: weight & body fat sync | {product}',
            seoDescription:
              'Want weight and body composition from your Withings scale in Garmin Connect? {product} is in early validation. Tell us your devices.',
          },
        },
        { id: 'other', label: 'Other' },
        { id: 'not_sure', label: 'Not sure' },
      ],
      garminDevices: [
        { id: 'fenix', label: 'Fenix' },
        { id: 'forerunner', label: 'Forerunner' },
        { id: 'venu', label: 'Venu' },
        { id: 'vivoactive', label: 'Vivoactive' },
        { id: 'other', label: 'Other' },
        { id: 'not_sure', label: 'Not sure' },
      ],
      phones: [
        { id: 'android', label: 'Android' },
        { id: 'iphone', label: 'iPhone' },
      ],
      workarounds: [
        { id: 'manual_entry', label: 'I enter it manually' },
        { id: 'multiple_apps', label: 'I use multiple apps' },
        { id: 'garmin_index', label: 'I use a Garmin Index' },
        { id: 'third_party_app', label: 'A third-party sync app' },
        { id: 'other', label: 'Other' },
      ],
      problemSignals: [
        { id: 'yes', label: 'Yes' },
        { id: 'somewhat', label: 'Somewhat' },
        { id: 'no', label: 'No' },
      ],
      measurements: [
        { id: 'weight', label: 'Weight' },
        { id: 'body_fat', label: 'Body fat' },
        { id: 'muscle_mass', label: 'Muscle mass' },
        { id: 'water', label: 'Water' },
        { id: 'bone_mass', label: 'Bone mass' },
        { id: 'all', label: 'All available measurements', exclusive: true },
      ],
    },
    commonCountries: ['US', 'GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'CA', 'AU'],
    submitLabel: 'Save and continue',
    savedMessage: "Thanks, noted. This doesn't confirm compatibility yet; it tells us what to investigate.",
  },
  pricing: {
    stepLabel: 'Step 2 of 3',
    title: 'Would you pay for this?',
    intro: '{product} is meant to be a simple, affordable utility: a one-time purchase, no subscription.',
    question: "What's the most you would pay for it?",
    currency: 'EUR',
    locale: 'en-IE',
    randomizePaidOrder: true,
    paidOptions: [
      { id: 'p499', amountCents: 499, label: 'one-time payment' },
      { id: 'p999', amountCents: 999, label: 'one-time payment' },
      { id: 'p1999', amountCents: 1999, label: 'one-time payment' },
    ],
    otherOptions: [
      { id: 'free_only', label: 'I would only use it if free' },
      { id: 'would_not_use', label: 'I would not use this product' },
    ],
    heroAnchorOptionId: 'p999',
    note: 'No payment is taken. This is a survey, not a pre-order.',
    continueLabel: 'Continue',
    savedMessage: 'Answer saved.',
  },
  signup: {
    stepLabel: 'Step 3 of 3',
    title: 'Help us decide whether to build it.',
    text: "Join the early access list and tell us which devices you use. We'll let you know if your setup can be supported.",
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    emailSuggestion: 'Did you mean {suggestion}?',
    devicesLabel: 'Your devices',
    devicesMissing: 'Tell us your devices so we can check your setup:',
    editDevices: 'Edit',
    priceLabel: 'Price answer',
    commentLabel: 'Anything else we should know?',
    commentPlaceholder: 'For example your exact scale model, or which data matters most to you.',
    consentLabel:
      'Email me about {product} early access and whether my setup can be supported. I can unsubscribe at any time.',
    consentTextVersion: 'c2',
    privacyLinkText: 'Privacy Policy',
    submitLabel: 'Join the early access list',
    submittingLabel: 'Sending…',
    confirmationTitle: "You're on the list",
    confirmation:
      "Thanks! Your response has been recorded. We're evaluating demand and technical compatibility before deciding whether to launch.",
    errors: {
      emailInvalid: 'Please enter a valid email address.',
      consentRequired: 'Please tick the box so we are allowed to email you.',
      requiredChoice: 'Please choose an option.',
      network: "Something went wrong and your response wasn't saved. Please try again.",
      verification: "We couldn't verify that you're human. Please try again.",
      rateLimited: 'Too many attempts. Please wait a few minutes and try again.',
    },
  },
  faq: {
    title: 'Questions',
    items: [
      {
        question: 'Can I use {product} today?',
        answer:
          "No. {product} hasn't launched. We're measuring interest and investigating technical feasibility before deciding whether to build it. Joining the list doesn't guarantee access or a launch.",
      },
      {
        question: 'Is {product} affiliated with Garmin?',
        answer:
          'No. {product} is an independent project. It is not affiliated with, endorsed by or sponsored by Garmin or any smart scale manufacturer.',
      },
      {
        question: 'Which scales and Garmin devices would work?',
        answer:
          "We don't know yet. It depends on what each scale and Garmin Connect technically allow. Telling us your devices helps us decide what to investigate first, and we'll let you know if your setup can be supported.",
      },
      {
        question: 'Do I need to buy a Garmin Index scale?',
        answer:
          'The idea behind {product} is that you keep the scale you already own and skip both the extra purchase and the manual data entry.',
      },
      {
        question: 'Will I be charged anything?',
        answer:
          "No. We don't take payments or card details. The price question is a survey that helps us understand what a fair price would be.",
      },
      {
        question: 'What happens to my answers and email?',
        answer:
          "We use them only to evaluate demand and to contact you about early access. We don't sell your data, and you can ask us to delete it at any time.",
      },
    ],
  },
  footer: {
    nonAffiliation:
      '{product} is an independent concept and is not affiliated with, endorsed by or sponsored by Garmin, Xiaomi, Renpho, Eufy (Anker), Withings or any other manufacturer.',
    trademarks:
      'Garmin, Garmin Connect and Garmin Index are trademarks of Garmin Ltd. or its subsidiaries. Other product names and trademarks belong to their respective owners and are used only to describe compatibility.',
    privacy: 'Privacy Policy',
    cookies: 'Cookie Policy',
    cookieSettings: 'Cookie settings',
    contact: 'Contact',
  },
  consent: {
    version: 2,
    title: 'Your privacy choices',
    body: 'With your permission we use {services} to understand visits and interest. Analytics and advertising stay off unless you allow them. You can answer the survey without accepting.',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    preferences: 'Preferences',
    save: 'Save choices',
    analyticsLabel: 'Analytics',
    analyticsDescription: 'Visits, traffic sources and interactions with this page ({services}).',
    adsLabel: 'Advertising',
    adsDescription: 'Conversion measurement for our ads ({adServices}): whether an ad led to a sign-up.',
    necessaryLabel: 'Strictly necessary',
    necessaryDescription: 'Remembers your privacy choice. Always on.',
  },
  stickyCta: 'Get early access',
  noscript: 'Please enable JavaScript to answer the survey and join the early access list.',
}
