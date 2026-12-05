"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PHONE_COUNTRY,
  maxNationalPhoneDigits,
  normalizePhoneNumber,
  phoneInputFromStoredValue,
  PHONE_COUNTRIES,
} from "@/lib/phone";
import { getCountryCallingCode, type CountryCode } from "libphonenumber-js/max";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryOptions = PHONE_COUNTRIES.map((country) => ({
  country,
  name: countryNames.of(country) ?? country,
})).sort((a, b) => {
  if (a.country === DEFAULT_PHONE_COUNTRY) return -1;
  if (b.country === DEFAULT_PHONE_COUNTRY) return 1;
  return a.name.localeCompare(b.name);
});

export function InternationalPhoneField({
  id,
  label,
  name = "phone",
  value,
  required = false,
  helperText,
}: {
  id: string;
  label: string;
  name?: string;
  value: string;
  required?: boolean;
  helperText?: string;
}) {
  const initial = useMemo(() => phoneInputFromStoredValue(value), [value]);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [nationalNumber, setNationalNumber] = useState(initial.nationalNumber);
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const countryId = `${id}-country`;
  const inputId = `${id}-number`;
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const callingCode = `+${getCountryCallingCode(country)}`;
  const normalizedPhone = normalizePhoneNumber(nationalNumber, country);
  const digitsOnly = /^\d*$/.test(nationalNumber);
  const tooLong = nationalNumber.length > maxNationalPhoneDigits(country);
  const error = !nationalNumber && required
    ? "Enter a phone number."
    : nationalNumber && (!digitsOnly || tooLong || !normalizedPhone)
      ? `Enter a valid number for ${countryOptions.find((item) => item.country === country)?.name ?? "the selected country"}.`
      : "";

  useEffect(() => {
    inputRef.current?.setCustomValidity(error);
  }, [error]);

  return <div>
    <p className="block text-sm font-semibold">
      {label}{required ? <span className="ml-1 text-danger" aria-hidden="true">*</span> : <span className="ml-1 font-normal text-muted">(optional)</span>}
    </p>
    <div className="mt-2 grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-2 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <label className="sr-only" htmlFor={countryId}>{label} country calling code</label>
      <select
        autoComplete="tel-country-code"
        className="form-input min-w-0"
        id={countryId}
        name={`${name}Country`}
        onChange={(event) => { setCountry(event.target.value as CountryCode); setTouched(true); }}
        value={country}
      >
        {countryOptions.map((item) => <option key={item.country} value={item.country}>
          {item.name} (+{getCountryCallingCode(item.country)})
        </option>)}
      </select>
      <label className="sr-only" htmlFor={inputId}>{label} in {countryOptions.find((item) => item.country === country)?.name ?? country}</label>
      <input
        autoComplete="tel-national"
        className="form-input min-w-0"
        id={inputId}
        inputMode="numeric"
        maxLength={maxNationalPhoneDigits(country)}
        name={`${name}NationalNumber`}
        onBlur={() => setTouched(true)}
        onChange={(event) => setNationalNumber(event.target.value)}
        onInvalid={() => setTouched(true)}
        pattern="[0-9]*"
        placeholder={country === DEFAULT_PHONE_COUNTRY ? "03001234567" : "Local number"}
        ref={inputRef}
        required={required}
        type="tel"
        value={nationalNumber}
        aria-describedby={`${helperId}${touched && error ? ` ${errorId}` : ""}`}
        aria-invalid={touched && Boolean(error)}
      />
    </div>
    <input name={name} type="hidden" value={normalizedPhone ?? ""} />
    <p className="mt-1 text-xs leading-5 text-muted" id={helperId}>
      {helperText ?? `Country code ${callingCode} is selected. Enter up to ${maxNationalPhoneDigits(country)} digits without the country code.`}
    </p>
    {touched && error ? <p className="mt-1 text-xs leading-5 text-danger" id={errorId} role="alert">{error}</p> : null}
  </div>;
}
