// Rule shape: { type, required, maxLength, min, max, values }
// types: "string" | "int" | "decimal" | "enum"

const isMissing = (v) => v === undefined || v === null || v === "";

function validateBody(body, schema, { partial = false } = {}) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return [{ field: "body", message: "Body must be a JSON object" }];
  }

  for (const [field, rule] of Object.entries(schema)) {
    const v = body[field];

    if (isMissing(v)) {
      if (rule.required && !partial) add(field, "is required");
      continue;
    }

    switch (rule.type) {
      case "string": {
        if (typeof v !== "string") {
          add(field, "must be a string");
          break;
        }
        if (!v.trim()) add(field, "must not be blank");
        if (v.length > (rule.maxLength ?? 255))
          add(field, `must be at most ${rule.maxLength ?? 255} characters`);
        break;
      }
      case "int": {
        const n = typeof v === "string" && /^-?\d+$/.test(v) ? Number(v) : v;
        if (!Number.isInteger(n)) {
          add(field, "must be an integer");
          break;
        }
        if (rule.min !== undefined && n < rule.min)
          add(field, `must be >= ${rule.min}`);
        if (rule.max !== undefined && n > rule.max)
          add(field, `must be <= ${rule.max}`);
        break;
      }
      case "decimal": {
        const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
        if (typeof n !== "number" || !Number.isFinite(n)) {
          add(field, "must be a number");
          break;
        }
        if (Math.round(n * 100) / 100 !== n)
          add(field, "must have at most 2 decimal places");
        if (rule.min !== undefined && n < rule.min)
          add(field, `must be >= ${rule.min}`);
        if (rule.max !== undefined && n > rule.max)
          add(field, `must be <= ${rule.max}`);
        break;
      }
      case "enum": {
        if (!rule.values.includes(v))
          add(field, `must be one of: ${rule.values.join(", ")}`);
        break;
      }
    }
  }

  return errors;
}

module.exports = { validateBody };
