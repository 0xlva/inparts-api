# Car Parts API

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

The app does **not** call `sequelize.sync()`, so the schema must exist beforehand. A matching schema:

```sql
CREATE TABLE Manufacturer (
  id_Manufacturer INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  added DATE
);

CREATE TABLE Model (
  id_Model INT AUTO_INCREMENT PRIMARY KEY,
  model_name VARCHAR(255) NOT NULL,
  added DATE,
  fk_Manufacturer INT NOT NULL,
  FOREIGN KEY (fk_Manufacturer) REFERENCES Manufacturer(id_Manufacturer)
);

CREATE TABLE Generation (
  id_Generation INT AUTO_INCREMENT PRIMARY KEY,
  generation_name VARCHAR(255) NOT NULL,
  code VARCHAR(255) NOT NULL,
  year_from INT NOT NULL,
  year_to INT,
  fk_Model INT NOT NULL,
  FOREIGN KEY (fk_Model) REFERENCES Model(id_Model)
);

CREATE TABLE Car (
  id_Car INT AUTO_INCREMENT PRIMARY KEY,
  modification_name VARCHAR(255) NOT NULL,
  power_kw INT NOT NULL,
  displacement_cc INT NOT NULL,
  fuel ENUM('Diesel','Petrol') NOT NULL,
  transmission ENUM('automatic','manual') NOT NULL,
  description TEXT,
  car_year INT NOT NULL,
  fk_Generation INT NOT NULL,
  FOREIGN KEY (fk_Generation) REFERENCES Generation(id_Generation)
);

CREATE TABLE Part (
  id_Part INT AUTO_INCREMENT PRIMARY KEY,
  added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  OE_code VARCHAR(255) NOT NULL,
  part_status ENUM('available','sold') DEFAULT 'available',
  description TEXT,
  fk_Car INT NOT NULL,
  FOREIGN KEY (fk_Car) REFERENCES Car(id_Car)
);
```

### 4. Run

```bash
node server.js
```

The API is available at `http://localhost:3000/api`.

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

| Resource | Flat | Nested (read-only) |
|---|---|---|
| Manufacturers | `/api/manufacturers` | |
| Models | `/api/models` | `/api/manufacturers/:manufacturerId/models` |
| Generations | `/api/generations` | `/api/manufacturers/:m/models/:md/generations` |
| Cars | `/api/cars` | `/api/manufacturers/:m/models/:md/generations/:g/cars` |
| Parts | `/api/parts` | `/api/manufacturers/:m/models/:md/generations/:g/cars/:c/parts` |

### Methods

| Method | URL | Description | Success |
|---|---|---|---|
| GET | `/{resource}` | List with paging and filters | 200 |
| GET | `/{resource}/:id` | Get one | 200 |
| POST | `/{resource}` | Create (flat URL only) | 201 + `Location` |
| PUT | `/{resource}/:id` | Update writable fields (flat URL only) | 200 |
| PATCH | `/{resource}/:id` | Partial update (flat URL only) | 200 |
| DELETE | `/{resource}/:id` | Delete (flat URL only) | 204 |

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

| Parameter | Applies to | Description |
|---|---|---|
| `page` | all lists | Page number (default 1) |
| `limit` | all lists | Items per page (default 20, max 100) |
| `name` | all lists | Partial, case-insensitive match on the entity's name column |

### Catalog

`GET /api/catalog` returns parts together with their full chain (manufacturer, model, generation, car).

| Parameter | Description |
|---|---|
| `manufacturer` | Partial match on manufacturer name |
| `model` | Partial match on model name |
| `generation` | Partial match on generation name |
| `page`, `limit` | Paging |

## Response format

List responses:

```json
{
  "items": [ { "id_Model": 7, "model_name": "Golf", "_links": { "self": { "href": "..." } } } ],
  "page": 1,
  "limit": 20,
  "total": 42,
  "pages": 3,
  "_links": {
    "self":  { "href": ".../models?limit=20&page=1" },
    "first": { "href": ".../models?limit=20&page=1" },
    "last":  { "href": ".../models?limit=20&page=3" },
    "next":  { "href": ".../models?limit=20&page=2" }
  }
}
```

`prev` and `next` appear only when such a page exists. Clients should follow links instead of building URLs.

Errors:

```json
{ "error": "Validation failed", "details": [ { "field": "name", "message": "..." } ] }
```

## Status codes

| Code | Meaning |
|---|---|
| 200 | OK (GET, PUT, PATCH) |
| 201 | Created (with `Location` header) |
| 204 | Deleted, no content |
| 400 | Invalid JSON, missing foreign key, validation error, empty PATCH |
| 404 | Resource not found, or a parent in the URL chain does not exist |
| 405 | Write method used on a nested URL |
| 409 | Duplicate entry, or deleting a record that still has children |
| 500 | Unexpected server error |

## REST principles

| Principle | Status |
|---|---|
| Client-server | Yes. The API is independent of any client. |
| Stateless | Yes. No sessions or cookies; paging state is in the query string. |
| Cacheable | Partial. Express sends weak `ETag` headers, but no explicit `Cache-Control` policy is set. |
| Uniform interface | Yes. Resource URLs, standard HTTP methods and status codes, JSON, hypermedia links. |
| Layered system | Compatible (a proxy could sit in front), not demonstrated. |
| Code on demand | Not used (optional). |

## Design decisions

- **Reads on flat and nested URLs, writes on flat URLs only.** Nested URLs describe the hierarchy for navigation; writes use one canonical URL per resource.
- **Parent id from the body on POST.** Keeps creation simple and validates the parent explicitly.
- **No reparenting.** Foreign keys are not writable after creation.
- **Centralized error handling.** Sequelize errors are translated to HTTP codes in one place.
- **Config-driven CRUD.** One generic router instead of five copies of the same handlers.
- **MySQL.** The data is strictly relational and hierarchical, which benefits from foreign keys, `ENUM` and `DECIMAL` for prices.

## Known limitations

- No authentication or authorization; all write endpoints are open.
- Validation is limited to required fields and `ENUM` values (no ranges for years, power or price).
- `price` is a `DECIMAL`, which MySQL drivers return as a string.
- Links follow a HAL-like style but are not strict HAL.
- No automated tests.
- No `Cache-Control` headers.

## Use of LLM

_Describe here which parts of the project were produced with LLM assistance, what was changed afterwards, and how the result was verified._
