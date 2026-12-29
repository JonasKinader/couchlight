#!/bin/bash
# Packt den Ordner app zu dist/Couchlight.wgt. Danach noch mit dem eigenen Zertifikat signieren (siehe README).
set -e
cd "$(dirname "$0")/../app"
mkdir -p ../dist
rm -f ../dist/Couchlight.wgt
zip -qrX ../dist/Couchlight.wgt . -x '.DS_Store' '*/.DS_Store'
echo "Fertig: dist/Couchlight.wgt (noch nicht signiert)"
