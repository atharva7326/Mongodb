const fs = require("fs");

const success = JSON.parse(fs.readFileSync("osm_success_cache.json"));
const failed = JSON.parse(fs.readFileSync("osm_failed_cache.json"));

console.log("\n===============================");
console.log(" OSM FIX SUMMARY");
console.log("===============================\n");

console.log("✔ Total successful:", Object.keys(success).length);
console.log("❌ Total failed:", Object.keys(failed).length);

console.log("\n❌ Failed pincodes:\n");
console.log(Object.keys(failed));

console.log("\n✔ Successful pincodes:\n");
console.log(Object.keys(success));
