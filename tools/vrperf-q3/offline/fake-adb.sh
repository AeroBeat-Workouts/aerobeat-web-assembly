#!/bin/sh
# OFFLINE ONLY: stands in for adb. Answers the four reads device.mjs makes. All values are SYNTHETIC
# (log lines are shaped like the stored Quest samples, with current timestamps).
case "$*" in
  "shell date +%s.%N") date +%s.%N ;;
  "shell dumpsys battery") printf 'Current Battery Service state:\n  level: 87\n  temperature: 312\n' ;;
  "shell ps -A -o 'PID,NAME'") printf '  PID NAME\n 3109 com.oculus.vrshell\n 8100 com.oculus.browser:sandboxed_process0\n' ;;
  logcat*) python3 -c '
import time
now=time.time()
for i in range(180,-3,-1):
    t=now-i
    for pid,app,lc in ((3109,0.30,8),(8100,11.50,2)):
        print("%14.3f  %d %d I VrApi   : FPS=72/72,Prd=23ms,Tear=0,Early=0,Stale=0,Fov=0,CPU4/GPU=4/3,2361/492MHz,Temp=34.0C/0.0C,TW=1.0ms,App=%.2fms,CPU&GPU=12.00ms,LCnt=%d(DR0,LM0),GPU%%=0.80,CPU%%=0.40(W0.70),SF=1.00" % (t,pid,pid+1,app,lc))
' ;;
  *) echo "fake adb: unsupported: $*" >&2; exit 1 ;;
esac
