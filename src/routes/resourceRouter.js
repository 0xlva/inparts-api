const express = require("express");
const { Op } = require("sequelize");
const { getPaging } = require("../lib/paging");
const { buildResponse } = require("../lib/response");
const { here } = require("../lib/links");

function resourceRouter({
  Child,
  parent = null, // { model, param, fk, label } or null for top level
  nameField, // column that the ?name= filter searches
  extraFilters = [], // exact-match query params, e.g. ["fuel"]
  writableFields = [], // columns a client may set (no foreign keys)
  serialize,
}) {
  const router = express.Router({ mergeParams: true });
  const pk = Child.primaryKeyAttribute;

  const pick = (body = {}) =>
    Object.fromEntries(
      writableFields.filter((f) => f in body).map((f) => [f, body[f]]),
    );

  // writes are allowed only on the flat URL (no parent id in the path)
  const flatOnly = (req, res, next) => {
    if (parent && req.params[parent.param]) {
      res.set("Allow", "GET, HEAD");
      return res
        .status(405)
        .json({ error: "Use the flat URL for this method" });
    }
    next();
  };

  // GET list
  router.get("/", async (req, res, next) => {
    try {
      const { limit, page, offset } = getPaging(req.query);
      const parentId = parent ? req.params[parent.param] : undefined;

      if (parentId && !(await parent.model.findByPk(parentId)))
        return res.status(404).json({ error: `${parent.label} not found` });

      const where = {};
      const filters = {};
      if (parentId) where[parent.fk] = parentId;

      if (nameField && typeof req.query.name === "string" && req.query.name) {
        where[nameField] = { [Op.like]: `%${req.query.name}%` };
        filters.name = req.query.name;
      }
      for (const f of extraFilters) {
        const v = req.query[f];
        if (typeof v === "string" && v) {
          where[f] = v;
          filters[f] = v;
        }
      }

      const { rows, count } = await Child.findAndCountAll({
        where,
        limit,
        offset,
        order: [[pk, "ASC"]],
      });

      res.json(
        buildResponse(req, {
          url: here(req),
          rows,
          count,
          page,
          limit,
          filters,
          serialize,
        }),
      );
    } catch (err) {
      next(err);
    }
  });

  // GET one
  router.get("/:id", async (req, res, next) => {
    try {
      const where = { [pk]: req.params.id };
      const parentId = parent ? req.params[parent.param] : undefined;
      if (parentId) where[parent.fk] = parentId;

      const item = await Child.findOne({ where });
      if (!item) return res.status(404).json({ error: "Not found" });
      res.json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // POST: the parent id comes from the body
  router.post("/", flatOnly, async (req, res, next) => {
    try {
      const parentId = parent ? req.body?.[parent.fk] : undefined;
      if (parent && !parentId)
        return res.status(400).json({ error: `${parent.fk} is required` });
      if (parent && !(await parent.model.findByPk(parentId)))
        return res
          .status(400)
          .json({ error: `${parent.label} does not exist` });

      const data = pick(req.body);
      if (parent) data[parent.fk] = parentId;

      const item = await Child.create(data);
      res
        .status(201)
        .location(`${here(req)}/${item[pk]}`)
        .json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // PUT: updates only writableFields, the parent can't change
  router.put("/:id", flatOnly, async (req, res, next) => {
    try {
      const item = await Child.findByPk(req.params.id);
      if (!item) return res.status(404).json({ error: "Not found" });

      await item.update(pick(req.body));
      res.json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // PATCH
  router.patch("/:id", flatOnly, async (req, res, next) => {
    try {
      const item = await Child.findByPk(req.params.id);
      if (!item) return res.status(404).json({ error: "Not found" });

      const updates = pick(req.body);

      if (Object.keys(updates).length === 0) {
        return res
          .status(400)
          .json({ error: "No valid fields provided for update" });
      }
      await item.update(updates);
      res.json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // DELETE
  router.delete("/:id", flatOnly, async (req, res, next) => {
    try {
      const item = await Child.findByPk(req.params.id);
      if (!item) return res.status(404).json({ error: "Not found" });

      await item.destroy();
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { resourceRouter };
