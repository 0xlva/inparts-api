// routes/index.js
const express = require("express");
const router = express.Router();
const { checkChain } = require("../middleware/chainCheck");
const { guardWrites } = require("../middleware/auth");

router.use("/auth", require("./auth"));
router.use(guardWrites);

// Manufacturer
router.use("/manufacturers", require("./manufacturers")); // base
router.use(
  "/manufacturers/:manufacturerId/models",
  checkChain,
  require("./models"),
);
router.use(
  "/manufacturers/:manufacturerId/models/:modelId/generations",
  checkChain,
  require("./generations"),
);
router.use(
  "/manufacturers/:manufacturerId/models/:modelId/generations/:generationId/cars",
  checkChain,
  require("./cars"),
);
router.use(
  "/manufacturers/:manufacturerId/models/:modelId/generations/:generationId/cars/:carId/parts",
  checkChain,
  require("./parts"),
);

// Model
router.use("/models", checkChain, require("./models")); // base

// Generation
router.use("/generations", checkChain, require("./generations")); // base

// Cars
router.use("/cars", checkChain, require("./cars")); // base

// Parts
router.use("/parts", checkChain, require("./parts"));

// Catalog
router.use("/catalog", require("./catalog"));

router.get("/", (req, res) => {
  const base = `${req.protocol}://${req.get("host")}`;
  res.json({
    _links: {
      self: { href: `${base}/api` },
      manufacturers: { href: `${base}/api/manufacturers` },
      models: { href: `${base}/api/models` },
      generations: { href: `${base}/api/generations` },
      cars: { href: `${base}/api/cars` },
      parts: { href: `${base}/api/parts` },
    },
  });
});

module.exports = router;
