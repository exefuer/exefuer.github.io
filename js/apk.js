/* ============================================================
   Lunch 表盘工坊 — 本地 APK 工程打包器
   纯浏览器运行，不上传任何文件。
   ============================================================ */

(function (global) {
  'use strict';

  /* ---------- Base32 / Base64（只做编码混淆，不是加密） ---------- */

  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function utf8(str) { return new TextEncoder().encode(String(str)); }

  function base32Encode(bytes) {
    let bits = 0;
    let value = 0;
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      value = (value << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        out += B32[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) out += B32[(value << (5 - bits)) & 31];
    return out;
  }

  function base64Bytes(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  // 明文 -> base32 字符串 -> 再 base64
  function encodeSecret(str) {
    return base64Bytes(utf8(base32Encode(utf8(str))));
  }

  /* ---------- ZIP（store，无压缩） ---------- */

  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zip(files) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    files.forEach(function (file) {
      const name = enc.encode(file.name);
      const data = file.data;
      const crc = crc32(data);
      const size = data.length;

      const local = new Uint8Array(30 + name.length);
      const dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0x21, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, size, true);
      dv.setUint32(22, size, true);
      dv.setUint16(26, name.length, true);
      dv.setUint16(28, 0, true);
      local.set(name, 30);

      parts.push(local, data);

      const cd = new Uint8Array(46 + name.length);
      const dv2 = new DataView(cd.buffer);
      dv2.setUint32(0, 0x02014b50, true);
      dv2.setUint16(4, 20, true);
      dv2.setUint16(6, 20, true);
      dv2.setUint16(8, 0x0800, true);
      dv2.setUint16(10, 0, true);
      dv2.setUint16(12, 0, true);
      dv2.setUint16(14, 0x21, true);
      dv2.setUint32(16, crc, true);
      dv2.setUint32(20, size, true);
      dv2.setUint32(24, size, true);
      dv2.setUint16(28, name.length, true);
      dv2.setUint32(42, offset, true);
      cd.set(name, 46);
      central.push(cd);

      offset += local.length + size;
    });

    let cdSize = 0;
    central.forEach(function (cd) { cdSize += cd.length; });

    const end = new Uint8Array(22);
    const dv3 = new DataView(end.buffer);
    dv3.setUint32(0, 0x06054b50, true);
    dv3.setUint16(8, files.length, true);
    dv3.setUint16(10, files.length, true);
    dv3.setUint32(12, cdSize, true);
    dv3.setUint32(16, offset, true);

    const total = offset + cdSize + 22;
    const out = new Uint8Array(total);
    let pos = 0;
    parts.forEach(function (p) { out.set(p, pos); pos += p.length; });
    central.forEach(function (cd) { out.set(cd, pos); pos += cd.length; });
    out.set(end, pos);
    return out;
  }

  /* ---------- 工具 ---------- */

  function text(str) { return utf8(str); }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function dataUrlBytes(url) {
    const base64 = String(url).split(',')[1] || '';
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function facePng(state) {
    const d = global.LunchFace.dims(state);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(d.w));
    canvas.height = Math.max(1, Math.round(d.h));
    const g = canvas.getContext('2d');
    global.LunchFace.draw(g, state, new Date(), 0);
    return dataUrlBytes(canvas.toDataURL('image/png'));
  }

  function placeholder(kind) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    g.strokeStyle = '#FFFFFF';
    g.fillStyle = '#FFFFFF';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (kind === 'battery') {
      g.strokeRect(16, 30, 56, 36);
      g.fillRect(74, 42, 7, 12);
      g.fillRect(22, 36, 30, 24);
    } else if (kind === 'charging') {
      g.beginPath();
      g.moveTo(52, 14); g.lineTo(34, 52); g.lineTo(48, 52); g.lineTo(42, 82);
      g.lineTo(64, 44); g.lineTo(50, 44); g.closePath();
      g.fill();
    } else if (kind === 'steps') {
      g.beginPath();
      g.arc(38, 34, 10, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(36, 48); g.lineTo(32, 76); g.moveTo(36, 58); g.lineTo(56, 48);
      g.stroke();
    } else {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 4;
        const r = i % 2 ? 12 : 30;
        g.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
    }
    return dataUrlBytes(c.toDataURL('image/png'));
  }

  /* ---------- 工程模板 ---------- */

  function settingsGradle(pkg) {
    return [
      'pluginManagement {',
      '    repositories {',
      '        google()',
      '        mavenCentral()',
      '        gradlePluginPortal()',
      '    }',
      '}',
      'dependencyResolutionManagement {',
      '    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)',
      '    repositories {',
      '        google()',
      '        mavenCentral()',
      '    }',
      '}',
      'rootProject.name = "' + pkg.split('.').pop() + '"',
      'include(":app")',
      'include(":watchface-dev-utils")',
      ''
    ].join('\n');
  }

  function rootGradle() {
    return [
      'plugins {',
      '    id("com.android.application") version "8.7.0" apply false',
      '    id("com.android.library") version "8.7.0" apply false',
      '}',
      ''
    ].join('\n');
  }

  function gradleProps() {
    return [
      'org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8',
      'android.useAndroidX=true',
      'android.nonTransitiveRClass=true',
      ''
    ].join('\n');
  }

  function appGradle(pkg, versionName, versionCode) {
    return [
      'import java.util.Base64',
      'import java.util.Properties',
      'import java.io.ByteArrayOutputStream',
      '',
      'plugins {',
      '    id("com.android.application")',
      '}',
      '',
      '// Base32 + Base64 解码（构建时在本地还原 keystore 密码）',
      'fun decodeB32(s: String): ByteArray {',
      '    val alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"',
      '    val out = ByteArrayOutputStream()',
      '    var buffer = 0',
      '    var bits = 0',
      '    for (c in s) {',
      '        val v = alphabet.indexOf(c)',
      '        if (v < 0) continue',
      '        buffer = (buffer shl 5) or v',
      '        bits += 5',
      '        if (bits >= 8) {',
      '            bits -= 8',
      '            out.write((buffer shr bits) and 0xFF)',
      '        }',
      '    }',
      '    return out.toByteArray()',
      '}',
      '',
      'fun decodeKey(v: String): String {',
      '    return String(decodeB32(String(Base64.getDecoder().decode(v), Charsets.UTF_8)), Charsets.UTF_8)',
      '}',
      '',
      'val keystorePropsFile = rootProject.file("keystore.properties")',
      'val keystoreProps = Properties().apply {',
      '    if (keystorePropsFile.exists()) keystorePropsFile.inputStream().use { load(it) }',
      '}',
      '',
      'android {',
      '    namespace = "' + pkg + '"',
      '    compileSdk = 33',
      '',
      '    defaultConfig {',
      '        applicationId = "' + pkg + '"',
      '        minSdk = 24',
      '        targetSdk = 33',
      '        versionCode = ' + versionCode,
      '        versionName = "' + versionName.replace(/"/g, '') + '"',
      '    }',
      '',
      '    compileOptions {',
      '        sourceCompatibility = JavaVersion.VERSION_11',
      '        targetCompatibility = JavaVersion.VERSION_11',
      '    }',
      '',
      '    signingConfigs {',
      '        create("release") {',
      '            if (keystorePropsFile.exists()) {',
      '                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))',
      '                storePassword = decodeKey(keystoreProps.getProperty("storePasswordEnc"))',
      '                keyAlias = decodeKey(keystoreProps.getProperty("keyAliasEnc"))',
      '                keyPassword = decodeKey(keystoreProps.getProperty("keyPasswordEnc"))',
      '            }',
      '        }',
      '    }',
      '',
      '    buildTypes {',
      '        release {',
      '            isMinifyEnabled = false',
      '            signingConfig = signingConfigs.getByName("release")',
      '        }',
      '    }',
      '}',
      '',
      'dependencies {',
      '    implementation(project(":watchface-dev-utils"))',
      '    implementation("androidx.constraintlayout:constraintlayout:2.1.4")',
      '}',
      ''
    ].join('\n');
  }

  function libGradle() {
    return [
      'plugins {',
      '    id("com.android.library")',
      '}',
      '',
      'android {',
      '    namespace = "com.dudu.wearlauncher"',
      '    compileSdk = 33',
      '    defaultConfig {',
      '        minSdk = 19',
      '    }',
      '    compileOptions {',
      '        sourceCompatibility = JavaVersion.VERSION_11',
      '        targetCompatibility = JavaVersion.VERSION_11',
      '    }',
      '}',
      ''
    ].join('\n');
  }

  function manifest(pkg, appName, shared) {
    const head = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android"',
      '    xmlns:tools="http://schemas.android.com/tools"'
    ];
    if (shared) head[head.length - 1] += ' android:sharedUserId="com.dudu.wearlauncher"';
    return head.concat([
      '>',
      '',
      '    <application',
      '        android:allowBackup="true"',
      '        android:label="' + appName + '"',
      '        android:supportsRtl="true"',
      '        android:theme="@android:style/Theme.DeviceDefault.NoActionBar.Fullscreen"',
      '        tools:targetApi="31">',
      '        <activity',
      '            android:name=".StubActivity"',
      '            android:exported="true">',
      '            <intent-filter>',
      '                <action android:name="com.dudu.wearlauncher.WATCHFACE" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '            </intent-filter>',
      '        </activity>',
      '    </application>',
      '</manifest>',
      ''
    ]).join('\n');
  }

  function stubActivity(pkg) {
    return [
      'package ' + pkg + ';',
      '',
      'import android.app.Activity;',
      '',
      'public class StubActivity extends Activity {',
      '}',
      ''
    ].join('\n');
  }

  function devManifest() {
    return [
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android">',
      '    <uses-sdk android:minSdkVersion="19" />',
      '</manifest>',
      ''
    ].join('\n');
  }

  const WATCH_FACE_JAVA = [
    'package com.dudu.wearlauncher.model;',
    '',
    'import android.content.Context;',
    'import android.util.AttributeSet;',
    'import android.widget.FrameLayout;',
    '',
    'public abstract class WatchFace extends FrameLayout {',
    '',
    '    public WatchFace(Context context) {',
    '        this(context, null);',
    '    }',
    '',
    '    public WatchFace(Context context, AttributeSet attributeSet) {',
    '        this(context, attributeSet, 0);',
    '    }',
    '',
    '    public WatchFace(Context context, AttributeSet attributeSet, int i) {',
    '        super(context, attributeSet, i);',
    '        initView();',
    '    }',
    '',
    '    public void initView() {',
    '    }',
    '',
    '    public void onWatchfaceVisibilityChanged(boolean isVisible) {',
    '    }',
    '',
    '    public void onScreenStateChanged(boolean isScreenOn) {',
    '    }',
    '',
    '    public void updateBattery(int i, int batteryStatus) {',
    '    }',
    '',
    '    public void updateStep(int i) {',
    '    }',
    '',
    '    public void updateTime() {',
    '    }',
    '}',
    ''
  ].join('\n');

  const ILOG_JAVA = [
    'package com.dudu.wearlauncher.utils;',
    '',
    'import android.util.Log;',
    'import com.blankj.utilcode.util.FileIOUtils;',
    'import java.io.File;',
    '',
    'public class ILog {',
    '    public static void v(String msg) { Log.v(getCallerName(), msg); }',
    '    public static void d(String msg) { Log.d(getCallerName(), msg); }',
    '    public static void i(String msg) { Log.i(getCallerName(), msg); }',
    '    public static void w(String msg) { Log.w(getCallerName(), msg); }',
    '    public static void e(String msg) { Log.e(getCallerName(), msg); }',
    '',
    '    public static void writeThrowableToFile(Throwable throwable, File file) {',
    '        FileIOUtils.writeFileFromString(file, throwable.getMessage() + "\\n");',
    '        StackTraceElement[] elements = throwable.getStackTrace();',
    '        StringBuilder sb = new StringBuilder();',
    '        for (StackTraceElement element : elements) {',
    '            sb.append(element);',
    '            sb.append("\\n");',
    '        }',
    '        FileIOUtils.writeFileFromString(file, sb.toString(), true);',
    '    }',
    '',
    '    private static String getCallerName() {',
    '        StackTraceElement st = Thread.currentThread().getStackTrace()[4];',
    '        return st.getClassName() + "." + "[Line:" + st.getLineNumber() + "]";',
    '    }',
    '}',
    ''
  ].join('\n');

  const SCREEN_UTILS_JAVA = [
    'package com.dudu.wearlauncher.utils;',
    '',
    'import android.content.Context;',
    'import android.content.SharedPreferences;',
    'import android.content.res.Configuration;',
    '',
    'public class ScreenUtils {',
    '    public static boolean isRoundScreen(Context context) {',
    '        SharedPreferences sp = context.getSharedPreferences("config", Context.MODE_PRIVATE);',
    '        String screenType = sp.getString("screen_type", "unknown");',
    '        Configuration cfg = new Configuration();',
    '        if (screenType.equals("unknown")) return cfg.isScreenRound();',
    '        return screenType.equals("round");',
    '    }',
    '}',
    ''
  ].join('\n');

  const BUILD_BAT = [
    '@echo off',
    'setlocal',
    'cd /d "%~dp0"',
    'echo === Lunch watch face - build signed APK ===',
    'echo.',
    '',
    'rem ---------- Java 检测 ----------',
    'set "JAVA_OK="',
    'if defined JAVA_HOME if exist "%JAVA_HOME%\\bin\\java.exe" set "JAVA_OK=1"',
    'if not defined JAVA_OK (',
    '    where java >nul 2>nul && set "JAVA_OK=1"',
    ')',
    'if not defined JAVA_OK if exist "%ProgramFiles%\\Android\\Android Studio\\jbr\\bin\\java.exe" (',
    '    set "JAVA_HOME=%ProgramFiles%\\Android\\Android Studio\\jbr"',
    '    set "JAVA_OK=1"',
    '    echo [i] Using Android Studio JDK: %JAVA_HOME%',
    ')',
    'if not defined JAVA_OK (',
    '    echo.',
    '    echo [!] Java JDK 17+ not found.',
    '    echo.',
    '    echo     Recommended: Microsoft Build of OpenJDK 17',
    '    echo     https://learn.microsoft.com/java/openjdk/download',
    '    echo.',
    '    echo     Or install with winget:',
    '    echo     winget install Microsoft.OpenJDK.17',
    '    echo.',
    '    echo     Already have Android Studio? Use its JDK:',
    '    echo     set JAVA_HOME=C:\\Program Files\\Android\\Android Studio\\jbr',
    '    echo.',
    '    echo     After installing, run this script again.',
    '    start "" "https://learn.microsoft.com/java/openjdk/download"',
    '    pause',
    '    exit /b 1',
    ')',
    '',
    'rem ---------- Android SDK 检测 ----------',
    'if not exist "local.properties" if exist "%LOCALAPPDATA%\\Android\\Sdk" (',
    '    echo sdk.dir=%LOCALAPPDATA:\\=\\\\%\\\\Android\\\\Sdk> "local.properties"',
    ')',
    'if not exist "local.properties" (',
    '    echo [ERROR] Android SDK not found.',
    '    echo         Open this folder in Android Studio once, or create local.properties with:',
    '    echo         sdk.dir=C:\\\\Users\\\\you\\\\AppData\\\\Local\\\\Android\\\\Sdk',
    '    pause',
    '    exit /b 1',
    ')',
    'set "GRADLE_CMD="',
    'where gradle >nul 2>nul && set "GRADLE_CMD=gradle"',
    'if not defined GRADLE_CMD (',
    '    for /d %%A in ("%USERPROFILE%\\.gradle\\wrapper\\dists\\gradle-8.9-bin") do (',
    '        for /d %%B in ("%%A\\*") do (',
    '            if exist "%%B\\gradle-8.9\\bin\\gradle.bat" set "GRADLE_CMD=%%B\\gradle-8.9\\bin\\gradle.bat"',
    '        )',
    '    )',
    ')',
    'if not defined GRADLE_CMD set "GRADLE_CMD=gradlew.bat"',
    'echo [i] Building release APK...',
    'call "%GRADLE_CMD%" assembleRelease --console=plain',
    'if errorlevel 1 (',
    '    echo.',
    '    echo [FAILED] Build failed, see the log above.',
    '    pause',
    '    exit /b 1',
    ')',
    'echo.',
    'echo [OK] app\\build\\outputs\\apk\\release\\app-release.apk',
    'if exist "app\\build\\outputs\\apk\\release" start "" "app\\build\\outputs\\apk\\release"',
    'pause',
    ''
  ].join('\r\n');
  /* ---------- 打包 ---------- */

  function build(state, opts) {
    const pkg = opts.pkg;
    const versionName = opts.versionName || '1.0';
    const versionCode = Number(opts.versionCode) || 1;
    const pkgPath = pkg.replace(/\./g, '/');
    const codeFiles = global.LunchCodeGen.files(state);
    const get = function (key) {
      const f = codeFiles.find(function (x) { return x.key === key; });
      return f ? f.content : '';
    };

    const files = [];
    function add(name, data) {
      files.push({ name: name, data: typeof data === 'string' ? text(data) : data });
    }

    add('settings.gradle.kts', settingsGradle(pkg));
    add('build.gradle.kts', rootGradle());
    add('gradle.properties', gradleProps());
    add('app/build.gradle.kts', appGradle(pkg, versionName, versionCode));
    add('app/proguard-rules.pro', '# 默认不混淆\n');
    add('app/src/main/AndroidManifest.xml', manifest(pkg, 'Lunch Face', opts.signing === 'community' && !!global.LUNCH_COMMUNITY));
    add('app/src/main/res/values/strings.xml',
      '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">Lunch Face</string>\n</resources>\n');
    add('app/src/main/res/xml/watchface_config.xml', get('config'));
    add('app/src/main/res/layout/layout_watchface.xml', get('layout'));
    add('app/src/main/java/' + pkgPath + '/WatchFaceImpl.java', get('java'));
    add('app/src/main/java/' + pkgPath + '/StubActivity.java', stubActivity(pkg));

    const arc = codeFiles.find(function (x) { return x.key === 'arcview'; });
    if (arc) add('app/src/main/java/' + pkgPath + '/ArcTextView.java', arc.content);
    const hand = codeFiles.find(function (x) { return x.key === 'handview'; });
    if (hand) add('app/src/main/java/' + pkgPath + '/HandView.java', hand.content);

    add('app/src/main/res/drawable/preview.png', facePng(state));

    // 布局里引用到的图片（没有原图时用占位图，保证能编译）
    const widgets = state.widgets || [];
    const has = function (type) { return widgets.some(function (w) { return w.type === type; }); };
    if (has('batteryIcon')) {
      add('app/src/main/res/drawable/battery.png', placeholder('battery'));
      add('app/src/main/res/drawable/charging.png', placeholder('charging'));
    }
    if (has('stepsIcon')) add('app/src/main/res/drawable/steps.png', placeholder('steps'));
    if (has('ornament')) add('app/src/main/res/drawable/ornament.png', placeholder('ornament'));
    widgets.forEach(function (w) {
      if (w.type !== 'image' || !w.image) return;
      const name = w.imageName || (w.id + '.png');
      add('app/src/main/res/drawable/' + name.replace(/\.png$/i, '') + '.png', dataUrlBytes(w.image));
    });
    if (state.bg && state.bg.type === 'image' && state.bg.image) {
      add('app/src/main/res/drawable/face_bg.png', dataUrlBytes(state.bg.image));
    }

    // 上传的字体
    Object.keys(state.fonts || {}).forEach(function (id) {
      const f = state.fonts[id];
      if (f && f.data) add('app/src/main/assets/fonts/' + f.name, dataUrlBytes(f.data));
    });

    // keystore + 编码后的密码
    const community = opts.signing === 'community';
    const C = global.LUNCH_COMMUNITY;
    const ks = community && C ? b64ToBytes(C.keystore) : opts.keystore;
    const alias = community && C ? C.alias : (opts.alias || '');
    const storePassword = community && C ? C.storePassword : (opts.storePassword || '');
    const keyPassword = community && C ? C.keyPassword : (opts.keyPassword || '');
    if (ks && ks.length) {
      add('lunch-release.jks', ks);
    }
    add('keystore.properties', [
      'storeFile=lunch-release.jks',
      'storePasswordEnc=' + encodeSecret(storePassword),
      'keyAliasEnc=' + encodeSecret(alias),
      'keyPasswordEnc=' + encodeSecret(keyPassword),
      ''
    ].join('\n'));

    add('watchface-dev-utils/build.gradle.kts', libGradle());
    add('watchface-dev-utils/src/main/AndroidManifest.xml', devManifest());
    add('watchface-dev-utils/src/main/java/com/dudu/wearlauncher/model/WatchFace.java', WATCH_FACE_JAVA);

    const W = global.LUNCH_WRAPPER;
    if (W && W.jar) {
      add('gradle/wrapper/gradle-wrapper.jar', b64ToBytes(W.jar));
      add('gradle/wrapper/gradle-wrapper.properties', W.props);
      add('gradlew', W.sh);
      add('gradlew.bat', W.bat);
    }
    add('一键构建.bat', BUILD_BAT);
    add('README-APK.txt', readme(pkg));

    return zip(files);
  }

  function readme(pkg) {
    return [
      'Lunch 表盘 — 本地 APK 工程',
      '==========================',
      '',
      '这个工程由网页在本地生成，没有上传到任何服务器。',
      '工程是开源的：https://github.com/exefuer/exefuer.github.io',
      '',
      '零、环境（只需装一次）',
      '  需要 JDK 17+，推荐 Microsoft Build of OpenJDK 17（微软官方，免费）:',
      '    https://learn.microsoft.com/java/openjdk/download',
      '  或者命令行一行安装:',
      '    winget install Microsoft.OpenJDK.17',
      '',
      '  一键构建.bat 会依次检查 JAVA_HOME、PATH 里的 java、Android Studio 自带的 JBR；',
      '  都没找到时会给出提示并打开上面的 Microsoft OpenJDK 下载页。',
      '',
      '一、构建',
      '  0. 最省事：双击 一键构建.bat（自动找 JDK / SDK，构建完自动打开输出目录）。',
      '  1. 或者用 Android Studio 打开本目录（Open an existing project）。',
      '  2. 等待 Gradle Sync，SDK 用本机已安装的版本即可。',
      '  3. 菜单 Build → Generate Signed App Bundle / APK，或直接点 Build APK。',
      '     release 的签名配置已写好（读取 keystore.properties，密码会先解码）。',
      '',
      '  或者命令行（需要 JDK 11+，工程里已经带了 gradlew）：',
      '    gradlew.bat assembleRelease      (Windows)',
      '    ./gradlew assembleRelease        (macOS / Linux)',
      '  产物在 app/build/outputs/apk/release/app-release.apk。',
      '',
      '二、签名',
      '  keystore 在工程根目录：lunch-release.jks',
      '  keystore.properties 里的密码是 Base32 + Base64 编码的，',
      '  app/build.gradle.kts 里 decodeKey() 会在构建时还原。',
      '  注意：这只是编码混淆，不是加密；不要把 keystore.properties / jks 提交到公开仓库。',
      '',
      '  ★ 表盘能不能被 Lunch 启动器识别，关键在 sharedUserId：',
      '    - 用 Lunch 社区签名时，manifest 里带 android:sharedUserId="com.dudu.wearlauncher"，',
      '      和启动器同一个 UID，启动器才能加载表盘。',
      '    - 用自己的 keystore 时不会写 sharedUserId（签名不同会装不上，或启动器不认）。',
      '      如果启动器里看不到表盘，换回社区签名重新打包再装。',
      '',
      '三、包名',
      '  当前包名：' + pkg,
      '  如果和你的工程不一致，回网页改「应用包名」重新生成。',
      ''
    ].join('\n');
  }

  global.LunchApk = {
    build: build,
    encodeSecret: encodeSecret,
    zip: zip
  };

})(window);
