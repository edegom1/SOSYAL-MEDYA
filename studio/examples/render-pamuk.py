import subprocess,os
D='/tmp/claude-0/s/591876207450/scratchpad/ad'
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def zp(cx0,cy0,cx1,cy1,z0,z1,extra=''):
    n=300
    p=f"on/{n}"
    z=f"{z0}+({z1}-{z0})*{p}"
    cx=f"({cx0}+({cx1}-{cx0})*{p})"; cy=f"({cy0}+({cy1}-{cy0})*{p})"
    return (f"zoompan=z='{z}':x='max(0,min(iw-iw/zoom,iw*{cx}-iw/zoom/2))':"
            f"y='max(0,min(ih-ih/zoom,ih*{cy}-ih/zoom/2))':d={n}:s=1080x1920:fps=30{extra}")
def dt(text,t0,t1,y,size=64,color='white',box=True,x='(w-text_w)/2'):
    b=":box=1:boxcolor=black@0.55:boxborderw=22" if box else ""
    return (f"drawtext=fontfile={F}:text='{text}':fontsize={size}:fontcolor={color}:x={x}:y={y}"
            f"{b}:enable='between(t,{t0},{t1})'")
chips=[]
# S1
s1=zp(0.5,0.5,0.5,0.46,1.0,1.9)
s1+=",eq=brightness=-0.03,"+",".join([
 dt('Saat 03\\:00',0.3,9.8,150,84,'0x7fe9ff'),
 f"drawtext=fontfile={F}:text='Okunmamış mesaj\\: %{{eif\\:min(47\\,trunc(t*6))\\:d}}':fontsize=56:fontcolor=white:x=(w-text_w)/2:y=290:box=1:boxcolor=0xd62839@0.8:boxborderw=20:enable='between(t,1.2,9.8)'",
 dt('Mesajlar yağıyor.',2.6,4.6,1560,66),
 dt('Ama bu evde bir kedi nöbette.',5.2,9.8,1560,56)])
# S2
s2=zp(0.75,0.78,0.5,0.52,2.0,1.3)
s2+=",eq=brightness=0.02:saturation=1.1,"+",".join([
 dt('Otomatik Yanıt\\: AÇIK',2.2,9.8,170,70,'0x7fffd4'),
 f"drawtext=fontfile={F}:text='Okunmamış mesaj\\: %{{eif\\:max(0\\,47-trunc((t-2.5)*16))\\:d}}':fontsize=56:fontcolor=white:x=(w-text_w)/2:y=300:box=1:boxcolor=0x1b8a5a@0.85:boxborderw=20:enable='between(t,2.5,9.8)'",
 dt('Pamuk bir düğmeye bastı.',0.3,2.8,1560,60),
 dt('Mesajlara anında, markanızın dilinde yanıt.',3.4,9.8,1560,44)])
# S3
s3=zp(0.4,0.55,0.5,0.5,1.5,1.0)
s3+=",colorbalance=rs=0.12:gs=0.04:bs=-0.12:rm=0.1:bm=-0.1,eq=brightness=0.1:saturation=1.15,"+",".join([
 dt('Siz uyuyun,',0.3,4.2,1500,76),
 dt('asistanınız nöbette.',1.2,4.2,1620,76),
 "drawbox=x=0:y=0:w=iw:h=ih:color=0x061427@0.88:t=fill:enable='between(t,5.2,10)'",
 dt('4E',5.4,10,560,260,'0x32d6ff',False),
 dt('YAZILIM',5.6,10,860,90,'white',False),
 dt('Siz uyuyun, asistanınız nöbette.',6.2,10,1120,42,'white',False),
 dt('Ücretsiz demo alın',7.2,10,1400,64,'0x061427',True,'(w-text_w)/2').replace('black@0.55','0x32d6ff@1').replace('fontcolor=0x061427','fontcolor=0x061427')])
fc=";".join([
 "[0:v]scale=1620:2880,split=3[a][b][c]",
 f"[a]{s1}[v1]",
 f"[b]{s2}[v2]",
 f"[c]{s3}[v3]",
 "[v1][v2][v3]concat=n=3:v=1:a=0,format=yuv420p,fade=t=in:d=0.5[v]",
 "[1:a]volume=0.55,adelay=0|0[m]",
 "[2:a]adelay=500|500[vo1];[3:a]adelay=10500|10500[vo2];[4:a]adelay=20500|20500[vo3]",
 "[vo1][vo2][vo3]amix=inputs=3:normalize=0,asplit[vo][vosc]",
 "[m][vosc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=400[md]",
 "[5:a]volume=0.5,adelay=0|0[s1];[6:a]volume=0.5,adelay=10000|10000[s2];[7:a]volume=0.5,adelay=20000|20000[s3]",
 "[vo][md][s1][s2][s3]amix=inputs=5:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9,afade=t=out:st=29:d=1[a]"])
open('/tmp/claude-0/s/591876207450/scratchpad/build/fc.txt','w').write(fc)
cmd=['ffmpeg','-y','-i',f'{D}/hero.png']
for f in ['music','v1','v2','v3','sfx1','sfx2','sfx3']: cmd+=['-i',f'{D}/{f}.mp3']
cmd+=['-filter_complex_script','/tmp/claude-0/s/591876207450/scratchpad/build/fc.txt','-map','[v]','-map','[a]','-t','30','-c:v','libx264','-crf','24','-preset','medium','-c:a','aac','-b:a','128k','-movflags','+faststart',D+'/pamuk.mp4']
r=subprocess.run(cmd,capture_output=True,text=True); print(r.stderr[-1500:])
