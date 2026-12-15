"use client";

import { useMemo, useState } from "react";
import {
  filterPickerVehicles,
  formatVehiclePlate,
  vehicleSubline,
  type PickerVehicle,
} from "@/lib/vehiclePicker";

export type { PickerVehicle };

export function VehiclePicker({
  name = "vehicleId",
  vehicles,
  placeholder = "Search by license plate, year, make, model, VIN, or unit…",
  emptyMessage = "No matching vehicles.",
  defaultSelectedId,
  onSelectionChange,
}: {
  name?: string;
  vehicles: PickerVehicle[];
  placeholder?: string;
  emptyMessage?: string;
  defaultSelectedId?: string;
  onSelectionChange?: (vehicle: PickerVehicle | null) => void;
}) {
  const initialSelected = defaultSelectedId
    ? (vehicles.find((v) => v.id === defaultSelectedId) ?? null)
    : null;
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PickerVehicle | null>(
    initialSelected,
  );

  const filtered = useMemo(
    () => filterPickerVehicles(vehicles, query),
    [vehicles, query],
  );

  function selectVehicle(vehicle: PickerVehicle | null) {
    setSelected(vehicle);
    onSelectionChange?.(vehicle);
  }

  if (selected) {
    const plate = formatVehiclePlate(selected);
    const sub = vehicleSubline(selected);
    return (
      <div className="space-y-2" data-testid="vehicle-picker-selected">
        <input type="hidden" name={name} value={selected.id} />
        <div className="flex items-start justify-between gap-3 rounded-md border border-zinc-300 bg-white p-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-zinc-900">
                {selected.label}
              </span>
              {plate && (
                <span className="inline-flex items-center rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-800">
                  {plate}
                </span>
              )}
            </div>
            {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
          </div>
          <button
            type="button"
            onClick={() => selectVehicle(null)}
            className="text-xs text-zinc-500 hover:text-zinc-900 underline shrink-0"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (filtered.length === 1) {
              selectVehicle(filtered[0]);
            }
          }
        }}
        placeholder={placeholder}
        autoComplete="off"
        data-testid="vehicle-search-input"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400"
      />
      {vehicles.length > 1 && (
        <div className="text-xs text-zinc-500">
          {query.trim()
            ? `Showing ${filtered.length} of ${vehicles.length} vehicles`
            : `${vehicles.length} vehicles — pick one below or type a license plate to filter`}
        </div>
      )}
      <div
        className="rounded-md border border-zinc-200 bg-white max-h-64 overflow-auto"
        data-testid="vehicle-picker-list"
      >
        {filtered.length === 0 ? (
          <div className="px-3 py-2 text-sm text-zinc-500">{emptyMessage}</div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {filtered.map((v) => {
              const plate = formatVehiclePlate(v);
              const sub = vehicleSubline(v);
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => selectVehicle(v)}
                    data-testid={`vehicle-option-${v.id}`}
                    className="w-full text-left px-3 py-2 hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-zinc-900">
                        {v.label}
                      </span>
                      {plate && (
                        <span className="inline-flex items-center rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-800">
                          {plate}
                        </span>
                      )}
                    </div>
                    {sub && (
                      <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
