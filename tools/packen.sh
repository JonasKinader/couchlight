#!/bin/bash
# Packt den Ordner app zu dist/TV-Start.wgt. Danach noch mit dem eigenen Zertifikat signieren (siehe README).
set -e
cd "$(dirname "$0")/../app"
mkdir -p ../dist
rm -f ../dist/TV-Start.wgt
zip -qrX ../dist/TV-Start.wgt . -x '.DS_Store' '*/.DS_Store'
echo "Fertig: dist/TV-Start.wgt (noch nicht signiert)"
