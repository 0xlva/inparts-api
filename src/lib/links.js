const PREFIX = "/api";

const apiRoot = (req) =>
  process.env.API_URL || `${req.protocol}://${req.get("host")}${PREFIX}`;

const urls = {
  // Manufacturers
  manufacturers: (req) => `${apiRoot(req)}/manufacturers`,
  manufacturer: (req, id) => `${apiRoot(req)}/manufacturers/${id}`,

  // Models
  models: (req) => `${apiRoot(req)}/models`,
  model: (req, id) => `${apiRoot(req)}/models/${id}`,

  // Generations
  generations: (req) => `${apiRoot(req)}/generations`,
  generation: (req, id) => `${apiRoot(req)}/generations/${id}`,

  // Cars
  cars: (req) => `${apiRoot(req)}/cars`,
  car: (req, id) => `${apiRoot(req)}/cars/${id}`,

  // Parts
  parts: (req) => `${apiRoot(req)}/parts`,
  part: (req, id) => `${apiRoot(req)}/parts/${id}`,

  // Nesting Manufacturer -> Model -> Generation -> Car -> Part (Manual)
  manufacturerModels: (req, mf) => `${apiRoot(req)}/manufacturers/${mf}/models`,
  manufacturerModelGenerations: (req, mf, md) =>
    `${apiRoot(req)}/manufacturers/${mf}/models/${md}/generations`,
  manufacturerModelGenerationCars: (req, mf, md, gen) =>
    `${apiRoot(req)}/manufacturers/${mf}/models/${md}/generations/${gen}/cars`,
  manufacturerModelGenerationCarParts: (req, mf, md, gen, car) =>
    `${apiRoot(req)}/manufacturers/${mf}/models/${md}/generations/${gen}/cars/${car}/parts`,
  // add one line per resource / child collection
};

const here = (req) => `${apiRoot(req)}${req.baseUrl.replace(PREFIX, "")}`;

// appends only the params that have a value
function withQuery(url, params) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `${url}?${s}` : url;
}

module.exports = { apiRoot, urls, withQuery, here };
