const { urls, here } = require("../lib/links");

const serializeManufacturer = (m, req) => ({
  id_Manufacturer: m.id_Manufacturer,
  name: m.name,
  added: m.added,
  _links: {
    self: { href: urls.manufacturer(req, m.id_Manufacturer) },
    collection: { href: urls.manufacturers(req) },
    parent: null,
    children: {
      nested: { href: `${here(req)}/${m.id_Manufacturer}/models` },
    },
  },
});

const serializeModel = (m, req) => ({
  id_Model: m.id_Model,
  model_name: m.model_name,
  added: m.added,
  id_Manufacturer: m.fk_Manufacturer,
  _links: {
    self: { href: `${here(req)}/${m.id_Model}` },
    flat_collection: { href: urls.models(req) },
    parent: {
      flat: { href: urls.manufacturer(req, m.fk_Manufacturer) },
      nested: { href: urls.manufacturer(req, m.fk_Manufacturer) },
    },
    children: {
      flat: { href: urls.generations(req) },
      nested: {
        href: `${here(req)}/${m.id_Model}/generations`,
      },
    },
  },
});

const serializeGeneration = (g, req) => ({
  id_Generation: g.id_Generation,
  generation_name: g.generation_name,
  code: g.code,
  year_from: g.year_from,
  year_to: g.year_to,
  _links: {
    self: { href: `${here(req)}/${g.id_Generation}` },
    collection: { href: urls.generations(req, g.fk_Model) },
    parent: {
      flat: { href: urls.model(req, g.fk_Model) },
      ...(req.params.manufacturerId && {
        nested: {
          href: `${urls.manufacturerModels(req, req.params.manufacturerId)}/${g.fk_Model}`,
        },
      }),
    },
    children: {
      flat: { href: urls.cars(req) },
      ...(req.params.manufacturerId && {
        nested: {
          href: `${here(req)}/${g.id_Generation}/cars`,
        },
      }),
    },
  },
});

const serializeCar = (c, req) => ({
  id_Car: c.id_Car,
  modification_name: c.modification_name,
  power_kw: c.power_kw,
  displacement_cc: c.displacement_cc,
  fuel: c.fuel,
  transmission: c.transmission,
  description: c.description,
  car_year: c.car_year,
  _links: {
    self: { href: urls.car(req, c.id_Car) },
    collection: { href: urls.cars(req) },
    parent: {
      flat: { href: urls.parts(req, c.fk_Generation) },
      ...(req.params.manufacturerId && {
        nested: {
          href: `${urls.manufacturerModelGenerations(req, req.params.manufacturerId, req.params.modelId)}/${c.fk_Generation}`,
        },
      }),
    },
    children: {
      flat: { href: urls.parts(req) },
      ...(req.params.manufacturerId && {
        nested: {
          href: `${here(req)}/${c.id_Car}/parts`,
        },
      }),
    },
  },
});

const serializePart = (p, req) => ({
  id_Part: p.id_Part,
  name: p.name,
  price: p.price,
  added_at: p.added_at,
  OE_code: p.OE_code,
  description: p.description,
  part_status: p.part_status,
  fk_User: p.fk_User,
  _links: {
    self: { href: urls.part(req, p.id_Part) },
    collection: { href: urls.parts(req) },
    parent: {
      flat: { href: `${urls.car(req, p.fk_Car)}` },
      ...(req.params.manufacturerId && {
        nested: {
          href: `${urls.manufacturerModelGenerationCars(req, req.params.manufacturerId, req.params.modelId, req.params.generationId)}/${p.fk_Car}`,
        },
      }),
    },
  },
});

module.exports = {
  serializeManufacturer,
  serializeModel,
  serializeGeneration,
  serializeCar,
  serializePart,
};
