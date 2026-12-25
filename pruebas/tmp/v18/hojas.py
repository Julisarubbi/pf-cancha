import sys,glob
from PIL import Image
etq,cols,filas,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
fs=sorted(glob.glob(f'/tmp/v18/s/{etq}-[0-9]*.png')); n=cols*filas
for i in range(0,len(fs),n):
    hoja=Image.new('RGB',(w*cols,h*filas),'white')
    for k,f in enumerate(fs[i:i+n]): hoja.paste(Image.open(f).convert('RGB').resize((w,h)),((k%cols)*w,(k//cols)*h))
    hoja.save(f'/tmp/v18/s/hoja-{etq}-{i//n+1}.jpg',quality=82)
print(len(fs),'fotos',-(-len(fs)//n),'hojas')
