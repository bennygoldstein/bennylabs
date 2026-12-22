"""Recalculate the published comparisons with the standard Python library, offline."""
from pathlib import Path
import csv,json,math,statistics
data=Path(__file__).resolve().parents[1]/'data'
m=json.loads((data/'h3-results.json').read_text())
r={row['take']:row for row in m['summary']}
def read(f):
    with (data/f).open() as h:return list(csv.DictReader(h))
d=read('lpips.csv')
passes=read('passes.csv')
def reduction(k,base,field):
    return 100*(1-r[k][field]/r[base][field])
assert len(d)==120 and [int(f['frame']) for f in d]==list(range(120))
assert m['native_check_IR_Y']['hash_equal']==120
for k,x in r.items():
    calls=[p for p in passes if p['take']==k]
    n=sum(int(p['stack_executed']) for p in calls)
    assert n==x['full_passes'] and len(calls)==x['calls']
    assert math.isclose(sum(float(p['transformer_ms']) for p in calls)/1000,m['runs'][k]['transformer_seconds'])
    assert math.isclose(x['gpu_usd'],x['seconds']*m['rate_gpu_usd_hour']/3600)
    assert math.isclose(x['gpu_Wh'],x['gpu_joules']/3600)
    if k in 'LMN':
        assert math.isclose(statistics.mean(float(f[k]) for f in d),x['mean_LPIPS'])
        print(k, 'time saved vs Y %.2f%%, GPU energy saved %.2f%%, direct USD %.4f, LPIPS %.5f' %
              (reduction(k,'Y','seconds'),reduction(k,'Y','gpu_Wh'),x['gpu_usd'],x['mean_LPIPS']))
print('Matched budget, L vs N. LPIPS lower by %.2f%%' % reduction('L','N','mean_LPIPS'))
print('Frames closer to IR with L than N',sum(float(f['L'])<float(f['N']) for f in d))
print('Combined, M vs IR. Time saved %.2f%%, energy saved %.2f%%' % (reduction('M','IR','seconds'),reduction('M','IR','gpu_Wh')))
