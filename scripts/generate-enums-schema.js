import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as enums from "../common/schema/enums.js"; // import all groups

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dynamically build $defs from all exported enums
const defs = {};
for (const [key, obj] of Object.entries(enums)) {
  defs[key.toLowerCase()] = { type: "string", enum: Object.values(obj) };
}

// Build schema
const schema = {
  $id: "enums.schema.json",
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $defs: defs
};

// Write JSON file
const outPath = path.join(__dirname, "../common/schema/enums.schema.json");
fs.writeFileSync(outPath, JSON.stringify(schema, null, 2));
console.log(`✅ enums.schema.json generated with groups: ${Object.keys(defs).join(", ")}`);
