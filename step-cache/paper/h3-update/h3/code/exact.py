from pathlib import Path
import subprocess as sp, numpy as np,json,os
os.chdir(Path(__file__).resolve().parent.parent)
def read(k,extra):
 return sp.check_output(['ffmpeg','-nostdin','-v','error','-threads','2','-i','media/'+k+'.mp4',*extra,'pipe:1'])
def hashes(k):
 return [s.split(',')[-1].strip() for s in read(k,['-an','-pix_fmt','yuv420p','-f','framehash','-hash','sha256']).decode().splitlines() if not s.startswith('#')]
def pcm(k):
 return np.frombuffer(read(k,['-vn','-t','5','-ac','2','-f','f32le']),np.float32).reshape(-1,2)
x,y=hashes('IR'),hashes('Y')
assert len(x)==len(y)==120
a,b=pcm('IR'),pcm('Y')
assert a.shape==b.shape==(160000,2)
r=dict(hash_equal=sum(i==j for i,j in zip(x,y)),count=len(x),decoded_audio_equal=np.array_equal(a,b),max_pcm_delta=float(np.abs(a-b).max()),stereo_rms_error=float(np.mean((a-b)**2)**.5),reference_rms=float(np.mean(a**2)**.5),stereo_correlation=[float(np.corrcoef(s,t)[0,1]) for s,t in zip(a.T,b.T)])
print(r)
Path('metrics/native-check.json').write_text(json.dumps(r,indent=2)+'\n')
