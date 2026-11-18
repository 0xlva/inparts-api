const { Car, Part } = require("../models");
const { serializePart } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");
const { PART_STATUS, accepted } = require("../lib/enums");

module.exports = resourceRouter({
  Child: Part,
  parent: {
    model: Car,
    param: "carId",
    fk: "fk_Car",
    label: "Car",
  },
  nameField: "name",
  serialize: serializePart,
  writableFields: ["name", "price", "OE_code", "description", "part_status"],

  writeRoles: ["seller", "admin"],
  ownerField: "fk_User",

  schema: {
    name: { type: "string", required: true },
    price: { type: "decimal", required: true, min: 0, max: 99999999.99 },
    OE_code: { type: "string", required: true },
    part_status: { type: "enum", values: ["available", "sold"] },
    description: { type: "string", maxLength: 65535 },
  },
});
