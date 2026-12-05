/* ============================================================
   Lunch 表盘工坊 — project file generator
   Maps the current design onto Lunch watch-face project files.
   ============================================================ */

(function (global) {
  'use strict';

  const PKG = 'com.dudu.watchface.mine';

  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function color(c) {
    return String(c || '#FFFFFF').toUpperCase();
  }

  function androidColor(c) {
    const u = color(c);
    if (u === '#FFFFFF') return '@android:color/white';
    if (u === '#000000') return '@android:color/black';
    return u;
  }

  function vis(on) {
    return on ? 'visible' : 'gone';
  }

  function ruleHeight(s) {
    return s.divider === 'none' ? '0dp' : s.divider === 'thick' ? '2dp' : '1dp';
  }

  /* ---------- watchface_config.xml ---------- */

  function config(s) {
    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 -->',
      '<config',
      '    preview="@drawable/preview"',
      '    name="' + escXml(s.name || '未命名表盘') + '"',
      '    watchface="' + PKG + '.WatchFaceImpl"',
      '    settings_activity=""',
      '/>',
      ''
    ].join('\n');
  }

  /* ---------- layout_watchface.xml ---------- */

  function layout(s) {
    const fg = androidColor(s.fg);
    const bg = color(s.bg);
    const rule = ruleHeight(s);
    const timeSize = Math.round(64 * s.timeScale);
    const fontLine = s.timeStyle === 'mono'
      ? '\n            android:fontFamily="monospace"'
      : s.timeStyle === 'sans'
        ? '\n            android:fontFamily="sans-serif-light"'
        : '';

    const batteryCell = [
      '        <LinearLayout',
      '            android:id="@+id/cell_battery"',
      '            android:layout_width="0dp"',
      '            android:layout_height="wrap_content"',
      '            android:layout_weight="1"',
      '            android:gravity="center"',
      '            android:orientation="horizontal"',
      '            android:visibility="' + vis(s.showBattery) + '">',
      '',
      '            <ImageView',
      '                android:id="@+id/iv_battery"',
      '                android:layout_width="18dp"',
      '                android:layout_height="18dp"',
      '                android:contentDescription="@null"',
      '                android:src="@drawable/battery" />',
      '',
      '            <TextView',
      '                android:id="@+id/tv_battery"',
      '                android:layout_width="wrap_content"',
      '                android:layout_height="wrap_content"',
      '                android:layout_marginStart="6dp"',
      '                android:text="' + Math.round(s.battery) + '%"',
      '                android:textColor="' + fg + '"',
      '                android:textSize="20sp" />',
      '        </LinearLayout>'
    ].join('\n');

    const stepsCell = [
      '        <LinearLayout',
      '            android:id="@+id/cell_steps"',
      '            android:layout_width="0dp"',
      '            android:layout_height="wrap_content"',
      '            android:layout_weight="1"',
      '            android:gravity="center"',
      '            android:orientation="horizontal"',
      '            android:visibility="' + vis(s.showSteps) + '">',
      '',
      '            <ImageView',
      '                android:id="@+id/iv_step"',
      '                android:layout_width="18dp"',
      '                android:layout_height="18dp"',
      '                android:contentDescription="@null"',
      '                android:src="@drawable/steps" />',
      '',
      '            <TextView',
      '                android:id="@+id/tv_step"',
      '                android:layout_width="wrap_content"',
      '                android:layout_height="wrap_content"',
      '                android:layout_marginStart="6dp"',
      '                android:text="' + Math.round(s.steps) + '"',
      '                android:textColor="' + fg + '"',
      '                android:textSize="20sp" />',
      '        </LinearLayout>'
    ].join('\n');

    const topDivider = [
      '        <View',
      '            android:layout_width="' + rule + '"',
      '            android:layout_height="30dp"',
      '            android:background="' + fg + '"',
      '            android:visibility="' + vis(s.showBattery && s.showSteps) + '" />'
    ].join('\n');

    const dateCell = [
      '        <FrameLayout',
      '            android:id="@+id/cell_date"',
      '            android:layout_width="0dp"',
      '            android:layout_height="match_parent"',
      '            android:layout_weight="1"',
      '            android:visibility="' + vis(s.showDate) + '">',
      '',
      '            <TextView',
      '                android:id="@+id/tv_date"',
      '                android:layout_width="wrap_content"',
      '                android:layout_height="wrap_content"',
      '                android:layout_gravity="center"',
      '                android:text="01-01"',
      '                android:textColor="' + fg + '"',
      '                android:textSize="22sp" />',
      '        </FrameLayout>'
    ].join('\n');

    const weekCell = [
      '        <FrameLayout',
      '            android:id="@+id/cell_week"',
      '            android:layout_width="0dp"',
      '            android:layout_height="match_parent"',
      '            android:layout_weight="1"',
      '            android:visibility="' + vis(s.showWeek) + '">',
      '',
      '            <TextView',
      '                android:id="@+id/tv_week"',
      '                android:layout_width="wrap_content"',
      '                android:layout_height="wrap_content"',
      '                android:layout_gravity="center"',
      '                android:text="MON"',
      '                android:textColor="' + fg + '"',
      '                android:textSize="19sp" />',
      '        </FrameLayout>'
    ].join('\n');

    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · layout_watchface.xml -->',
      '<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:layout_width="match_parent"',
      '    android:layout_height="match_parent"',
      '    android:background="' + bg + '"',
      '    android:orientation="vertical">',
      '',
      '    <!-- 顶部信息条：电量 / 步数 -->',
      '    <LinearLayout',
      '        android:layout_width="match_parent"',
      '        android:layout_height="64dp"',
      '        android:gravity="center_vertical"',
      '        android:orientation="horizontal">',
      '',
      batteryCell,
      '',
      topDivider,
      '',
      stepsCell,
      '    </LinearLayout>',
      '',
      '    <View',
      '        android:layout_width="match_parent"',
      '        android:layout_height="' + rule + '"',
      '        android:background="' + fg + '" />',
      '',
      '    <!-- 中部：时间 + 装饰 -->',
      '    <FrameLayout',
      '        android:layout_width="match_parent"',
      '        android:layout_height="0dp"',
      '        android:layout_weight="1">',
      '',
      '        <TextView',
      '            android:id="@+id/tv_time"',
      '            android:layout_width="wrap_content"',
      '            android:layout_height="wrap_content"',
      '            android:layout_gravity="center"',
      '            android:text="12:00"',
      '            android:textColor="' + fg + '"',
      '            android:textSize="' + timeSize + 'sp"' + fontLine + ' />',
      '',
      '        <ImageView',
      '            android:id="@+id/iv_ornament"',
      '            android:layout_width="72dp"',
      '            android:layout_height="48dp"',
      '            android:layout_gravity="top|end"',
      '            android:layout_marginTop="12dp"',
      '            android:layout_marginEnd="22dp"',
      '            android:contentDescription="@null"',
      '            android:src="@drawable/ornament"',
      '            android:visibility="' + vis(s.showOrnament && s.ornament !== 'none') + '" />',
      '    </FrameLayout>',
      '',
      '    <View',
      '        android:layout_width="match_parent"',
      '        android:layout_height="' + rule + '"',
      '        android:background="' + fg + '" />',
      '',
      '    <!-- 底部信息条：日期 / 星期 -->',
      '    <LinearLayout',
      '        android:layout_width="match_parent"',
      '        android:layout_height="64dp"',
      '        android:gravity="center_vertical"',
      '        android:orientation="horizontal">',
      '',
      dateCell,
      '',
      '        <View',
      '            android:layout_width="' + rule + '"',
      '            android:layout_height="34dp"',
      '            android:background="' + fg + '"',
      '            android:visibility="' + vis(s.showDate && s.showWeek) + '" />',
      '',
      weekCell,
      '    </LinearLayout>',
      '</LinearLayout>',
      ''
    ].join('\n');
  }

  /* ---------- WatchFaceImpl.java ---------- */

  function java(s) {
    const fields = ['    private TextView tvTime;'];
    if (s.showBattery) {
      fields.push('    private TextView tvBattery;');
      fields.push('    private ImageView ivBattery;');
    }
    if (s.showSteps) fields.push('    private TextView tvStep;');
    if (s.showDate) fields.push('    private TextView tvDate;');
    if (s.showWeek) fields.push('    private TextView tvWeek;');

    const finds = ['        tvTime = findViewById(R.id.tv_time);'];
    if (s.showBattery) {
      finds.push('        tvBattery = findViewById(R.id.tv_battery);');
      finds.push('        ivBattery = findViewById(R.id.iv_battery);');
      finds.push('        ivBattery.setImageResource(R.drawable.battery);');
    }
    if (s.showSteps) finds.push('        tvStep = findViewById(R.id.tv_step);');
    if (s.showDate) finds.push('        tvDate = findViewById(R.id.tv_date);');
    if (s.showWeek) finds.push('        tvWeek = findViewById(R.id.tv_week);');

    const hourDecl = s.hour24
      ? '        int hour = cal.get(Calendar.HOUR_OF_DAY);\n        String hourText = pad(hour);'
      : '        int hour = cal.get(Calendar.HOUR);\n        if (hour == 0) hour = 12;\n        String hourText = String.valueOf(hour);';

    const timeSet = [
      '        String minuteText = pad(cal.get(Calendar.MINUTE));'
    ];
    if (s.showSeconds) {
      timeSet.push('        String secondText = pad(cal.get(Calendar.SECOND)); // 每分钟刷新一次，显示秒需自行用 Handler 每秒调用');
      timeSet.push('        tvTime.setText(hourText + ":" + minuteText + ":" + secondText);');
    } else {
      timeSet.push('        tvTime.setText(hourText + ":" + minuteText);');
    }
    if (s.showDate) {
      timeSet.push('        tvDate.setText(pad(cal.get(Calendar.MONTH) + 1) + "-" + pad(cal.get(Calendar.DAY_OF_MONTH)));');
    }
    if (s.showWeek) {
      timeSet.push('        tvWeek.setText(WEEK[cal.get(Calendar.DAY_OF_WEEK) - 1]);');
    }

    const batteryMethod = s.showBattery ? [
      '',
      '    @Override',
      '    public void updateBattery(int level, int status) {',
      '        tvBattery.setText(level + "%");',
      '        ivBattery.setImageResource(status == BatteryManager.BATTERY_STATUS_CHARGING',
      '                ? R.drawable.charging : R.drawable.battery);',
      '    }'
    ].join('\n') : '';

    const stepMethod = s.showSteps ? [
      '',
      '    @Override',
      '    public void updateStep(int step) {',
      '        tvStep.setText(String.valueOf(step));',
      '    }'
    ].join('\n') : '';

    const imports = [
      'import android.content.Context;',
      s.showBattery ? 'import android.os.BatteryManager;' : null,
      'import android.view.LayoutInflater;',
      s.showBattery ? 'import android.widget.ImageView;' : null,
      'import android.widget.TextView;',
      '',
      'import com.dudu.wearlauncher.model.WatchFace;',
      '',
      'import java.util.Calendar;'
    ].filter(function (line) { return line !== null; }).join('\n');

    return [
      'package ' + PKG + ';',
      '',
      imports,
      '',
      '/**',
      ' * ' + (s.name || '未命名表盘') + ' — 由 Lunch 表盘工坊生成。',
      ' * 布局：res/layout/layout_watchface.xml',
      ' */',
      'public class WatchFaceImpl extends WatchFace {',
      '',
      '    private static final String[] WEEK =',
      '            {"SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"};',
      '',
      fields.join('\n'),
      '',
      '    public WatchFaceImpl(Context context) {',
      '        super(context);',
      '    }',
      '',
      '    @Override',
      '    public void initView() {',
      '        LayoutInflater.from(getContext()).inflate(R.layout.layout_watchface, this);',
      finds.join('\n'),
      '    }',
      '',
      '    @Override',
      '    public void updateTime() {',
      '        Calendar cal = Calendar.getInstance();',
      hourDecl,
      timeSet.join('\n'),
      '    }',
      batteryMethod,
      stepMethod,
      '',
      '    private static String pad(int value) {',
      '        return value < 10 ? "0" + value : String.valueOf(value);',
      '    }',
      '}',
      ''
    ].join('\n');
  }

  /* ---------- guide ---------- */

  function guide(s) {
    return [
      'Lunch 表盘接入步骤',
      '==================',
      '',
      '1. 新建 Android 应用工程（包名可自由修改，生成代码里用的是 ' + PKG + '）',
      '',
      '2. app/build.gradle.kts 引入表盘库：',
      '',
      '   dependencies {',
      '       implementation(files("./libs/watchface-dev-utils.aar"))',
      '       implementation("com.blankj:utilcodex:1.31.1")',
      '   }',
      '',
      '3. AndroidManifest.xml 注册占位 Activity（启动器靠它发现表盘）：',
      '',
      '   <activity android:name=".StubActivity" android:exported="true">',
      '       <intent-filter>',
      '           <action android:name="com.dudu.wearlauncher.WATCHFACE" />',
      '           <category android:name="android.intent.category.DEFAULT" />',
      '       </intent-filter>',
      '   </activity>',
      '',
      '4. 放入本页生成的文件：',
      '',
      '   res/xml/watchface_config.xml',
      '   res/layout/layout_watchface.xml',
      '   java/' + PKG.replace(/\./g, '/') + '/WatchFaceImpl.java',
      '',
      '5. 准备图片资源（可先用同尺寸 PNG 占位）：',
      '',
      '   res/drawable/preview.png     表盘预览图',
      '   res/drawable/battery.png     电量图标',
      '   res/drawable/charging.png    充电图标',
      '   res/drawable/steps.png       步数图标',
      '   res/drawable/ornament.png    装饰图（可选）',
      '',
      '6. 编译安装后打开 Lunch：长按表盘 → 添加表盘 → 选择「' + (s.name || '未命名表盘') + '」。',
      '',
      '说明',
      '----',
      '· 表盘就是一个 Android View，布局写法与普通页面一致。',
      '· updateTime() 每分钟回调一次；updateBattery()/updateStep() 由启动器主动调用。',
      '· 当前设计：' + (s.hour24 ? '24 小时制' : '12 小时制')
        + '，电量 ' + Math.round(s.battery) + '%，步数 ' + Math.round(s.steps) + '。',
      '· 颜色、字号、显隐状态都已写入布局，可在 Android Studio 里继续微调。',
      ''
    ].join('\n');
  }

  function files(s) {
    return [
      {
        key: 'config', label: 'watchface_config.xml', file: 'watchface_config.xml', lang: 'xml',
        path: 'res/xml/watchface_config.xml', content: config(s)
      },
      {
        key: 'layout', label: 'layout_watchface.xml', file: 'layout_watchface.xml', lang: 'xml',
        path: 'res/layout/layout_watchface.xml', content: layout(s)
      },
      {
        key: 'java', label: 'WatchFaceImpl.java', file: 'WatchFaceImpl.java', lang: 'java',
        path: 'java/' + PKG.replace(/\./g, '/') + '/WatchFaceImpl.java', content: java(s)
      },
      {
        key: 'guide', label: '接入步骤', file: 'README.txt', lang: 'text',
        path: 'README.txt', content: guide(s)
      }
    ];
  }

  global.LunchCodeGen = { files: files };

})(window);
