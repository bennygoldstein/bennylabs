"""Exact reuse of the Qwen embedding and VAE latents for identical inputs within one loaded model."""
from diffusers.modular_pipelines.minimax_h3 import encoders
import hashlib, time, json, torch
from pathlib import Path
def key(h,value):
    if isinstance(value,torch.Tensor):
        h.update(str((value.dtype,value.shape)).encode())
        h.update(memoryview(value.detach().cpu().contiguous().view(torch.uint8).numpy()))
    elif isinstance(value,dict):
        for k in sorted(value):
            key(h,k);key(h,value[k])
    elif isinstance(value,(list,tuple)) and not all(isinstance(x,(int,float,str)) for x in value):
        for x in value:key(h,x)
    else:
        h.update(repr(value).encode())
    h.update(b'\x00')
class Memo:
    def __init__(self):
        self.cache={}
        self.report=[]
        self.orig={}
        for name,n in [('get_qwen3vl_prompt_embeds',2),('encode_vae_condition',1)]:
            self.orig[name]=getattr(encoders,name)
            setattr(encoders,name,self.wrap(name,n))
    def wrap(self,name,n):
        native=self.orig[name]
        def call(*args,**kw):
            torch.cuda.synchronize()
            t=time.perf_counter()
            h=hashlib.sha256()
            key(h,name);key(h,tuple(id(obj) for obj in args[:n]))
            for item in args[n:]:key(h,item)
            key(h,kw)
            tag=h.hexdigest()
            hit=tag in self.cache
            if hit:
                x=self.cache[tag].clone()
            else:
                x=native(*args,**kw)
                self.cache[tag]=x.detach().clone()
            torch.cuda.synchronize()
            self.report.append(dict(op=name,hit=hit,key=tag,shape=list(x.shape),seconds=time.perf_counter()-t))
            print('ENCODER',name,'hit' if hit else 'computed',list(x.shape),round(self.report[-1]['seconds'],3),flush=True)
            return x
        return call
    def finish(self,k):
        if self.report:
            Path('log',k+'-conditioning.json').write_text(json.dumps(self.report,indent=2))
            self.report=[]
    def remove(self):
        for name,fn in self.orig.items():setattr(encoders,name,fn)
        self.cache.clear()
