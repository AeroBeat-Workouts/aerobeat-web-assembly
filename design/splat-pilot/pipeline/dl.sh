#!/bin/bash
# usage: dl.sh URL OUT [parts]  -- parallel ranged download with resume
url="$1"; out="$2"; n=${3:-6}
size=$(curl -sIL "$url" | grep -i "^content-length" | tail -1 | tr -dc 0-9)
echo "STAGE dl start $out size=$size $(date +%T)"
chunk=$(( (size + n - 1) / n ))
for i in $(seq 0 $((n-1))); do
  s=$((i*chunk)); e=$((s+chunk-1)); [ $e -ge $size ] && e=$((size-1))
  ( want=$((e-s+1)); for try in $(seq 1 50); do have=$(stat -c %s "$out.part$i" 2>/dev/null || echo 0); [ $have -ge $want ] && break; curl -sL --retry 5 -r $((s+have))-$e "$url" >> "$out.part$i"; done ) &
done
wait
cat $(for i in $(seq 0 $((n-1))); do echo "$out.part$i"; done) > "$out" && rm -f "$out".part*
echo "STAGE dl done $out $(stat -c %s "$out") expected=$size $(date +%T)"
