import dotenv from "dotenv";

dotenv.config();

export default {
  db: {
    filename: process.env.DB_FILENAME || "database.sqlite",
  },
  port: parseInt(process.env.PORT || "3000", 10),
  listPerPage: parseInt(process.env.LIST_PER_PAGE || "50", 10),
};
