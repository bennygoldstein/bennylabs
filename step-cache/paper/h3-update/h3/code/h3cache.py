"""Benny Goldstein's Step Cache adapted to the single-pass packed Ref2VA stack.
Reference: https://bennylabs.org/step-cache/paper/step_cache.py
Skip complete blocks only. The refiner, projection heads and both schedulers still run.
"""
class H3StepCache:
    def __init__(self,model,every=2,calls=49):
        assert every in (2,3)
        self.blocks=list(model.transformer_blocks)
        self.native=[b.forward for b in self.blocks]
        self.every=every
        self.expected=calls
        self.start=round(calls/6)
        self.stop=calls-round(calls/8)
        self.reset()
        self.hook=model.register_forward_pre_hook(self.tick)
        for i,b in enumerate(self.blocks):b.forward=self.wrap(i)
    def reset(self):
        self.count=0
        self.residual=self.first=None
        self.skips=[]
        self.shape=None
        self.size=0
        self.dtype=None
        self.fresh_blocks=self.reused_blocks=0
    def tick(self,_m,_args):
        n=self.count
        self.count+=1
        assert n<self.expected
        self.use=self.start<=n<self.stop and (n-self.start)%self.every!=0
        if self.use:
            assert self.residual is not None
            self.skips.append(n)
        if n==self.stop:self.residual=None
    def wrap(self,i):
        fn,last=self.native[i],i==len(self.blocks)-1
        def forward(*a,**kw):
            x=a[0] if a else kw['hidden_states']
            if self.use:
                self.reused_blocks+=1
                if last:
                    assert tuple(x.shape)==self.shape
                    return x+self.residual
                return x
            self.fresh_blocks+=1
            keep=self.start<=(self.count-1)<self.stop-1
            if i==0 and keep:self.first=x
            y=fn(*a,**kw)
            if last and keep:
                self.residual=y-self.first
                self.shape=tuple(self.first.shape)
                self.size=self.residual.numel()*self.residual.element_size()
                self.dtype=str(self.residual.dtype)
                self.first=None
            return y
        return forward
    def report(self):
        assert self.count==self.expected
        fresh=self.count-len(self.skips)
        assert self.fresh_blocks==fresh*len(self.blocks)
        assert self.reused_blocks==len(self.skips)*len(self.blocks)
        return dict(every=self.every,window=[self.start,self.stop],skips_zero_based=self.skips,skipped=len(self.skips),fresh=fresh,
                    stack_layers=len(self.blocks),residual_bytes=self.size,residual_shape=self.shape,dtype=self.dtype,
                    skipped_block_calls=self.reused_blocks,executed_block_calls=self.fresh_blocks)
    def remove(self):
        self.hook.remove()
        for b,fn in zip(self.blocks,self.native):b.forward=fn
        self.residual=self.first=None
