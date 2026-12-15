export type PickerVehicle = {
  id: string;
  label: string;
  licensePlate?: string | null;
  licenseState?: string | null;
  vin?: string | null;
  unitNumber?: string | null;
  color?: string | null;
};

export function normalizeAlnum(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

export function formatVehiclePlate(vehicle: PickerVehicle): string | null {
  const plate = vehicle.licensePlate?.trim();
  if (!plate) return null;
  const state = vehicle.licenseState?.trim();
  return state ? `${plate} (${state})` : plate;
}

export function vehicleSubline(vehicle: PickerVehicle): string {
  const parts: string[] = [];
  if (vehicle.unitNumber?.trim()) {
    parts.push(`Unit ${vehicle.unitNumber.trim()}`);
  }
  if (vehicle.color?.trim()) {
    parts.push(vehicle.color.trim());
  }
  if (vehicle.vin?.trim()) {
    const vin = vehicle.vin.trim();
    parts.push(vin.length > 6 ? `VIN …${vin.slice(-6)}` : `VIN ${vin}`);
  }
  return parts.join(" · ");
}

function vehicleMatchesTokens(vehicle: PickerVehicle, tokens: string[]): boolean {
  const rawHaystack = [
    vehicle.label,
    vehicle.licensePlate ?? "",
    vehicle.licenseState ?? "",
    vehicle.vin ?? "",
    vehicle.unitNumber ? `unit ${vehicle.unitNumber}` : "",
    vehicle.color ?? "",
  ]
    .join(" ")
    .toLowerCase();

  const alnumHaystack = [
    vehicle.licensePlate ?? "",
    vehicle.licenseState ?? "",
    vehicle.vin ?? "",
    vehicle.unitNumber ?? "",
  ]
    .map(normalizeAlnum)
    .filter(Boolean)
    .join(" ");

  const effectiveTokens = tokens.filter((t) => normalizeAlnum(t).length > 0);
  const tokensToCheck = effectiveTokens.length > 0 ? effectiveTokens : tokens;

  return tokensToCheck.every((token) => {
    if (rawHaystack.includes(token)) return true;
    const alnumToken = normalizeAlnum(token);
    return alnumToken.length > 0 && alnumHaystack.includes(alnumToken);
  });
}

function plateRank(vehicle: PickerVehicle, normalizedQuery: string): number {
  if (!normalizedQuery) return 2;
  const plate = normalizeAlnum(vehicle.licensePlate ?? "");
  if (!plate) return 2;
  const plateWithState = normalizeAlnum(
    `${vehicle.licensePlate ?? ""}${vehicle.licenseState ?? ""}`,
  );
  if (plate === normalizedQuery || plateWithState === normalizedQuery) return 0;
  if (plate.startsWith(normalizedQuery) || plate.includes(normalizedQuery)) {
    return 1;
  }
  return 2;
}

export function filterPickerVehicles(
  vehicles: PickerVehicle[],
  query: string,
): PickerVehicle[] {
  const trimmed = query.trim();
  if (!trimmed) return vehicles;

  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return vehicles;

  const normalizedQuery = normalizeAlnum(trimmed);
  const matched = vehicles.filter((v) => vehicleMatchesTokens(v, tokens));

  if (!normalizedQuery) return matched;

  return matched
    .map((vehicle, index) => ({
      vehicle,
      index,
      rank: plateRank(vehicle, normalizedQuery),
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.vehicle);
}
