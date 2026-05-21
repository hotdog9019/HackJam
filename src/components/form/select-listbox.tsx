"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import clsx from "clsx";

export type SelectListboxOption = {
  value: string;
  label: string;
  meta?: string;
  disabled?: boolean;
};

type SelectListboxProps = {
  name?: string;
  label: string;
  options: SelectListboxOption[];
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  className?: string;
};

export function SelectListbox({
  name,
  label,
  options,
  value,
  defaultValue,
  placeholder = "Select",
  disabled = false,
  onValueChange,
  className,
}: SelectListboxProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState(() => value ?? defaultValue ?? options[0]?.value ?? "");
  const currentValue = value ?? internalValue;
  const selected = useMemo(() => options.find((option) => option.value === currentValue), [options, currentValue]);
  const isDisabled = disabled || options.length === 0;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function selectValue(nextValue: string) {
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={clsx("relative", className)}>
      {name ? <input type="hidden" name={name} value={currentValue} /> : null}
      <span className="mb-2 block text-sm text-stone-300">{label}</span>
      <button
        type="button"
        aria-expanded={open}
        className="focus-ring flex min-h-11 w-full items-center justify-between gap-3 rounded-[7px] border border-white/12 bg-white/[0.025] px-3 py-2.5 text-left text-sm text-white transition hover:border-white/22 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isDisabled}
        onClick={() => setOpen((nextOpen) => !nextOpen)}
      >
        <span className="min-w-0">
          <span className={clsx("block truncate", selected ? "text-white" : "text-stone-500")}>
            {selected?.label ?? placeholder}
          </span>
          {selected?.meta ? <span className="mono mt-1 block truncate text-xs text-stone-500">{selected.meta}</span> : null}
        </span>
        <ChevronDown size={17} className="shrink-0 text-stone-400" aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute z-40 mt-2 max-h-72 w-full overflow-y-auto rounded-[8px] border border-white/12 bg-[#0b0b0a] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
          {options.map((option) => {
            const optionSelected = option.value === currentValue;
            return (
              <button
                key={`${option.value}-${option.label}`}
                type="button"
                disabled={option.disabled}
                className="focus-ring flex w-full items-start justify-between gap-3 rounded-[7px] px-3 py-3 text-left transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-45"
                onClick={() => selectValue(option.value)}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">{option.label}</span>
                  {option.meta ? <span className="mono mt-1 block truncate text-xs text-stone-500">{option.meta}</span> : null}
                </span>
                {optionSelected ? <Check size={16} className="shrink-0 text-stone-100" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
