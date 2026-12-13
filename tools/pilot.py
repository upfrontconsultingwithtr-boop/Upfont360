"""Local rehearsal. Supply a 960x540 studio recording, Piper model directory
(lessac.onnx and ryan.onnx with their .json files), and a new MP4 path.
Requires piper-tts and FFmpeg with libass. Source audio is always excluded.
"""
import sys, tempfile, wave, subprocess, textwrap
from pathlib import Path
from piper_tts import PiperVoice

turns = [
    ('Tiff', 'Welcome to Upfront Three Sixty. Reco, quick question.', 'wide'),
    ('Tiff', 'If I say I had a rough day, what do you do first?', 'left'),
    ('Reco', 'Well, the old me would have had a five point plan.', 'right'),
    ('Tiff', 'And a spreadsheet.', 'left'),
    ('Reco', 'With tabs. Color coded.', 'wide'),
    ('Reco', 'Now I ask, do you want me to listen, or help you fix it?', 'right'),
    ('Tiff', 'Sometimes I just want you to sit next to me and say, that was a lot.', 'left'),
    ('Reco', 'That was a lot. And I brought snacks.', 'right'),
    ('Tiff', 'See? That is a plan I can get behind.', 'wide'),
    ('Reco', 'What about you? When you get home, what do you need first?', 'wide'),
]

def render(source, models, output, work):
    voices = {host:PiperVoice.load(str(models / (name+'.onnx'))) for host,name in
              [('Tiff','lessac'),('Reco','ryan')]}
    def ff(*args):
        subprocess.run(['ffmpeg','-loglevel','error','-nostdin',*args],cwd=work,check=True)
    def stamp(s):
        cs = round(s*100)
        return f'{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}'
    events = []
    filters = []
    with wave.open(str(work/'mix.wav'),'wb') as mix:
        mix.setparams((1,2,22050,0,'NONE','NONE'))
        mix.writeframes(bytes(11024))
        for host,line,shot in turns:
            start = mix.tell()/22050
            for chunk in voices[host].synthesize(line):
                assert chunk.sample_rate == 22050
                mix.writeframes(chunk.audio_int16_bytes)
            end = mix.tell()/22050
            mix.writeframes(bytes(15434))
            caption = r'\N'.join(textwrap.wrap(line,48))
            events.append(f'Dialogue: 0,{stamp(start)},{stamp(end+.15)},Default,,0,0,0,,{caption}')
            if shot != 'wide':
                x = 32 if shot == 'left' else 416
                i = len(filters)
                filters.append(f"[0:v]crop=512:288:{x}:50,scale=960:540[cut{i}];"
                    f"[v{i}][cut{i}]overlay=enable='between(t,{start-.09},{end+.17})'[v{i+1}];")
    header = """[Script Info]
PlayResX: 960
PlayResY: 540
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Default,DejaVu Sans,26,&H00FFFFFF,&H00FFFFFF,&H00141009,&H00141009,0,0,0,0,100,100,0,0,1,1,0,2,24,24,22,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    (work/'lines.ass').write_text(header+'\n'.join(events),encoding='utf-8')
    graph = ('[0:v]null[v0];'+''.join(filters)+f'[v{len(filters)}]'
             'drawbox=x=0:y=446:w=iw:h=94:color=0x07111c@0.94:t=fill,'
             'drawbox=x=0:y=446:w=iw:h=2:color=0x47c3bb:t=fill,'
             "drawtext=text='AI VOICE REHEARSAL':fontsize=12:fontcolor=white:x=15:y=15:box=1:boxcolor=black@0.7:boxborderw=5,"
             'ass=lines.ass[out]')
    ff('-stream_loop','-1','-i',str(source),'-i','mix.wav','-filter_complex',graph,
       '-map','[out]','-map','1:a','-af','loudnorm=I=-16:TP=-2:LRA=9','-ar','48000',
       '-shortest','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac',
       '-movflags','+faststart',str(output))

if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder:
        render(*(Path(arg).resolve() for arg in sys.argv[1:]), Path(folder))
