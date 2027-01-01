import sys; from assets import *
import time,traceback
for j in sys.argv[1:]:
    g,n=j.split(':'); t=time.time()
    try: cloth(g,n); print(j,round(time.time()-t),flush=True)
    except Exception: print('FAIL',j); traceback.print_exc()
