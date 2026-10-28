const express = require("express");
const { Op } = require("sequelize");
const { Part, Car, Generation, Model, Manufacturer } = require("../models");
const { getPaging } = require("../lib/paging");
const { urls, here } = require("../lib/links");
const { buildResponse } = require("../lib/response");

const router = express.Router();

const str = (v) => (typeof v === "string" && v ? v : undefined);
const like = (v) => ({ [Op.like]: `%${v}%` });
const withWhere = (w) => (Object.keys(w).length ? { where: w } : {});

// one result row = one part, with everything above it in the chain
const serializeRow = (p, req) => {
  const car = p.Car;
  const gen = car.Generation;
  const mod = gen.Model;
  const man = mod.Manufacturer;
  return {
    part: {
      id_Part: p.id_Part,
      name: p.name,
      price: p.price,
      OE_code: p.OE_code,
      part_status: p.part_status,
      MANUFACTURER: man.name,
      MODEL: mod.model_name,
      GENERATION: gen.generation_name,
      CAR: car.modification_name,
    },
    _links: {
      part: { href: urls.part(req, p.id_Part) },
      car: { href: urls.car(req, car.id_Car) },
      generation: { href: urls.generation(req, gen.id_Generation) },
      model: { href: urls.model(req, mod.id_Model) },
      manufacturer: { href: urls.manufacturer(req, man.id_Manufacturer) },
    },
  };
};

router.get("/", async (req, res, next) => {
  try {
    const { limit, page, offset } = getPaging(req.query);
    const q = req.query;

    const filters = {};
    for (const k of ["manufacturer", "model", "generation"]) {
      if (str(q[k])) filters[k] = q[k];
    }
    const genWhere = {};
    if (filters.generation) genWhere.generation_name = like(filters.generation);

    const modelWhere = {};
    if (filters.model) modelWhere.model_name = like(filters.model);

    const manWhere = {};
    if (filters.manufacturer) manWhere.name = like(filters.manufacturer);

    const { rows, count } = await Part.findAndCountAll({
      include: [
        {
          model: Car,
          required: true,
          include: [
            {
              model: Generation,
              required: true,
              ...withWhere(genWhere),
              include: [
                {
                  model: Model,
                  required: true,
                  ...withWhere(modelWhere),
                  include: [
                    {
                      model: Manufacturer,
                      required: true,
                      ...withWhere(manWhere),
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      limit,
      offset,
      order: [[Part.primaryKeyAttribute, "ASC"]],
    });

    res.json(
      buildResponse(req, {
        url: here(req),
        rows,
        count,
        page,
        limit,
        filters,
        serialize: serializeRow,
      }),
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
