
import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const PersonalAccessToken = sequelize.define(
  "PersonalAccessToken",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },

    tokenable_type: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    tokenable_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },

    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    token: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },

    abilities: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    last_used_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "tbl_personal_access_tokens",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    underscored: true,
  }
);

export default PersonalAccessToken;
