#!/bin/sh
# Proof toolchain only. Keep Bun 1.4.4 out of the project's PATH and lockfile.
# Usage: sh scripts/install-b2r.sh NEW_DIRECTORY
set -eu
umask 077
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)
    platform=linux-x64
    bun_sha=93ca5a2abe45f3bcac6dd55baff8bb06c4ac824b70f89650b54e5c8b80dbef18 ;;
  Darwin-arm64)
    platform=darwin-aarch64
    bun_sha=be5f17d636d699b2eaa2c1a8ac802c87f0815ccb5fe26cbe63d2395354ae5d0d ;;
  *) echo 'Expected Linux x86_64 or macOS arm64' >&2; exit 1 ;;
esac
test "$#" = 1
mkdir -- "$1"
cd -P -- "$1"
fetch() {
  curl -qfsSL --proto '=https' --retry 3 --max-time 300 -o archive "$1"
  printf '%s  archive\n' "$2" | shasum -a 256 -c -
}

fetch "https://registry.npmjs.org/@oven/bun-$platform/-/bun-$platform-1.4.4.tgz" "$bun_sha"
tar -xzf archive --strip-components=2 package/bin/bun
fetch https://registry.npmjs.org/bend2rattle/-/bend2rattle-0.5.0.tgz \
  ffa030a573ee3ae4360364c39962ff60f2a3208b8fb6f5161903676a1020349c
tar -xzf archive
rm archive
test "$(./bun --version)" = 1.4.4

# b2r's compiler and AnTT source locks are part of the verified tarball.
# Ignore local overrides so setup and the checker resolve the same files.
cat > launcher <<'SH'
#!/bin/sh
set -eu
root=$(CDPATH='' cd -P -- "$(dirname -- "$0")" && pwd)
unset ANTT ANTT_HOME RATTLE RATTLE_ROOT
exec "$root/bun" --no-env-file --no-install "$root/package/src/cli.ts" "$@"
SH
chmod 700 launcher
test "$(./launcher --version)" = 0.5.0
# AnTT's checked-in rust-toolchain.toml selects its own nightly. A caller's
# Wasm toolchain would override it on a cold build but not on a cache hit.
(unset RUSTUP_TOOLCHAIN; ./launcher setup --antt)
mv launcher b2r
printf 'Installed %s/b2r\n' "$PWD"
