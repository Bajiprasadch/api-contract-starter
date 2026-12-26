import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import Ajv from 'ajv';

const specPath = path.resolve(process.cwd(), 'specs/openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf-8'));

// Register the root spec so Ajv can resolve internal $ref pointers
const ajv = new Ajv({ allErrors: true, strict: false });
ajv.addSchema(spec, 'openapi.yaml');

/**
 * Validates a response body directly against a named component schema.
 */
export function validateSchema(schemaName: string, data: unknown) {
  const validate = ajv.getSchema(`openapi.yaml#/components/schemas/${schemaName}`);
  if (!validate) {
    throw new Error(`Schema not found in openapi.yaml: ${schemaName}`);
  }
  const valid = validate(data);
  if (!valid) {
    throw new Error(`Contract mismatch for ${schemaName}: ${ajv.errorsText(validate.errors)}`);
  }
}

/**
 * Validates a live API response against the exact path, method, and status code in openapi.yaml.
 */
export function validateResponse(
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  routePath: string,
  statusCode: number,
  data: unknown
) {
  const pathItem = spec.paths?.[routePath];
  if (!pathItem) {
    throw new Error(`Path not documented in openapi.yaml: ${routePath}`);
  }

  const operation = pathItem[method.toLowerCase()];
  if (!operation) {
    throw new Error(`Method ${method.toUpperCase()} not documented for ${routePath}`);
  }

  const responseDef = operation.responses?.[String(statusCode)];
  if (!responseDef) {
    throw new Error(
      `Undocumented status code ${statusCode} for ${method.toUpperCase()} ${routePath}`
    );
  }

  const schema = responseDef.content?.['application/json']?.schema;
  if (!schema) {
    return; // No JSON body schema defined for this status code (e.g., 204 No Content)
  }

  const pointer = `openapi.yaml#/paths/${routePath.replace(/~/g, '~0').replace(/\//g, '~1')}/${method.toLowerCase()}/responses/${statusCode}/content/application~1json/schema`;
  const validate = ajv.getSchema(pointer);
  if (!validate) {
    throw new Error(`Could not compile schema at ${pointer}`);
  }

  const valid = validate(data);
  if (!valid) {
    throw new Error(
      `Contract mismatch for ${method.toUpperCase()} ${routePath} [${statusCode}]: ${ajv.errorsText(validate.errors)}`
    );
  }
}