import { writeFileSync } from "node:fs";
import openapiTS, { astToString } from "openapi-typescript";

const openapiDocument = new URL("../openapi.json", import.meta.url);
const schemaFile = new URL("../src/schema.ts", import.meta.url);

const schema = astToString(await openapiTS(openapiDocument), {
  formatOptions: { removeComments: true },
});

writeFileSync(schemaFile, schema);
