#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

echo "Checking backend JavaScript syntax..."

for service in api-gateway user-service monitoring-service
do
    while IFS= read -r -d '' file
    do
        node --check "$file"
    done < <(
        find "$service" \
            -path '*/node_modules' -prune -o \
            -name '*.js' -type f -print0
    )
done

echo "Backend syntax checks passed."

echo "Building React frontend..."
cd frontend
npm ci
npm run build
cd ..

echo "All build validation checks passed."
