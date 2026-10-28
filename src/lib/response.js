const { withQuery } = require("./links");

function buildResponse(
  req,
  { url, rows, count, page, limit, filters, serialize },
) {
  const pages = Math.max(Math.ceil(count / limit), 1);
  const link = (p) => ({
    href: withQuery(url, { ...filters, limit, page: p }),
  });

  return {
    items: rows.map((r) => serialize(r, req)),
    page,
    limit,
    total: count,
    pages,
    _links: {
      self: link(page),
      first: link(1),
      last: link(pages),
      ...(page > 1 && { prev: link(page - 1) }),
      ...(page < pages && { next: link(page + 1) }),
    },
  };
}

module.exports = { buildResponse };
