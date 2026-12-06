from PIL import Image, ImageDraw, ImageFilter, ImageFont
import sys
out=sys.argv[1]
types=[('standard','Standard'),('student','Student'),('senior','Senior 60+')]
W,H=1013,641; pad=70; gap=60; top=40
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26)
SW=pad*2+W*2+gap; SH=top+len(types)*(H+124)+10
sheet=Image.new('RGB',(SW,SH),'#eef1f5'); d=ImageDraw.Draw(sheet)
y=top
for t,label in types:
  d.text((pad,y),label+' card',font=font,fill='#172033')
  y+=60
  for i,side in enumerate(['front','back']):
    im=Image.open(f'out/card_{t}_{side}.png').convert('RGBA')
    x=pad+i*(W+gap)
    sh=Image.new('RGBA',(W+80,H+80),(0,0,0,0)); sd=ImageDraw.Draw(sh)
    sd.rounded_rectangle([40,52,W+40,H+48],radius=36,fill=(23,32,51,70)); sh=sh.filter(ImageFilter.GaussianBlur(18))
    sheet.paste(sh,(x-40,y-40),sh); sheet.paste(im,(x,y),im)
    d.text((x,y+H+12),side.capitalize(),font=small,fill='#7b8496')
  y+=H+64
sheet.save(out)
