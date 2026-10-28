function errorHandler(err, req, res, next) {
  // malformed JSON body
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON body" });

  // must come before ValidationError: UniqueConstraintError extends it
  if (err.name === "SequelizeUniqueConstraintError")
    return res.status(409).json({ error: "Already exists" });

  // missing required field, bad ENUM value, etc.
  if (err.name === "SequelizeValidationError")
    return res.status(400).json({
      error: "Validation failed",
      details: err.errors.map((e) => ({ field: e.path, message: e.message })),
    });

  // deleting a parent that still has children, or a bad foreign key
  if (err.name === "SequelizeForeignKeyConstraintError")
    return res.status(409).json({ error: "Conflicts with related data" });

  console.error(err.stack);
  console.error("SQL:", err.sql);
  console.error("DB:", err.parent?.sqlMessage);
  res.status(500).json({ error: "Internal Server Error" });
}

module.exports = { errorHandler };
