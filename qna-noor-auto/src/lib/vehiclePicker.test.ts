import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterPickerVehicles,
  formatVehiclePlate,
  vehicleSubline,
  type PickerVehicle,
} from "./vehiclePicker";

const FLEET: PickerVehicle[] = [
  {
    id: "v1",
    label: "2021 Ford Transit 250",
    licensePlate: "ABC-1234",
    licenseState: "TX",
    vin: "1FTBR1C89MKA12345",
    unitNumber: "104",
    color: "White",
  },
  {
    id: "v2",
    label: "2020 Toyota Camry",
    licensePlate: "XYZ9876",
    licenseState: "TX",
    vin: "4T1B11HK5LU987654",
    unitNumber: null,
    color: "Silver",
  },
  {
    id: "v3",
    label: "2019 Ford F-150",
    licensePlate: "TX 4821",
    licenseState: null,
    vin: "1FTEW1EP0KFA55555",
    unitNumber: "208",
    color: "Blue",
  },
  {
    id: "v4",
    label: "2022 Honda Accord",
    licensePlate: null,
    licenseState: null,
    vin: null,
    unitNumber: null,
    color: "Black",
  },
];

describe("filterPickerVehicles", () => {
  it("returns all vehicles in original order when query is empty", () => {
    assert.deepEqual(
      filterPickerVehicles(FLEET, "").map((v) => v.id),
      ["v1", "v2", "v3", "v4"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "   ").map((v) => v.id),
      ["v1", "v2", "v3", "v4"],
    );
  });

  it("matches license plates case-insensitively and ignoring dashes or spaces", () => {
    assert.deepEqual(
      filterPickerVehicles(FLEET, "abc1234").map((v) => v.id),
      ["v1"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "ABC-12").map((v) => v.id),
      ["v1"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "xyz-9876").map((v) => v.id),
      ["v2"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "tx4821").map((v) => v.id),
      ["v3"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "4821").map((v) => v.id),
      ["v3"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "ABC1234 (TX)").map((v) => v.id),
      ["v1"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "XYZ - 9876").map((v) => v.id),
      ["v2"],
    );
  });

  it("ranks direct plate matches ahead of other field matches", () => {
    const vehicles: PickerVehicle[] = [
      {
        id: "by-vin",
        label: "2020 Ford Explorer",
        licensePlate: "ZZZ-999",
        vin: "1FM5K8D89LGA12345",
      },
      {
        id: "by-plate",
        label: "2020 Ford Explorer",
        licensePlate: "1234",
        vin: "1FM5K8D89LGA00000",
      },
    ];
    assert.deepEqual(
      filterPickerVehicles(vehicles, "1234").map((v) => v.id),
      ["by-plate", "by-vin"],
    );
  });

  it("matches year, make, model, unit number, color, and VIN", () => {
    assert.deepEqual(
      filterPickerVehicles(FLEET, "camry").map((v) => v.id),
      ["v2"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "unit 208").map((v) => v.id),
      ["v3"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "987654").map((v) => v.id),
      ["v2"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "black accord").map((v) => v.id),
      ["v4"],
    );
  });

  it("supports multi-token queries combining vehicle and plate", () => {
    assert.deepEqual(
      filterPickerVehicles(FLEET, "ford 1234").map((v) => v.id),
      ["v1"],
    );
    assert.deepEqual(
      filterPickerVehicles(FLEET, "ford 4821").map((v) => v.id),
      ["v3"],
    );
  });

  it("returns empty array when nothing matches", () => {
    assert.deepEqual(filterPickerVehicles(FLEET, "NOTFOUND999"), []);
  });
});

describe("formatVehiclePlate & vehicleSubline", () => {
  it("formats plate with optional state", () => {
    assert.equal(formatVehiclePlate(FLEET[0]), "ABC-1234 (TX)");
    assert.equal(formatVehiclePlate(FLEET[2]), "TX 4821");
    assert.equal(formatVehiclePlate(FLEET[3]), null);
  });

  it("builds subline from unit, color, and last 6 of VIN", () => {
    assert.equal(vehicleSubline(FLEET[0]), "Unit 104 · White · VIN …A12345");
    assert.equal(vehicleSubline(FLEET[3]), "Black");
  });
});
