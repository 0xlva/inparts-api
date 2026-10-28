const { Car, Part } = require("../models");
const { urls } = require("../lib/links");
const { serializePart } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");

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
});
