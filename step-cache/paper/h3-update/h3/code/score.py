"""Compare 120 matched frames. Distances are fidelity measurements between variants of the same generation."""
import numpy as np
from pathlib import Path
import sys, json, subprocess as sp,os,torch,lpips,time
root=Path(__file__).resolve().parents[1]
os.chdir(root)
torch.set_num_threads(3)
torch.set_num_interop_threads(1)
# Use one size for both films to remove pixel count as a source of differences.
W,H=448,192
def signal(src):
    def read(args):
        return sp.check_output(['ffmpeg','-nostdin','-v','error','-threads','3','-i',str(src),*args,'pipe:1'])
    pixels=np.frombuffer(read(['-an','-vf','scale=448:192:flags=area','-f','rawvideo','-pix_fmt','rgb24']),np.uint8).reshape(120,H,W,3).copy()
    mono=np.frombuffer(read(['-vn','-ac','1','-ar','32000','-t','5','-f','f32le']),np.float32)[:160000].copy()
    assert len(mono)==160000
    return pixels,mono
def rms(s):return float(np.sqrt(np.mean(s**2)))
def stats(v):
    rgb=v[0]
    y=rgb.astype(np.float32)@np.array([.2126,.7152,.0722],np.float32)
    d=np.abs(np.diff(y,axis=0)).mean((1,2))
    m=np.median(d)
    source=v[1]
    return dict(median_luma=float(np.median(y)),below32_pct=float(100*(y<32).mean()),above200_pct=float(100*(y>200).mean()),median_frame_change=float(m),peak_frame_change=float(d.max()),peak_frame=int(d.argmax()+1),possible_cuts=(np.flatnonzero(d>max(12,m*5))+1).tolist(),mono_rms_dbfs=20*np.log10(max(1.e-10,rms(source))),audio_peak=float(np.abs(source).max()))
@torch.inference_mode()
def compare(a,b):
    aa,ab=a[1],b[1]
    if np.array_equal(a[0],b[0]):
        ds=np.zeros(120)
        mse=0.
    else:
        ds=[]
        mse=0.
        for i in range(0,120,6):
            def tensor(z):return torch.from_numpy(z[0][i:i+6]).permute(0,3,1,2).to(device,dtype=torch.float32)/127.5-1
            x,y=tensor(a),tensor(b)
            d=net(x,y).flatten().tolist()
            ds.extend(d)
            mse+=((x-y).square().mean().item()/4)/20
        ds=np.asarray(ds)
    assert np.isfinite(ds).all()
    spec=lambda z:np.log1p(np.abs(np.fft.rfft(z.reshape(-1,800)*np.hanning(800),axis=-1)))
    return dict(mean_lpips=float(ds.mean()),p95_lpips=float(np.percentile(ds,95)),per_frame=ds.tolist(),psnr_db=float(-10*np.log10(mse)) if mse>0 else None,pixel_match=bool(mse==0),audio_spectral_mae=float(np.abs(spec(aa)-spec(ab)).mean()),audio_exact=bool(np.array_equal(aa,ab)),waveform_corr=float(np.corrcoef(aa,ab)[0,1]) if rms(aa)*rms(ab)>0 else None)
device=os.environ.get('DEVICE','cpu')
net=lpips.LPIPS(net='alex',version='0.1',verbose=False).to(device).eval()
def video(k):
    return signal('media/'+k+'.mp4')
for k in sys.argv[1:] or ['Y','L','M','N']:
    s=compare(video(k),video('IR'))
    print(k,s['mean_lpips'],s['p95_lpips'],s['psnr_db'])
