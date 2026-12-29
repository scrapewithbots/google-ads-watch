import { DataTypes, Model } from "sequelize";
import { IClickStats } from "../../types/types";
import sequelize from "../database";

// Define the model class without public field declarations
class ClickStats extends Model<IClickStats> implements IClickStats {
    // These will be created by Sequelize
    declare campaignId: string;
    declare id: number;
    declare roundNo: number;
    declare website: string;
    declare keyword: string;
    declare clicked: boolean;
    declare proxy: string;
    declare userAgent: string;
    declare screenResolution: string;
    declare isProductAds: boolean;
    declare error: string;
    declare date: Date;

    // timestamps
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

ClickStats.init({
    campaignId: {
        defaultValue: "N/A",
        type: DataTypes.STRING,
        allowNull: false,
    },
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
    },
    roundNo: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    website: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    keyword: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    clicked: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
    },
    proxy: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    userAgent: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    screenResolution: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    isProductAds: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
    },
    error: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    date: {
        type: DataTypes.DATE,
        allowNull: false,
    }
}, {
    timestamps: true,
    sequelize: sequelize,
    paranoid: true
})

export default ClickStats;
