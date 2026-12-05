import {
  getCountries,
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";

export const DEFAULT_PHONE_COUNTRY: CountryCode = "PK";
export const PHONE_COUNTRIES = getCountries();

export function maxNationalPhoneDigits(country: CountryCode): number {
  // Pakistani national numbers are limited to the 11 digits accepted by local carriers.
  return country === "PK" ? 11 : Math.max(1, 15 - getCountryCallingCode(country).length);
}

export function normalizePhoneNumber(value: string, country: string): string | null {
  const input = value.trim();
  if (!input || input.length > 32 || !isSupportedCountry(country)) return null;
  if (!/^[+0-9().\s-]+$/.test(input)) return null;

  const number = parsePhoneNumberFromString(input, { defaultCountry: country as CountryCode, extract: false });
  if (!number?.isValid() || number.number.length > 16) return null;
  if (number.country && number.country !== country) return null;
  if (!number.country && !number.getPossibleCountries().includes(country as CountryCode)) return null;
  return number.number;
}

export function normalizeInternationalPhoneNumber(value: string): string | null {
  const input = value.trim();
  if (!input || input.length > 32 || !input.startsWith("+") || !/^\+[0-9().\s-]+$/.test(input)) return null;
  const number = parsePhoneNumberFromString(input, { extract: false });
  if (!number?.isValid() || number.number.length > 16) return null;
  return number.number;
}

export function phoneInputFromStoredValue(value: string, fallbackCountry = DEFAULT_PHONE_COUNTRY): {
  country: CountryCode;
  nationalNumber: string;
} {
  const input = value.trim();
  const parsed = input
    ? parsePhoneNumberFromString(input, { defaultCountry: fallbackCountry, extract: false })
    : undefined;

  if (parsed?.isValid()) {
    const country = (parsed.country ?? parsed.getPossibleCountries()[0] ?? fallbackCountry) as CountryCode;
    return {
      country,
      nationalNumber: parsed.formatNational().replace(/\D/g, "").slice(0, maxNationalPhoneDigits(country)),
    };
  }

  return {
    country: fallbackCountry,
    nationalNumber: input.replace(/\D/g, "").slice(0, maxNationalPhoneDigits(fallbackCountry)),
  };
}
