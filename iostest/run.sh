set -x
mkdir -p out
xcrun simctl list runtimes | tee out/env.txt
xcrun simctl list devices available | grep -E "iPhone|--" | tee -a out/env.txt
UD=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices'];b=[]
for r in sorted(d):
  if 'iOS' in r:
    for x in d[r]:
      if x['name'] in('iPhone 17 Pro','iPhone 17','iPhone 16 Pro'):b.append((r,x['name'],x['udid']))
print(b[-1][2]);print(b[-1],file=sys.stderr)")
cat iostest/dbg.js >> assets/js/site.js; python3 iostest/srv.py >/dev/null 2>&1 &
xcrun simctl boot $UD; xcrun simctl bootstatus $UD -b
i=0
while read -r u; do
  [ -z "$u" ] && continue
  xcrun simctl openurl $UD "http://localhost:8000/$u"; sleep $([ $i = 0 ] && echo 25 || echo 9)
  xcrun simctl io $UD screenshot out/$i.png; sleep .3; xcrun simctl io $UD screenshot out/${i}b.png
  echo "$i $u" >> out/list.txt; i=$((i+1))
done < iostest/urls.txt
