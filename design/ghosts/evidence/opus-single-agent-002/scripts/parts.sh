#!/bin/bash
E=$(dirname $0)/..; $E/scripts/run.sh $E/scripts/parts_measure.py && scp -q -o ControlMaster=no -o ControlPath=none spark-b:/home/derrick/aerobeat-opus-single-002/out/parts_actual.json /tmp/parts_actual.json && python3 $E/scripts/parts_build.py /tmp/parts_actual.json $1
