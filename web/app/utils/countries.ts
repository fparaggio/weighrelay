/** ISO 3166-1 alpha-2 codes. Names are resolved in the browser with Intl.DisplayNames. */
export const COUNTRY_CODES = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
  'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
  'UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
).split(' ')

export interface CountryOption {
  code: string
  name: string
}

export function countryName(code: string, displayNames?: Intl.DisplayNames): string {
  try {
    return displayNames?.of(code) ?? code
  } catch {
    return code
  }
}

/** The region of the browser's preferred language (e.g. en-GB → GB), used only as a suggestion. */
export function browserCountry(): string | null {
  for (const tag of navigator.languages ?? [navigator.language]) {
    try {
      const region = new Intl.Locale(tag).region
      if (region && COUNTRY_CODES.includes(region)) return region
    } catch {
      // ignore malformed tags
    }
  }
  return null
}

export function buildCountryLists(common: string[]): { suggested: CountryOption[]; all: CountryOption[] } {
  let names: Intl.DisplayNames | undefined
  try {
    names = new Intl.DisplayNames(['en'], { type: 'region' })
  } catch {
    names = undefined
  }
  const toOption = (code: string): CountryOption => ({ code, name: countryName(code, names) })
  const local = browserCountry()
  const suggestedCodes = [...new Set([...(local ? [local] : []), ...common])].filter((c) => COUNTRY_CODES.includes(c))
  return {
    suggested: suggestedCodes.map(toOption),
    all: COUNTRY_CODES.map(toOption).sort((a, b) => a.name.localeCompare(b.name, 'en')),
  }
}
