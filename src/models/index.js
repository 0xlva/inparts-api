const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

const Manufacturer = sequelize.define(
  "Manufacturer",
  {
    id_Manufacturer: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: { type: DataTypes.STRING, allowNull: false },
    added: {
      type: DataTypes.DATE,
      get() {
        const rawValue = this.getDataValue("added");
        return rawValue ? rawValue.toISOString().split("T")[0] : null;
      },
    },
  },
  { tableName: "Manufacturer", timestamps: false },
);

const Model = sequelize.define(
  "Model",
  {
    id_Model: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    model_name: { type: DataTypes.STRING, allowNull: false },
    added: {
      type: DataTypes.DATE,
      get() {
        const rawValue = this.getDataValue("added");
        return rawValue ? rawValue.toISOString().split("T")[0] : null;
      },
    },
    fk_Manufacturer: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "Model", timestamps: false },
);

const Generation = sequelize.define(
  "Generation",
  {
    id_Generation: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    generation_name: { type: DataTypes.STRING, allowNull: false },
    code: { type: DataTypes.STRING, allowNull: false },
    year_from: { type: DataTypes.INTEGER, allowNull: false },
    year_to: { type: DataTypes.INTEGER },
    fk_Model: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "Generation", timestamps: false },
);

const Car = sequelize.define(
  "Car",
  {
    id_Car: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    modification_name: { type: DataTypes.STRING, allowNull: false },
    power_kw: { type: DataTypes.INTEGER, allowNull: false },
    displacement_cc: { type: DataTypes.INTEGER, allowNull: false },
    fuel: { type: DataTypes.ENUM("Diesel", "Petrol"), allowNull: false },
    transmission: {
      type: DataTypes.ENUM("automatic", "manual"),
      allowNull: false,
    },
    description: { type: DataTypes.TEXT },
    car_year: { type: DataTypes.INTEGER, allowNull: false },
    fk_Generation: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "Car", timestamps: false },
);

const Part = sequelize.define(
  "Part",
  {
    id_Part: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    added_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    name: { type: DataTypes.STRING, allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    OE_code: { type: DataTypes.STRING, allowNull: false },
    part_status: {
      type: DataTypes.ENUM("available", "sold"),
      defaultValue: "available",
    },
    description: { type: DataTypes.TEXT },
    fk_Car: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "Part", timestamps: false },
);

Manufacturer.hasMany(Model, { foreignKey: "fk_Manufacturer" });
Model.belongsTo(Manufacturer, { foreignKey: "fk_Manufacturer" });

Model.hasMany(Generation, { foreignKey: "fk_Model" });
Generation.belongsTo(Model, { foreignKey: "fk_Model" });

Generation.hasMany(Car, { foreignKey: "fk_Generation" });
Car.belongsTo(Generation, { foreignKey: "fk_Generation" });

Car.hasMany(Part, { foreignKey: "fk_Car" });
Part.belongsTo(Car, { foreignKey: "fk_Car" });

module.exports = {
  sequelize,
  Manufacturer,
  Model,
  Generation,
  Car,
  Part,
};
