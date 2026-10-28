const { Manufacturer, Model, Generation, Car } = require("../models");

const steps = [
  {
    param: "manufacturerId",
    M: Manufacturer,
    pk: "id_Manufacturer",
    label: "Manufacturer",
  },
  {
    param: "modelId",
    M: Model,
    pk: "id_Model",
    fk: "fk_Manufacturer",
    up: "manufacturerId",
    label: "Model",
  },
  {
    param: "generationId",
    M: Generation,
    pk: "id_Generation",
    fk: "fk_Model",
    up: "modelId",
    label: "Generation",
  },
  {
    param: "carId",
    M: Car,
    pk: "id_Car",
    fk: "fk_Generation",
    up: "generationId",
    label: "Car",
  },
];

async function checkChain(req, res, next) {
  try {
    for (const s of steps) {
      const id = req.params[s.param];
      if (!id) continue;
      const where = { [s.pk]: id };
      if (s.up && req.params[s.up]) where[s.fk] = req.params[s.up];
      if (!(await s.M.findOne({ where, attributes: [s.pk] })))
        return res.status(404).json({ error: `${s.label} not found` });
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { checkChain };
