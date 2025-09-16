import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { COLORS, STATUSES } from "./common/schema/enums.js";
import { injectEnumsAuto } from "./helpers/injectEnums.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Load schemas ---
const commonSchema = JSON.parse(fs.readFileSync(path.join(__dirname, "common/schema/common.schema.json")));
const baseSchema = JSON.parse(fs.readFileSync(path.join(__dirname, "common/schema/base.schema.json")));
const carrierSchema = JSON.parse(fs.readFileSync(path.join(__dirname, "carrier1/schema/carrier.schema.json")));

// --- Clone schemas for independent enum injection ---
const baseSchemaClone = JSON.parse(JSON.stringify(baseSchema));
const carrierSchemaClone = JSON.parse(JSON.stringify(carrierSchema));

// --- Inject enums dynamically ---
// Base schema: only base enums
injectEnumsAuto(baseSchemaClone, {
  sampleEnums: Object.values(COLORS),
  statusEnums: Object.values(STATUSES)
});

// Carrier schema: base + carrier-specific enums
injectEnumsAuto(carrierSchemaClone, {
  sampleEnums: [...Object.values(COLORS), "yellow", "purple"],
  statusEnums: Object.values(STATUSES)
});

// --- Initialize AJV ---
const ajvBase = new Ajv2020({ allErrors: true, strict: false });
const ajvCarrier = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajvBase);
addFormats(ajvCarrier);

// --- Register all schemas so $ref resolves ---
[commonSchema, baseSchemaClone, carrierSchemaClone].forEach(schema => {
  ajvBase.addSchema(schema, schema.$id);
  ajvCarrier.addSchema(schema, schema.$id);
});

// --- Compile validators ---
const validateBase = ajvBase.getSchema(baseSchemaClone.$id);
const validateCarrier = ajvCarrier.getSchema(carrierSchemaClone.$id);

// --- Test payloads ---
const baseValid = { id: "1", sampleEnums: "red", nested: { statusEnums: "active" } };
const baseInvalid = { id: "1", sampleEnums: "yellow", nested: { statusEnums: "active" } };

const carrierValid = { id: "2", sampleEnums: "yellow", nested: { statusEnums: "active" }, carrierCode: "SKY", fleetSize: 42 };
const carrierInvalid = { id: "2", sampleEnums: "pink", nested: { statusEnums: "inactive" }, carrierCode: "OCN" };

// --- Validate ---
console.log("Base Valid:", validateBase(baseValid));       // ✅ true
console.log("Base Invalid:", validateBase(baseInvalid));   // ❌ false

console.log("Carrier Valid:", validateCarrier(carrierValid));   // ✅ true
console.log("Carrier Invalid:", validateCarrier(carrierInvalid)); // ❌ false
console.log("Carrier Errors:", validateCarrier.errors);


// Need to either completely use a new field CarrierFieldName with it's own enums
// Need need to add all RC2 enums to the pool of accepted enums