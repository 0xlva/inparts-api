const { Model, Generation } = require("../models");
const { urls } = require("../lib/links");
const { serializeGeneration } = require("../serializers");
const { resourceRouter } = require("./resourceRouter");

module.exports = resourceRouter({
  Child: Generation,
  parent: {
    model: Model,
    param: "modelId",
    fk: "fk_Model",
    label: "Model",
  },
  nameField: "generation_name",
  serialize: serializeGeneration,
  writableFields: ["generation_name", "code", "year_from", "year_to"],
  extraFilters: ["code"],
  schema: {
    generation_name: { type: "string", required: true },
    code: { type: "string", required: true },
    year_from: { type: "int", required: true, min: 1886 },
    year_to: { type: "int", min: 1886 },
  },
  crossValidate: (b) =>
    b.year_to != null && Number(b.year_to) < Number(b.year_from)
      ? [{ field: "year_to", message: "must be >= year_from" }]
      : [],
});
