#!/usr/bin/env bash
# npm may accept the publish minutes before latest changes. Query metadata
# only: an early request for the tarball can cache a 404 for another five minutes.
set -euo pipefail
version="${1:?expected the published version}"
latest=''
for ((attempt=1; attempt<=31; attempt++)); do
  if latest=$(npm view socialcalc@latest version --prefer-online \
    --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=10000); then
    if [[ "$latest" == "$version" ]]; then
      echo "Registry shows socialcalc@$version on attempt $attempt."
      # Never retry an install or a failed behavior check as propagation.
      exec node scripts/verify-registry-smoke.mjs "$version"
    fi
  else
    latest='metadata unavailable'
  fi
  echo "Waiting for socialcalc@$version (latest: ${latest:-none}, attempt $attempt/31)."
  if ((attempt < 31)); then sleep 30; fi
done
echo "::error::npm accepted socialcalc@$version but latest has not been verified. Do not republish. Check npm metadata, then run node scripts/verify-registry-smoke.mjs $version."
exit 1
