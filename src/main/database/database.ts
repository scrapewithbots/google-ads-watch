import { Sequelize } from "sequelize";
import { app } from "electron";

export default new Sequelize({
    dialect: "sqlite",
    storage: app.getPath("appData") + "/" + app.getName() + "/gab_db.sqlite",
    logging: false,
});