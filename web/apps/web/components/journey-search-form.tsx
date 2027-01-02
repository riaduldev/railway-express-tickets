"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeftRight, ArrowRight, Calendar, MapPin, TrainFront, Users } from "lucide-react";
import type { SearchDefaults } from "@/lib/site-config";

export type JourneySearchValues = SearchDefaults;

interface JourneySearchFormProps {
  initialValues: JourneySearchValues;
  maxPassengers?: number;
  onSubmit?: (values: JourneySearchValues) => void;
}

interface SearchFieldProps {
  id: string;
  label: string;
  icon: ReactNode;
  hint?: string;
  children: ReactNode;
  className?: string;
}

function SearchField({ id, label, icon, hint, children, className = "" }: SearchFieldProps) {
  return (
    <div className={`flex min-w-0 flex-col justify-center gap-1.5 px-5 py-4 ${className}`}>
      <label
        htmlFor={id}
        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500"
      >
        {label}
      </label>
      <div className="flex min-w-0 items-center gap-2 text-neutral-900">
        <span className="shrink-0 text-emerald-700" aria-hidden="true">
          {icon}
        </span>
        {children}
      </div>
      {hint ? <p className="pl-6 text-xs text-neutral-500">{hint}</p> : null}
    </div>
  );
}

const inputClasses =
  "w-full min-w-0 bg-transparent text-sm font-semibold text-neutral-900 outline-none focus-visible:underline focus-visible:decoration-emerald-600 focus-visible:decoration-2 focus-visible:underline-offset-4";

export function JourneySearchForm({
  initialValues,
  maxPassengers = 4,
  onSubmit,
}: JourneySearchFormProps) {
  const [values, setValues] = useState<JourneySearchValues>(initialValues);

  const update = <K extends keyof JourneySearchValues>(key: K, value: JourneySearchValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const swapLocations = () => {
    setValues((previous) => ({
      ...previous,
      origin: previous.destination,
      originDetail: previous.destinationDetail,
      destination: previous.origin,
      destinationDetail: previous.originDetail,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(values);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Search trains"
      className="overflow-hidden rounded-sm border border-white/10 bg-white shadow-2xl"
    >
      <div className="flex flex-col divide-y divide-neutral-200 lg:grid lg:grid-cols-[minmax(0,2.2fr)_minmax(0,0.95fr)_minmax(0,0.9fr)_auto] lg:divide-x lg:divide-y-0">
        <div className="relative flex flex-col divide-y divide-neutral-200 sm:flex-row sm:divide-x sm:divide-y-0">
          <SearchField
            id="journey-origin"
            label="Origin"
            icon={<TrainFront className="size-4" />}
            hint={values.originDetail}
            className="flex-1 sm:pr-7"
          >
            <input
              id="journey-origin"
              name="origin"
              type="text"
              value={values.origin}
              onChange={(event) => update("origin", event.target.value)}
              autoComplete="off"
              required
              className={inputClasses}
            />
          </SearchField>

          <button
            type="button"
            onClick={swapLocations}
            aria-label="Swap origin and destination"
            className="z-10 mx-auto -my-3 flex size-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 shadow-sm hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:absolute sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:-my-0"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
          </button>

          <SearchField
            id="journey-destination"
            label="Destination"
            icon={<MapPin className="size-4" />}
            hint={values.destinationDetail}
            className="flex-1 sm:pl-7"
          >
            <input
              id="journey-destination"
              name="destination"
              type="text"
              value={values.destination}
              onChange={(event) => update("destination", event.target.value)}
              autoComplete="off"
              required
              className={inputClasses}
            />
          </SearchField>
        </div>

        <div className="grid grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:contents">
          <SearchField
            id="journey-date"
            label="Journey Date"
            icon={<Calendar className="size-4" />}
            hint={values.dateDetail}
          >
            <input
              id="journey-date"
              name="date"
              type="date"
              value={values.date}
              onChange={(event) => update("date", event.target.value)}
              required
              className={`${inputClasses} max-w-full`}
            />
          </SearchField>

          <SearchField
            id="journey-passengers"
            label="Passengers"
            icon={<Users className="size-4" />}
            hint={values.passengersDetail}
          >
            <select
              id="journey-passengers"
              name="passengers"
              value={values.passengers}
              onChange={(event) => update("passengers", Number(event.target.value))}
              className={`${inputClasses} cursor-pointer`}
            >
              {Array.from({ length: maxPassengers }, (_, index) => index + 1).map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "Adult" : "Adults"}
                </option>
              ))}
            </select>
          </SearchField>
        </div>

        <button
          type="submit"
          className="flex min-h-14 items-center justify-center gap-2 whitespace-nowrap bg-[#0d6b50] px-8 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-300"
        >
          <span>Search Trains</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
