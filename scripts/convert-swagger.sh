#!/usr/bin/env bash
set -euo pipefail

INPUT="${1:-specs/legacy-swagger-2.0.yaml}"
OUTPUT="${2:-specs/openapi.yaml}"

echo "Converting $INPUT -> $OUTPUT ..."
npx --yes swagger2openapi "$INPUT" -o "$OUTPUT" --patch --warnOnly
echo "Done. Review any warnings above before committing $OUTPUT."