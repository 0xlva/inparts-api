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
  extraFilters: [],
});
