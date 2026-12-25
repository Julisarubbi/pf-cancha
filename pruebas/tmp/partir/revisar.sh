# revisar.sh <patrón de archivos>: sintaxis y nombres sin definir o de más
cd /home/claude/pf-cancha; for f in $1; do cp $f /tmp/v15/x.mjs && node --check /tmp/v15/x.mjs 2>&1 | head -3 || echo "MAL $f"; done
rm -rf /tmp/lint/src && mkdir /tmp/lint/src && cp $1 /tmp/lint/src/ && cd /tmp/lint && npx eslint src -f json 2>/dev/null | python3 -c "
import json,sys
n=0
for f in json.load(sys.stdin):
    for m in f['messages']:
        n+=1; print(f['filePath'].split('/')[-1], m['line'], m['ruleId'], m['message'][:90])
print('avisos:',n)
"
