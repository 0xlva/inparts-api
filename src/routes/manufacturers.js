const { Manufacturer } = require("../models");
const { urls } = require("../lib/links");
const { serializeManufacturer } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");

module.exports = resourceRouter({
  Child: Manufacturer,
  nameField: "name",
  writableFields: ["name"],
  serialize: serializeManufacturer,
  schema: { name: { type: "string", required: true } },
});
