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
});
