#!/bin/bash
# 并行跑多个 node 脚本分片：par.sh script.mjs N [args]
s=$1; n=$2; shift 2; pids=(); d=$(mktemp -d)
for ((i=0;i<n;i++)); do SHARD=$i SHARDS=$n node "$s" "$@" > "$d/$i" 2>&1 & pids+=($!); done
rc=0; for p in "${pids[@]}"; do wait $p || rc=1; done; cat "$d"/*; rm -r "$d"; exit $rc
