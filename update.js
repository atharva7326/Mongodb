const mongoose = require("mongoose");

mongoose.connect("mongodb+srv://ak47:pass321@projectwithmongodb.ac8lplr.mongodb.net/testDb")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("Error connecting:", err));

const excelSchema = new mongoose.Schema({}, { strict: false });
const ExcelModel = mongoose.model("exceldatas", excelSchema);

async function fixAllCoordinates() {
  console.log("🔍 Fetching all documents...");
  const docs = await ExcelModel.find().lean();
  console.log("📌 Total docs:", docs.length);

  const pincodeMap = {};

  for (const doc of docs) {
    if (
      doc.pincode &&
      doc.latitude &&
      doc.longitude &&
      doc.latitude !== "NA" &&
      doc.longitude !== "NA" &&
      doc.latitude !== "" &&
      doc.longitude !== ""
    ) {
      pincodeMap[doc.pincode] = {
        latitude: doc.latitude,
        longitude: doc.longitude
      };
    }
  }

  console.log("🌍 Pincodes with valid coordinates:", Object.keys(pincodeMap).length);

  let updatedCount = 0;

  for (const doc of docs) {
    const missingLatLon =
      !doc.latitude ||
      !doc.longitude ||
      doc.latitude === "NA" ||
      doc.longitude === "NA" ||
      doc.latitude === "" ||
      doc.longitude === "";

    if (missingLatLon && pincodeMap[doc.pincode]) {
      await ExcelModel.updateOne(
        { _id: doc._id },
        {
          $set: {
            latitude: pincodeMap[doc.pincode].latitude,
            longitude: pincodeMap[doc.pincode].longitude
          }
        }
      );

      updatedCount++;
      console.log(
        `✔ Updated ${doc._id} (pincode ${doc.pincode}) → ${pincodeMap[doc.pincode].latitude}, ${pincodeMap[doc.pincode].longitude}`
      );
    }
  }

  console.log("\n🎉 DONE!");
  console.log(`🔧 Total fixed: ${updatedCount}`);
  process.exit();
}

fixAllCoordinates();
