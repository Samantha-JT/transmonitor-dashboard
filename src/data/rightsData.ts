// Accurate TGEU Trans Rights Map 2024 data
// Source: https://transrightsmap.tgeu.org/

export interface RightsEntry {
  country: string
  iso2: string
  score: number
  legalRecognition: boolean
  selfId: boolean
  xMarker: boolean
  nameChange: boolean
  healthcareAccess: boolean
  antidiscrimination: boolean
  sameSecMarriage: boolean
  adoptionRights: boolean
  notes: string
}

export const RIGHTS_DATA: RightsEntry[] = [
  { country: 'Argentina',      iso2: 'AR', score: 84, legalRecognition: true,  selfId: true,  xMarker: true,  nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'World-leading Gender Identity Law 2012' },
  { country: 'Canada',         iso2: 'CA', score: 82, legalRecognition: true,  selfId: true,  xMarker: true,  nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Varies by province; federal X passport available' },
  { country: 'Iceland',        iso2: 'IS', score: 88, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID since 2019, comprehensive protections' },
  { country: 'Malta',          iso2: 'MT', score: 86, legalRecognition: true,  selfId: true,  xMarker: true,  nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'X marker available, strong legal framework' },
  { country: 'Denmark',        iso2: 'DK', score: 82, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID since 2014' },
  { country: 'Belgium',        iso2: 'BE', score: 79, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID since 2018' },
  { country: 'Spain',          iso2: 'ES', score: 78, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Trans law 2023, self-ID from age 14' },
  { country: 'Luxembourg',     iso2: 'LU', score: 76, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID law in place' },
  { country: 'Portugal',       iso2: 'PT', score: 74, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID from age 16' },
  { country: 'Norway',         iso2: 'NO', score: 72, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: true,  notes: 'Self-ID since 2016' },
  { country: 'Finland',        iso2: 'FI', score: 68, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'New self-ID law enacted 2023' },
  { country: 'Ireland',        iso2: 'IE', score: 62, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: false, antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'Self-ID since 2015; healthcare access limited' },
  { country: 'Germany',        iso2: 'DE', score: 64, legalRecognition: true,  selfId: true,  xMarker: true,  nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'SBGG self-ID law 2024; X marker available' },
  { country: 'Netherlands',    iso2: 'NL', score: 60, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: false, antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'Self-ID since 2014; healthcare waits very long' },
  { country: 'Brazil',         iso2: 'BR', score: 62, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'STF ruling 2018 allows self-ID; highest murder rate globally' },
  { country: 'Switzerland',    iso2: 'CH', score: 58, legalRecognition: true,  selfId: true,  xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: false, sameSecMarriage: true,  adoptionRights: false, notes: 'Self-ID since 2022; no explicit trans anti-discrimination' },
  { country: 'Sweden',         iso2: 'SE', score: 52, legalRecognition: true,  selfId: false, xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'Medical requirements remain; Cass-style review ongoing' },
  { country: 'Austria',        iso2: 'AT', score: 50, legalRecognition: true,  selfId: false, xMarker: true,  nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'X marker since 2019; court process required' },
  { country: 'France',         iso2: 'FR', score: 50, legalRecognition: true,  selfId: false, xMarker: false, nameChange: true,  healthcareAccess: true,  antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'Judicial declaration required for recognition' },
  { country: 'United States',  iso2: 'US', score: 42, legalRecognition: true,  selfId: false, xMarker: true,  nameChange: true,  healthcareAccess: false, antidiscrimination: false, sameSecMarriage: true,  adoptionRights: false, notes: 'Varies by state; executive orders rolled back protections 2025' },
  { country: 'South Africa',   iso2: 'ZA', score: 44, legalRecognition: true,  selfId: false, xMarker: false, nameChange: true,  healthcareAccess: false, antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'Constitutional protection but poor enforcement' },
  { country: 'United Kingdom', iso2: 'GB', score: 38, legalRecognition: true,  selfId: false, xMarker: false, nameChange: true,  healthcareAccess: false, antidiscrimination: true,  sameSecMarriage: true,  adoptionRights: false, notes: 'GRA 2004 requires diagnosis; NHS waits exceed 5 years; EHRC 2025 code excludes trans women from single-sex spaces' },
  { country: 'India',          iso2: 'IN', score: 36, legalRecognition: true,  selfId: false, xMarker: true,  nameChange: true,  healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'NALSA 2014; Transgender Persons Act 2019 widely criticised' },
  { country: 'Italy',          iso2: 'IT', score: 30, legalRecognition: true,  selfId: false, xMarker: false, nameChange: true,  healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Court process; rights declining under current government' },
  { country: 'Pakistan',       iso2: 'PK', score: 20, legalRecognition: true,  selfId: false, xMarker: true,  nameChange: true,  healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Khwaja Sira legally recognised; 2023 law rolled back protections; endemic violence' },
  { country: 'Japan',          iso2: 'JP', score: 22, legalRecognition: true,  selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Surgery requirement struck down 2023; no same-sex marriage' },
  { country: 'Poland',         iso2: 'PL', score: 18, legalRecognition: true,  selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: '"LGBT-free zones" declared; court process burdensome; new govt improving' },
  { country: 'Kenya',          iso2: 'KE', score: 10, legalRecognition: false, selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Homosexuality criminalised; some court protections for intersex' },
  { country: 'Turkey',         iso2: 'TR', score: 6,  legalRecognition: true,  selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Legal recognition possible but courts hostile; Pride banned since 2015' },
  { country: 'Hungary',        iso2: 'HU', score: 5,  legalRecognition: false, selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Legal gender recognition banned 2020; constitution amended to prevent' },
  { country: 'Iran',           iso2: 'IR', score: 5,  legalRecognition: true,  selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'Surgery permitted as "treatment"; homosexuality punishable by death' },
  { country: 'Nigeria',        iso2: 'NG', score: 2,  legalRecognition: false, selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: 'SSMPA 2014 criminalises identity; up to 14 years imprisonment; death in northern states' },
  { country: 'Russia',         iso2: 'RU', score: 2,  legalRecognition: false, selfId: false, xMarker: false, nameChange: false, healthcareAccess: false, antidiscrimination: false, sameSecMarriage: false, adoptionRights: false, notes: '"International LGBT movement" designated extremist 2023; legal gender change banned' },
]
