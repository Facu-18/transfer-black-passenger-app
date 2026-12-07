/**
 * Paises para el prefijo del celular. Argentina va primero (es el caso comun);
 * el resto, por nombre. `dial` es el codigo de pais sin el `+`.
 */
export interface Country {
  iso: string;
  name: string;
  dial: string;
}

export const DEFAULT_COUNTRY_ISO = 'AR';

const OTHER_COUNTRIES: Country[] = [
  { iso: 'DE', name: 'Alemania', dial: '49' },
  { iso: 'AD', name: 'Andorra', dial: '376' },
  { iso: 'SA', name: 'Arabia Saudita', dial: '966' },
  { iso: 'AU', name: 'Australia', dial: '61' },
  { iso: 'AT', name: 'Austria', dial: '43' },
  { iso: 'BE', name: 'Bélgica', dial: '32' },
  { iso: 'BZ', name: 'Belice', dial: '501' },
  { iso: 'BO', name: 'Bolivia', dial: '591' },
  { iso: 'BR', name: 'Brasil', dial: '55' },
  { iso: 'BG', name: 'Bulgaria', dial: '359' },
  { iso: 'CA', name: 'Canadá', dial: '1' },
  { iso: 'CL', name: 'Chile', dial: '56' },
  { iso: 'CN', name: 'China', dial: '86' },
  { iso: 'CY', name: 'Chipre', dial: '357' },
  { iso: 'CO', name: 'Colombia', dial: '57' },
  { iso: 'KR', name: 'Corea del Sur', dial: '82' },
  { iso: 'CR', name: 'Costa Rica', dial: '506' },
  { iso: 'HR', name: 'Croacia', dial: '385' },
  { iso: 'CU', name: 'Cuba', dial: '53' },
  { iso: 'DK', name: 'Dinamarca', dial: '45' },
  { iso: 'EC', name: 'Ecuador', dial: '593' },
  { iso: 'EG', name: 'Egipto', dial: '20' },
  { iso: 'SV', name: 'El Salvador', dial: '503' },
  { iso: 'AE', name: 'Emiratos Árabes Unidos', dial: '971' },
  { iso: 'SK', name: 'Eslovaquia', dial: '421' },
  { iso: 'SI', name: 'Eslovenia', dial: '386' },
  { iso: 'ES', name: 'España', dial: '34' },
  { iso: 'US', name: 'Estados Unidos', dial: '1' },
  { iso: 'EE', name: 'Estonia', dial: '372' },
  { iso: 'PH', name: 'Filipinas', dial: '63' },
  { iso: 'FI', name: 'Finlandia', dial: '358' },
  { iso: 'FR', name: 'Francia', dial: '33' },
  { iso: 'GR', name: 'Grecia', dial: '30' },
  { iso: 'GT', name: 'Guatemala', dial: '502' },
  { iso: 'GY', name: 'Guyana', dial: '592' },
  { iso: 'HT', name: 'Haití', dial: '509' },
  { iso: 'HN', name: 'Honduras', dial: '504' },
  { iso: 'HK', name: 'Hong Kong', dial: '852' },
  { iso: 'HU', name: 'Hungría', dial: '36' },
  { iso: 'IN', name: 'India', dial: '91' },
  { iso: 'ID', name: 'Indonesia', dial: '62' },
  { iso: 'IE', name: 'Irlanda', dial: '353' },
  { iso: 'IS', name: 'Islandia', dial: '354' },
  { iso: 'IL', name: 'Israel', dial: '972' },
  { iso: 'IT', name: 'Italia', dial: '39' },
  { iso: 'JM', name: 'Jamaica', dial: '1' },
  { iso: 'JP', name: 'Japón', dial: '81' },
  { iso: 'LV', name: 'Letonia', dial: '371' },
  { iso: 'LB', name: 'Líbano', dial: '961' },
  { iso: 'LT', name: 'Lituania', dial: '370' },
  { iso: 'LU', name: 'Luxemburgo', dial: '352' },
  { iso: 'MY', name: 'Malasia', dial: '60' },
  { iso: 'MT', name: 'Malta', dial: '356' },
  { iso: 'MA', name: 'Marruecos', dial: '212' },
  { iso: 'MX', name: 'México', dial: '52' },
  { iso: 'MC', name: 'Mónaco', dial: '377' },
  { iso: 'NI', name: 'Nicaragua', dial: '505' },
  { iso: 'NO', name: 'Noruega', dial: '47' },
  { iso: 'NZ', name: 'Nueva Zelanda', dial: '64' },
  { iso: 'NL', name: 'Países Bajos', dial: '31' },
  { iso: 'PA', name: 'Panamá', dial: '507' },
  { iso: 'PY', name: 'Paraguay', dial: '595' },
  { iso: 'PE', name: 'Perú', dial: '51' },
  { iso: 'PL', name: 'Polonia', dial: '48' },
  { iso: 'PT', name: 'Portugal', dial: '351' },
  { iso: 'PR', name: 'Puerto Rico', dial: '1' },
  { iso: 'GB', name: 'Reino Unido', dial: '44' },
  { iso: 'CZ', name: 'República Checa', dial: '420' },
  { iso: 'DO', name: 'República Dominicana', dial: '1' },
  { iso: 'RO', name: 'Rumania', dial: '40' },
  { iso: 'RU', name: 'Rusia', dial: '7' },
  { iso: 'SG', name: 'Singapur', dial: '65' },
  { iso: 'ZA', name: 'Sudáfrica', dial: '27' },
  { iso: 'SE', name: 'Suecia', dial: '46' },
  { iso: 'CH', name: 'Suiza', dial: '41' },
  { iso: 'SR', name: 'Surinam', dial: '597' },
  { iso: 'TH', name: 'Tailandia', dial: '66' },
  { iso: 'TW', name: 'Taiwán', dial: '886' },
  { iso: 'TT', name: 'Trinidad y Tobago', dial: '1' },
  { iso: 'TR', name: 'Turquía', dial: '90' },
  { iso: 'UA', name: 'Ucrania', dial: '380' },
  { iso: 'UY', name: 'Uruguay', dial: '598' },
  { iso: 'VE', name: 'Venezuela', dial: '58' },
  { iso: 'VN', name: 'Vietnam', dial: '84' },
];

export const COUNTRIES: Country[] = [{ iso: 'AR', name: 'Argentina', dial: '54' }, ...OTHER_COUNTRIES];

export function findCountry(iso: string): Country {
  return COUNTRIES.find((country) => country.iso === iso) ?? (COUNTRIES[0] as Country);
}

/** Bandera como emoji: cada letra del codigo ISO va a su "regional indicator symbol". */
export function flagOf(iso: string): string {
  return String.fromCodePoint(...[...iso.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

/** Busca por nombre (sin tildes ni mayusculas), por codigo ISO o por prefijo ("+34", "34"). */
export function searchCountries(query: string): Country[] {
  const fold = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  const term = fold(query.trim()).replace(/^\+/, '');
  if (!term) {
    return COUNTRIES;
  }
  return COUNTRIES.filter(
    (country) => fold(country.name).includes(term) || country.iso.toLowerCase() === term || country.dial.startsWith(term),
  );
}
