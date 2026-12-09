const mongoose = require("mongoose");
exports.connect = async () => {
  try {
    // console.log("Dot env:", process.env.Link);
    // console.log("Dot env:", process.env.Link);
    await mongoose.connect(process.env.dbname);
    console.log("Connection is successful");
  } catch (e) {
    console.log("Not able to connect");
  }
};
