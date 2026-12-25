# Saca de los imports los nombres que ESLint dice que no se usan.  uso: sin-imports-de-mas.py js/archivo.js nombre nombre…
import re,sys
f=sys.argv[1]; nombres=sys.argv[2:]; t=open(f,encoding='utf-8',newline='').read(); L=t.split('\n')
for n in nombres:
    hecho=False
    for i,l in enumerate(L):
        if not l.startswith('import '): continue
        if re.match(r"import \* as "+re.escape(n)+r" from ",l): L[i]=None; hecho=True; break
        m=re.match(r"import \{ (.*) \} from (.*);$",l)
        if m and n in [x.strip() for x in m.group(1).split(',')]:
            q=[x.strip() for x in m.group(1).split(',') if x.strip()!=n]
            L[i]=f"import {{ {', '.join(q)} }} from {m.group(2)};" if q else None; hecho=True; break
    assert hecho,(f,n)
    L=[l for l in L if l is not None]
open(f,'w',encoding='utf-8',newline='').write('\n'.join(L))
