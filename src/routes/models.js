const { Model, Manufacturer } = require("../models");
const { urls } = require("../lib/links");
const { serializeModel } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");

module.exports = resourceRouter({
  Child: Model,
  parent: {
    model: Manufacturer,
    param: "manufacturerId",
    fk: "fk_Manufacturer",
    label: "Manufacturer",
  },
  nameField: "model_name",
  serialize: serializeModel,
  writableFields: ["model_name"],
  schema: { model_name: { type: "string", required: true } },
});
