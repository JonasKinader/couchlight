#!/bin/bash
# Packt den Ordner app zu dist/Homelight.wgt. Danach noch mit dem eigenen Zertifikat signieren (siehe README).
set -e
cd "$(dirname "$0")/../app"
mkdir -p ../dist
rm -f ../dist/Homelight.wgt
zip -qrX ../dist/Homelight.wgt . -x '.DS_Store' '*/.DS_Store'
echo "Fertig: dist/Homelight.wgt (noch nicht signiert)"
