#!/usr/bin/env bash
# Run before every push. Searches working tree AND git history.
PAT='AccountKey|SharedAccessKey|SharedAccessSignature|code=|sr=.*sig=|AccessKey='
echo "== working tree =="; grep -rInE "$PAT" --exclude-dir=.git --exclude-dir=node_modules --exclude=scan-secrets.sh . || echo "clean"
echo "== history =="; git log -p --all 2>/dev/null | grep -nE "$PAT" || echo "clean"
