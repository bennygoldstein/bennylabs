import ctypes as c
import time, torch
def energy():
    try:
        lib=c.CDLL("libnvidia-ml.so.1")
        if lib.nvmlInit_v2()!=0:return None
        gpu=c.c_void_p()
        v=c.c_uint64()
        if lib.nvmlDeviceGetHandleByIndex_v2(0,c.byref(gpu))!=0:return None
        if lib.nvmlDeviceGetTotalEnergyConsumption(gpu,c.byref(v))!=0:return None
        return v.value/1000
    except OSError:return None
class Meter:
    def __init__(self,transformer):
        self.t=transformer
        self.pre=transformer.register_forward_pre_hook(self.start,with_kwargs=True)
        self.end=transformer.register_forward_hook(self.finish)
        self.reset()
    def reset(self):
        self.events=[]
        self.rows={}
    def start(self,mod,args,kwargs):
        if not self.events:
            for name in ('text_indices','audio_indices','video_indices'):
                if name in kwargs:self.rows[name]=kwargs[name].numel()
            self.rows['tensors']={k:list(v.shape) for k,v in kwargs.items() if torch.is_tensor(v)}
        a,b=torch.cuda.Event(enable_timing=True),torch.cuda.Event(enable_timing=True)
        self.events.append((a,b))
        a.record()
    def finish(self,mod,args,out):
        self.events[-1][1].record()
    def asdict(self):
        ms=[round(a.elapsed_time(b),3) for a,b in self.events]
        return dict(rows=self.rows,forward_ms=ms,calls=len(ms),transformer_seconds=sum(ms)/1000)
