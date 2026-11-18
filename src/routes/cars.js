const { Car, Generation } = require("../models");
const { urls } = require("../lib/links");
const { serializeCar } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");

module.exports = resourceRouter({
  Child: Car,
  parent: {
    model: Generation,
    param: "generationId",
    fk: "fk_Generation",
    label: "Generation",
  },
  nameField: "modification_name",
  serialize: serializeCar,
  writableFields: [
    "modification_name",
    "power_kw",
    "displacement_cc",
    "description",
    "fuel",
    "transmission",
    "car_year",
  ],
  schema: {
    modification_name: { type: "string", required: true },
    power_kw: { type: "int", required: true, min: 1, max: 2000 },
    displacement_cc: { type: "int", required: true, min: 1, max: 20000 },
    fuel: { type: "enum", required: true, values: ["Diesel", "Petrol"] },
    transmission: {
      type: "enum",
      required: true,
      values: ["automatic", "manual"],
    },
    car_year: {
      type: "int",
      required: true,
      min: 1886,
      max: new Date().getFullYear() + 1,
    },
    description: { type: "string", maxLength: 65535 },
  },
});
