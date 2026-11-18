const express = require("express");
const { Op } = require("sequelize");
const { getPaging } = require("../lib/paging");
const { buildResponse } = require("../lib/response");
const { here } = require("../lib/links");
const { validateBody } = require("../lib/validate");

function resourceRouter({
  Child,
  parent = null, // { model, param, fk, label }
  nameField, // column used by ?name= filter
  extraFilters = [], // extra exact-match query filters
  writableFields = [], // fields accepted from the body
  schema = {}, // validation rules, see lib/validate.js
  crossValidate = null, // (body) => [{ field, message }] for multi-field rules
  writeRoles = ["admin"], // roles allowed to POST / PUT / PATCH / DELETE
  ownerField = null, // e.g. "fk_User": non-admins may only touch their own rows
  serialize,
}) {
  const router = express.Router({ mergeParams: true });
  const pk = Child.primaryKeyAttribute;

  const pick = (body = {}) =>
    Object.fromEntries(
      writableFields.filter((f) => f in body).map((f) => [f, body[f]]),
    );

  const scopedWhere = (req) => {
    const where = { [pk]: req.params.id };
    if (parent && req.params[parent.param])
      where[parent.fk] = req.params[parent.param];
    return where;
  };

  // role check: runs after the token has been verified (req.user is set)
  const canWrite = (req, res, next) =>
    writeRoles.includes(req.user?.role)
      ? next()
      : res.status(403).json({ error: "Forbidden" });

  // admins may touch anything; other roles only rows they own
  const ownsItem = (req, item) =>
    !ownerField ||
    req.user.role === "admin" ||
    item[ownerField] === Number(req.user.id);

  const notOwner = (res) =>
    res.status(403).json({ error: "You can only modify your own listings" });

  // validates req.body for POST; responds 400 with the same shape as errorHandler
  const validateCreate = (req, res, next) => {
    // nested URL: the parent id comes from the path and wins over the body
    if (
      parent &&
      req.params[parent.param] &&
      req.body &&
      typeof req.body === "object" &&
      !Array.isArray(req.body)
    )
      req.body = { ...req.body, [parent.fk]: req.params[parent.param] };

    const body = req.body;
    const errors = validateBody(body, schema);

    if (parent && !errors.some((e) => e.field === "body")) {
      const fkVal = body[parent.fk];
      if (fkVal === undefined || fkVal === null || fkVal === "") {
        errors.push({ field: parent.fk, message: "is required" });
      } else if (!Number.isInteger(Number(fkVal)) || Number(fkVal) < 1) {
        errors.push({
          field: parent.fk,
          message: "must be a positive integer",
        });
      }
    }

    if (crossValidate && errors.length === 0)
      errors.push(...crossValidate(body));

    if (errors.length)
      return res
        .status(400)
        .json({ error: "Validation failed", details: errors });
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
      const item = await Child.findOne({ where: scopedWhere(req) });
      if (!item) return res.status(404).json({ error: "Not found" });
      res.json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // POST
  router.post("/", canWrite, validateCreate, async (req, res, next) => {
    try {
      const parentId = parent ? req.body[parent.fk] : undefined;
      if (parent && !(await parent.model.findByPk(parentId)))
        return res
          .status(400)
          .json({ error: `${parent.label} does not exist` });

      const data = pick(req.body);
      if (parent) data[parent.fk] = parentId;
      // the owner always comes from the token, never from the body
      if (ownerField) data[ownerField] = Number(req.user.id);

      const item = await Child.create(data);
      res
        .status(201)
        .location(`${here(req)}/${item[pk]}`)
        .json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // PUT
  router.put("/:id", canWrite, async (req, res, next) => {
    try {
      const item = await Child.findOne({ where: scopedWhere(req) });
      if (!item) return res.status(404).json({ error: "Not found" });
      if (!ownsItem(req, item)) return notOwner(res);

      await item.update(pick(req.body));
      res.json(serialize(item, req));
    } catch (err) {
      next(err);
    }
  });

  // PATCH
  router.patch("/:id", canWrite, async (req, res, next) => {
    try {
      const item = await Child.findOne({ where: scopedWhere(req) });
      if (!item) return res.status(404).json({ error: "Not found" });
      if (!ownsItem(req, item)) return notOwner(res);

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
  router.delete("/:id", canWrite, async (req, res, next) => {
    try {
      const item = await Child.findOne({ where: scopedWhere(req) });
      if (!item) return res.status(404).json({ error: "Not found" });
      if (!ownsItem(req, item)) return notOwner(res);

      await item.destroy();
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { resourceRouter };
