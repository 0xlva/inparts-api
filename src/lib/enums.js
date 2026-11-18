const FUEL = { Diesel: 1, Petrol: 2 };
const TRANSMISSION = { automatic: 1, manual: 2 };
const PART_STATUS = { available: 1, sold: 2 };
const ROLE_ID = { buyer: 1, seller: 2, admin: 3 };

const toCode = (map, v) => {
  if (typeof v === "string" && v in map) return map[v];
  const n =
    typeof v === "number" || (typeof v === "string" && /^\d+$/.test(v))
      ? Number(v)
      : NaN;
  return Object.values(map).includes(n) ? n : undefined;
};
const toName = (map, code) => Object.keys(map).find((k) => map[k] === code);

const accepted = (map) => [...Object.keys(map), ...Object.values(map)];

module.exports = {
  FUEL,
  TRANSMISSION,
  PART_STATUS,
  ROLE_ID,
  toCode,
  toName,
  accepted,
};
