import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import Ajv from 'ajv';

const ajv = new Ajv();
const specPath = path.resolve(process.cwd(), 'specs/openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf-8'));

export function validateSchema(schemaName: string, data: unknown) {
  const schema = spec.components.schemas[schemaName];
  const validate = ajv.compile(schema);
  const valid = validate(data);
  if (!valid) {
    throw new Error(`Contract mismatch for ${schemaName}: ${ajv.errorsText(validate.errors)}`);
  }
}