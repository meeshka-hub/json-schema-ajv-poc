function injectEnumsAuto(schema, enumGroups) {
  if (!schema || typeof schema !== "object") return;

  if (schema.type === "string" && schema._propertyName) {
    const values = enumGroups[schema._propertyName];
    if (values && values.length > 0) schema.enum = values;
  }

  if (schema.properties) {
    for (const [key, subschema] of Object.entries(schema.properties)) {
      subschema._propertyName = key;
      injectEnumsAuto(subschema, enumGroups);
    }
  }

  ["allOf", "anyOf", "oneOf"].forEach(keyword => {
    if (Array.isArray(schema[keyword])) {
      schema[keyword].forEach(sub => {
        if (!sub._propertyName) sub._propertyName = schema._propertyName;
        injectEnumsAuto(sub, enumGroups);
      });
    }
  });
}

module.exports = { injectEnumsAuto };

