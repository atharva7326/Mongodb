const mongoose = require("mongoose");
const axios = require("axios");
const fs = require("fs");

// 1. Connect to MongoDB
mongoose.connect("mongodb+srv://ak47:pass321@projectwithmongodb.ac8lplr.mongodb.net/testDb")
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.log("Error:", err));

const excelSchema = new mongoose.Schema({}, { strict: false });
const ExcelModel = mongoose.model("exceldatas", excelSchema);

// 2. Google API Key
const API_KEY = "AIzaSyA-Cbc6NYSKPmU_3aveSxC7YpQmau-8geA";

// Caches (to avoid calling Google again for same pincode)
let successCache = {};
let failedCache = {};

async function getLatLongFromGoogle(pincode) {
    if (successCache[pincode]) return successCache[pincode];
    if (failedCache[pincode]) return null;

    try {
        console.log(`🌐 Calling Google API for pincode: ${pincode}`);

        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${pincode}+India&region=in&key=${API_KEY}`;
        const response = await axios.get(url);

        if (response.data.status === "OK") {
            const location = response.data.results[0].geometry.location;

            successCache[pincode] = {
                latitude: location.lat,
                longitude: location.lng
            };

            return successCache[pincode];
        }

        failedCache[pincode] = true;
        return null;

    } catch (error) {
        console.error("❌ Google API error:", error.message);
        failedCache[pincode] = true;
        return null;
    }
}

async function updateMissingCoordinates() {
    console.log("🔎 Finding missing coordinates...");

    const docs = await ExcelModel.find({
        $or: [
            { latitude: "NA" }, { longitude: "NA" },
            { latitude: "" }, { longitude: "" },
            { latitude: null }, { longitude: null }
        ]
    }).lean();

    console.log(`🟡 Total missing docs: ${docs.length}`);

    let fixedCount = 0;

    for (let doc of docs) {
        const pincode = doc.pincode;

        if (!pincode) continue;

        const coords = await getLatLongFromGoogle(pincode);

        if (coords) {
            await ExcelModel.updateOne(
                { _id: doc._id },
                {
                    $set: {
                        latitude: coords.latitude,
                        longitude: coords.longitude
                    }
                }
            );

            fixedCount++;

            console.log(`✔ Updated ${doc._id} → ${coords.latitude}, ${coords.longitude}`);
        } else {
            console.log(`❌ No Google data for pincode ${pincode}`);
        }

        // prevent Google rate limit
        await new Promise(res => setTimeout(res, 200));
    }

    console.log(`\n🎉 DONE! Total updated = ${fixedCount}`);

    // Save logs
    fs.writeFileSync("google_success_cache.json", JSON.stringify(successCache, null, 2));
    fs.writeFileSync("google_failed_cache.json", JSON.stringify(failedCache, null, 2));

    console.log("📝 Cache saved.");

    process.exit();
}

updateMissingCoordinates();
