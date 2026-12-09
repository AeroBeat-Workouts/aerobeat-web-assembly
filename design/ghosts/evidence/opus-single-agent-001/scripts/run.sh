#!/bin/bash
# Send a Python snippet to the persistent Blender session on spark-b and print its output.
f=$1; n=$(date +%s%N); W=/home/derrick/aerobeat-opus-single-001; O="-o ControlMaster=no -o ControlPath=none -o BatchMode=yes"
scp -q $O "$f" spark-b:$W/cmd/.$n.tmp && \
ssh $O spark-b "mv $W/cmd/.$n.tmp $W/cmd/$n.py; for i in \$(seq 1 3000); do [ -f $W/cmd/$n.out ] && break; sleep 0.2; done; cat $W/cmd/$n.out; rm -f $W/cmd/$n.out"
