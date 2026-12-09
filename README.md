# SecondPart API

A RESTful API for a used car parts catalog, built with Node.js, Express and Sequelize (MySQL).

Data is organized as a strict hierarchy:

```
Manufacturer -> Model -> Generation -> Car (modification) -> Part
```

Responses are JSON and include hypermedia links (`_links`) so clients can navigate the API from the root without hard-coding URLs.

## Tech stack

- Node.js + Express
- Sequelize ORM
- MySQL
- dotenv

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
DB_NAME=carparts
DB_USER=root
DB_PASS=secret
DB_HOST=localhost
DB_PORT=3306
PORT=3000
# Optional: overrides the base URL used in generated links
# API_URL=https://example.com/api
```

### 3. Create the database tables

The app does **not** call `sequelize.sync()`, so the schema must exist beforehand.

### 4. Run

```bash
node server.js
```

## Project structure

```
config/
  database.js          Sequelize connection (reads .env)
lib/
  links.js             URL builders and link helpers
  paging.js            page / limit parsing
  response.js          paginated response envelope with _links
middleware/
  chainCheck.js        validates the parent chain in nested URLs (404 if broken)
  errorHandler.js      maps errors to HTTP status codes
models/
  index.js             Sequelize models and associations
routes/
  index.js             mounts all routers, API root
  resourceRouter.js    generic CRUD router factory
  manufacturers.js, models.js, generations.js, cars.js, parts.js
                       per-entity configuration for resourceRouter
  catalog.js           read-only search across the full hierarchy
serializers/
  index.js             response shape + _links for each entity
server.js              app setup and startup
```

### How it works

Each entity route file is only a configuration passed to `resourceRouter`:

```js
module.exports = resourceRouter({
  Child: Car,                       // Sequelize model
  parent: { model: Generation, param: "generationId", fk: "fk_Generation", label: "Generation" },
  nameField: "modification_name",   // column searched by ?name=
  serialize: serializeCar,          // response shape + links
  writableFields: [ ... ],          // columns a client may set
});
```

The factory provides list, get one, create, replace, update and delete, with paging, name filtering and parent checks. Adding a new entity means: a table, a Sequelize model, a serializer, a route config file and a mount line in `routes/index.js`.

## Endpoints

### Collections

Every resource is reachable on a flat URL and (for reads) on a nested URL.

| Resource      | Flat                 | Nested (read-only)                                              |
| ------------- | -------------------- | --------------------------------------------------------------- |
| Manufacturers | `/api/manufacturers` |                                                                 |
| Models        | `/api/models`        | `/api/manufacturers/:manufacturerId/models`                     |
| Generations   | `/api/generations`   | `/api/manufacturers/:m/models/:md/generations`                  |
| Cars          | `/api/cars`          | `/api/manufacturers/:m/models/:md/generations/:g/cars`          |
| Parts         | `/api/parts`         | `/api/manufacturers/:m/models/:md/generations/:g/cars/:c/parts` |

### Methods

| Method | URL               | Description                            | Success          |
| ------ | ----------------- | -------------------------------------- | ---------------- |
| GET    | `/{resource}`     | List with paging and filters           | 200              |
| GET    | `/{resource}/:id` | Get one                                | 200              |
| POST   | `/{resource}`     | Create (flat URL only)                 | 201 + `Location` |
| PUT    | `/{resource}/:id` | Update writable fields (flat URL only) | 200              |
| PATCH  | `/{resource}/:id` | Partial update (flat URL only)         | 200              |
| DELETE | `/{resource}/:id` | Delete (flat URL only)                 | 204              |

Write methods on a nested URL return `405 Method Not Allowed` with `Allow: GET, HEAD`.

### Creating child resources

The parent id is sent in the request body, using the foreign key name:

```http
POST /api/models
Content-Type: application/json

{ "model_name": "Golf", "fk_Manufacturer": 2 }
```

The parent of an existing record cannot be changed.

### Query parameters

| Parameter | Applies to | Description                                                 |
| --------- | ---------- | ----------------------------------------------------------- |
| `page`    | all lists  | Page number (default 1)                                     |
| `limit`   | all lists  | Items per page (default 20, max 100)                        |
| `name`    | all lists  | Partial, case-insensitive match on the entity's name column |

### Catalog

`GET /api/catalog` returns parts together with their full chain (manufacturer, model, generation, car).

| Parameter       | Description                        |
| --------------- | ---------------------------------- |
| `manufacturer`  | Partial match on manufacturer name |
| `model`         | Partial match on model name        |
| `generation`    | Partial match on generation name   |
| `page`, `limit` | Paging                             |

## Status codes

| Code | Meaning                                                          |
| ---- | ---------------------------------------------------------------- |
| 200  | OK (GET, PUT, PATCH)                                             |
| 201  | Created (with `Location` header)                                 |
| 204  | Deleted, no content                                              |
| 400  | Invalid JSON, missing foreign key, validation error, empty PATCH |
| 404  | Resource not found, or a parent in the URL chain does not exist  |
| 405  | Write method used on a nested URL                                |
| 409  | Duplicate entry, or deleting a record that still has children    |
| 500  | Unexpected server error                                          |
