const mongoose = require("mongoose");
const axios = require("axios");
const fs = require("fs");


mongoose.connect(
  "mongodb+srv://ak47:pass321@projectwithmongodb.ac8lplr.mongodb.net/testDb"
).then(() => console.log("✅ MongoDB connected"))
 .catch(err => console.log("❌ MongoDB Error:", err));

const excelSchema = new mongoose.Schema({}, { strict: false });
const ExcelModel = mongoose.model("exceldatas", excelSchema);


let successCache = {};
let failedCache = {};

if (fs.existsSync("osm_success_cache.json")) {
  successCache = JSON.parse(fs.readFileSync("osm_success_cache.json"));
}

if (fs.existsSync("osm_failed_cache.json")) {
  failedCache = JSON.parse(fs.readFileSync("osm_failed_cache.json"));
}

console.log("🔄 Loaded cache files");



async function getLatLongFromOSM(pincode) {
  if (successCache[pincode]) return successCache[pincode];
  if (failedCache[pincode]) return null;

  try {
    console.log(`🌍 Calling OSM API for pincode: ${pincode}`);

    const url = `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json`;

    const response = await axios.get(url, {
      headers: { "User-Agent": "Mozilla/5.0" } 
    });

    if (response.data.length > 0) {
      let lat = response.data[0].lat;
      let lon = response.data[0].lon;

      successCache[pincode] = { latitude: lat, longitude: lon };
      return { latitude: lat, longitude: lon };
    }

    failedCache[pincode] = true;
    return null;

  } catch (err) {
    console.log("❌ OSM Error:", err.message);
    failedCache[pincode] = true;
    return null;
  }
}



async function fixMissingCoordinates() {
  console.log("🔎 Fetching documents with NA / null coordinates...");

  const docs = await ExcelModel.find({
    $or: [
      { latitude: "NA" }, { longitude: "NA" },
      { latitude: "" }, { longitude: "" },
      { latitude: null }, { longitude: null },
    ]
  });

  console.log(`📌 Total documents to fix = ${docs.length}`);

  let updated = 0;

  for (let doc of docs) {
    const pincode = doc.pincode;
    if (!pincode) continue;

    const coords = await getLatLongFromOSM(pincode);

    if (coords) {
      await ExcelModel.updateOne(
        { _id: doc._id },
        { $set: { latitude: coords.latitude, longitude: coords.longitude } }
      );

      console.log(`✔ Updated ${doc._id} (${pincode}) → ${coords.latitude}, ${coords.longitude}`);
      updated++;
    } else {
      console.log(`❌ No OSM data for pincode ${pincode}`);
    }

    
    await new Promise(res => setTimeout(res, 1200));
  }

  console.log(`\n🎉 DONE! Total updated = ${updated}`);

 
  fs.writeFileSync("osm_success_cache.json", JSON.stringify(successCache, null, 2));
  fs.writeFileSync("osm_failed_cache.json", JSON.stringify(failedCache, null, 2));

  console.log("💾 Cache saved.");

  process.exit();
}

fixMissingCoordinates();
