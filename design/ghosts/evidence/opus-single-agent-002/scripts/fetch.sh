#!/bin/bash
# fetch.sh <remote-subdir> <local-dir>
mkdir -p "$2"; scp -q -r -o ControlMaster=no -o ControlPath=none spark-b:/home/derrick/aerobeat-opus-single-002/out/$1/. "$2/"
