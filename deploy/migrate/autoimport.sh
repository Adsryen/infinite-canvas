#!/bin/bash
cd /opt/infinite-canvas-local
while true; do
  for f in $(ls -t incoming/backup-*.json 2>/dev/null); do
    b=$(basename "$f")
    if [ ! -f "incoming/processed/$b" ]; then
      echo "$(date -Iseconds) processing $b" >> logs/autoimport.log
      if python3 convert_backup.py "incoming/$b" convert-tmp >> logs/autoimport.log 2>&1; then
        cp -a convert-tmp/. data/
        touch "incoming/processed/$b"
        echo "$(date -Iseconds) imported $b" >> logs/autoimport.log
      else
        echo "$(date -Iseconds) FAILED $b" >> logs/autoimport.log
        mv "incoming/$b" "incoming/$b.failed"
      fi
      rm -rf convert-tmp
    fi
  done
  sleep 4
done
