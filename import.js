const mongoose = require("mongoose");
const XLSX = require("xlsx");

// === 1: CONNECT TO MONGO ATLAS ===
mongoose.connect("mongodb+srv://ak47:pass321@projectwithmongodb.ac8lplr.mongodb.net/testDb")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("Connection error:", err));

// === 2: SIMPLE DYNAMIC SCHEMA ===
const excelSchema = new mongoose.Schema({}, { strict: false });
const ExcelModel = mongoose.model("exceldatas", excelSchema);

// === 3: READ EXCEL (FILE MUST BE IN SAME FOLDER) ===
const workbook = XLSX.readFile("data.xlsx");
const sheet = workbook.SheetNames[0];
const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheet], { defval: "" });

console.log("Rows found in Excel:", rows.length);

// === 4: INSERT INTO MONGODB ===
(async () => {
  try {
    await ExcelModel.deleteMany({});   // remove old data (optional)
    await ExcelModel.insertMany(rows); // insert all rows
    console.log("Excel data imported into MongoDB successfully!");
    process.exit();
  } catch (err) {
    console.log("Import error:", err);
    process.exit();
  }
})();
