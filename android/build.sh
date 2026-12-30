#!/usr/bin/env bash
# Builds out/<Name>-<version>.apk for one MTbot, without Gradle:  ./android/build.sh wibi
# Debian/Ubuntu: sudo apt-get install -y android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange
set -euo pipefail
BOT=${1:?usage: build.sh <bot>}
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(dirname "$HERE")
IFS=$'\t' read -r _ NAME ID VERSION INTERNET MIC < <(grep -P "^$BOT\t" "$HERE/bots.tsv")
if [ -f "$ROOT/$BOT/package.json" ]; then
  V=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1])).get("version",""))' "$ROOT/$BOT/package.json")
  VERSION=${V:-$VERSION}
fi
IFS=. read -r MAJOR MINOR PATCH <<<"$VERSION"
CODE=$((MAJOR * 10000 + MINOR * 100 + PATCH))
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
W=$HERE/build/$BOT; rm -rf "$W"; mkdir -p "$W/gen" "$W/classes" "$W/assets" "$W/res/mipmap-xxxhdpi" "$ROOT/out"

# the bot, with the save shim right after its <meta charset>
python3 -I - "$ROOT/$BOT/dist/$NAME.html" "$HERE/shim.js" "$W/assets/index.html" <<'PY'
import re, sys
page, shim, out = sys.argv[1:]
html = open(page, encoding="utf-8").read()
m = re.search(r"<meta charset=[^>]*>", html, re.I)
if not m:
    sys.exit("no <meta charset> in " + page)
tag = "<script>\n" + open(shim, encoding="utf-8").read() + "</script>"
open(out, "w", encoding="utf-8").write(html[:m.end()] + tag + html[m.end():])
PY
for f in LICENSE NOTICE.txt; do if [ -f "$ROOT/$BOT/$f" ]; then cp "$ROOT/$BOT/$f" "$W/assets/"; fi; done
cp "$HERE/icons/$BOT.png" "$W/res/mipmap-xxxhdpi/ic_launcher.png"

PERMS=""
[ "$INTERNET" = internet=yes ] && PERMS+='<uses-permission android:name="android.permission.INTERNET"/>'
[ "$MIC" = mic=yes ] && PERMS+='<uses-permission android:name="android.permission.RECORD_AUDIO"/><uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/><uses-feature android:name="android.hardware.microphone" android:required="false"/>'
cat > "$W/AndroidManifest.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="io.github.vtlo.mtbots.$ID"
    android:versionCode="$CODE" android:versionName="$VERSION">
  <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34"/>
  $PERMS
  <application android:label="$NAME" android:icon="@mipmap/ic_launcher" android:allowBackup="false"
      android:theme="@android:style/Theme.Material.NoActionBar">
    <activity android:name="io.github.vtlo.mtbots.MainActivity" android:exported="true"
        android:configChanges="orientation|screenSize|screenLayout|smallestScreenSize|keyboardHidden|uiMode">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
XML

aapt package -f -m -M "$W/AndroidManifest.xml" -S "$W/res" -A "$W/assets" -I "$JAR" -J "$W/gen" -F "$W/app.apk"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR" -d "$W/classes" \
  $(find "$HERE/src" "$W/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$W/classes.dex" "$W/classes"
(cd "$W" && aapt add -f app.apk classes.dex >/dev/null)
zipalign -f -p 4 "$W/app.apk" "$W/aligned.apk"
APK="$ROOT/out/$NAME-$VERSION.apk"
apksigner sign --ks "$HERE/vtlo-debug.keystore" --ks-pass pass:android --key-pass pass:android --ks-key-alias vtlo --out "$APK" "$W/aligned.apk"
apksigner verify "$APK"
rm -f "$APK.idsig"
echo "$APK"
