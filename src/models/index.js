const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");
const {
  FUEL,
  TRANSMISSION,
  PART_STATUS,
  ROLE_ID,
  toCode,
  toName,
} = require("../lib/enums");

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
  { tableName: "manufacturer", timestamps: false },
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
  { tableName: "model", timestamps: false },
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
  { tableName: "generation", timestamps: false },
);

const Car = sequelize.define(
  "Car",
  {
    id_Car: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    modification_name: { type: DataTypes.STRING, allowNull: false },
    power_kw: { type: DataTypes.INTEGER, allowNull: false },
    displacement_cc: { type: DataTypes.INTEGER, allowNull: false },
    fuel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      get() {
        return toName(FUEL, this.getDataValue("fuel"));
      },
      set(v) {
        this.setDataValue("fuel", toCode(FUEL, v));
      },
    },
    transmission: {
      type: DataTypes.INTEGER,
      allowNull: false,
      get() {
        return toName(TRANSMISSION, this.getDataValue("transmission"));
      },
      set(v) {
        this.setDataValue("transmission", toCode(TRANSMISSION, v));
      },
    },
    description: { type: DataTypes.TEXT },
    car_year: { type: DataTypes.INTEGER, allowNull: false },
    fk_Generation: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "car", timestamps: false },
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
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: PART_STATUS.available,
      get() {
        return toName(PART_STATUS, this.getDataValue("part_status"));
      },
      set(v) {
        this.setDataValue("part_status", toCode(PART_STATUS, v));
      },
    },
    description: { type: DataTypes.TEXT },
    fk_Car: { type: DataTypes.INTEGER, allowNull: false },
    fk_User: { type: DataTypes.INTEGER },
  },
  { tableName: "part", timestamps: false },
);

const User = sequelize.define(
  "User",
  {
    id_User: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    role_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      get() {
        return toName(ROLE_ID, this.getDataValue("role_id"));
      },
      set(v) {
        this.setDataValue("role_id", toCode(ROLE_ID, v));
      },
    },
    phone: { type: DataTypes.STRING, allowNull: true },
  },
  { tableName: "users", timestamps: false },
);

const RefreshToken = sequelize.define(
  "RefreshToken",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    fk_User: { type: DataTypes.INTEGER, allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: "refresh_tokens", timestamps: false },
);

Manufacturer.hasMany(Model, { foreignKey: "fk_Manufacturer" });
Model.belongsTo(Manufacturer, { foreignKey: "fk_Manufacturer" });

Model.hasMany(Generation, { foreignKey: "fk_Model" });
Generation.belongsTo(Model, { foreignKey: "fk_Model" });

Generation.hasMany(Car, { foreignKey: "fk_Generation" });
Car.belongsTo(Generation, { foreignKey: "fk_Generation" });

Car.hasMany(Part, { foreignKey: "fk_Car" });
Part.belongsTo(Car, { foreignKey: "fk_Car" });

User.hasMany(Part, { foreignKey: "fk_User" });
Part.belongsTo(User, { foreignKey: "fk_User" });

// User.hasMany(RefreshToken, { foreignKey: "fk_User" });
// RefreshToken.belongsTo(User, { foreignKey: "fk_User" });

module.exports = {
  sequelize,
  User,
  Manufacturer,
  Model,
  Generation,
  Car,
  Part,
  RefreshToken,
};
