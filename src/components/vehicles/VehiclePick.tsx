"use client";

import { useState } from "react";

const box = "h-11 w-full min-w-0 rounded-[10px] border border-line-strong bg-card px-3 text-base text-ink outline-none focus:border-ink/40 sm:text-sm";
const TYPE = "__type__";

/** Pick from the list, or choose "Not listed" and type it. */
export function VehiclePick({ label, value, names, onChange, placeholder = "Choose", typed = true, name }: { label: string; value: string; names: string[]; onChange: (v: string) => void; placeholder?: string; typed?: boolean; name?: string }) {
  const [typing, setTyping] = useState(false);
  const listed = names.includes(value);
  // Nothing to pick from (a make with no models yet), or a word of their own: show the text box.
  const own = typed && (typing || (value !== "" && !listed && names.length > 0));
  const bare = typed && names.length === 0;

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-muted">{label}</p>
      {!bare && (
        <select
          aria-label={label}
          name={own ? undefined : name}
          className={box}
          value={own ? TYPE : value}
          onChange={(e) => {
            setTyping(e.target.value === TYPE);
            onChange(e.target.value === TYPE ? "" : e.target.value);
          }}
        >
          <option value="">{placeholder}</option>
          {names.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
          {typed && <option value={TYPE}>Not listed: type it</option>}
        </select>
      )}
      {(own || bare) && <input aria-label={`${label}: type it`} name={name} className={bare ? box : `${box} mt-2`} value={value} maxLength={60} placeholder={`Type the ${label.replace(/ \*$/, "").toLowerCase()}`} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}
