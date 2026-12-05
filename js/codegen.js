/* ============================================================
   Lunch 表盘工坊 — project file generator
   Maps the current design onto Lunch watch-face project files.
   ============================================================ */

(function (global) {
  'use strict';

  const PKG = 'com.dudu.watchface.mine';
  const BUILD = '4';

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

  function indent(lines, spaces) {
    const pad = new Array(spaces + 1).join(' ');
    return lines.map(function (line) { return line ? pad + line : line; });
  }

  /* ---------- watchface_config.xml ---------- */

  function config(s) {
    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · build ' + BUILD + ' -->',
      '<!-- 把 watchface 属性的包名换成你自己的包名 -->',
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

  function batteryCell(fg) {
    return [
      '<LinearLayout',
      '    android:id="@+id/cell_battery"',
      '    android:layout_width="0dp"',
      '    android:layout_height="wrap_content"',
      '    android:layout_weight="1"',
      '    android:gravity="center"',
      '    android:orientation="horizontal">',
      '',
      '    <ImageView',
      '        android:id="@+id/iv_battery"',
      '        android:layout_width="18dp"',
      '        android:layout_height="18dp"',
      '        android:contentDescription="@null"',
      '        android:src="@drawable/battery" />',
      '',
      '    <TextView',
      '        android:id="@+id/tv_battery"',
      '        android:layout_width="wrap_content"',
      '        android:layout_height="wrap_content"',
      '        android:layout_marginStart="6dp"',
      '        android:text="86%"',
      '        android:textColor="' + fg + '"',
      '        android:textSize="20sp" />',
      '</LinearLayout>'
    ];
  }

  function stepsCell(fg) {
    return [
      '<LinearLayout',
      '    android:id="@+id/cell_steps"',
      '    android:layout_width="0dp"',
      '    android:layout_height="wrap_content"',
      '    android:layout_weight="1"',
      '    android:gravity="center"',
      '    android:orientation="horizontal">',
      '',
      '    <ImageView',
      '        android:id="@+id/iv_step"',
      '        android:layout_width="18dp"',
      '        android:layout_height="18dp"',
      '        android:contentDescription="@null"',
      '        android:src="@drawable/steps" />',
      '',
      '    <TextView',
      '        android:id="@+id/tv_step"',
      '        android:layout_width="wrap_content"',
      '        android:layout_height="wrap_content"',
      '        android:layout_marginStart="6dp"',
      '        android:text="6432"',
      '        android:textColor="' + fg + '"',
      '        android:textSize="20sp" />',
      '</LinearLayout>'
    ];
  }

  function dateCell(fg) {
    return [
      '<FrameLayout',
      '    android:id="@+id/cell_date"',
      '    android:layout_width="0dp"',
      '    android:layout_height="match_parent"',
      '    android:layout_weight="1">',
      '',
      '    <TextView',
      '        android:id="@+id/tv_date"',
      '        android:layout_width="wrap_content"',
      '        android:layout_height="wrap_content"',
      '        android:layout_gravity="center"',
      '        android:text="01-01"',
      '        android:textColor="' + fg + '"',
      '        android:textSize="22sp" />',
      '</FrameLayout>'
    ];
  }

  function weekCell(fg) {
    return [
      '<FrameLayout',
      '    android:id="@+id/cell_week"',
      '    android:layout_width="0dp"',
      '    android:layout_height="match_parent"',
      '    android:layout_weight="1">',
      '',
      '    <TextView',
      '        android:id="@+id/tv_week"',
      '        android:layout_width="wrap_content"',
      '        android:layout_height="wrap_content"',
      '        android:layout_gravity="center"',
      '        android:text="MON"',
      '        android:textColor="' + fg + '"',
      '        android:textSize="19sp" />',
      '</FrameLayout>'
    ];
  }

  function cellDivider(fg) {
    return [
      '<View',
      '    android:layout_width="1dp"',
      '    android:layout_height="30dp"',
      '    android:background="' + fg + '" />'
    ];
  }

  function rule(fg) {
    return [
      '    <View',
      '        android:layout_width="match_parent"',
      '        android:layout_height="1dp"',
      '        android:background="' + fg + '" />',
      ''
    ];
  }

  function layout(s) {
    const fg = androidColor(s.fg);
    const bg = color(s.bg);
    const timeSize = Math.round(64 * s.timeScale);
    const fontLine = s.timeStyle === 'mono'
      ? '\n            android:fontFamily="monospace"'
      : s.timeStyle === 'sans'
        ? '\n            android:fontFamily="sans-serif-light"'
        : '';

    const topVisible = s.showBattery || s.showSteps;
    const bottomVisible = s.showDate || s.showWeek;
    const ornamentVisible = s.showOrnament && s.ornament !== 'none';

    const topCells = [];
    if (s.showBattery) {
      topCells.push.apply(topCells, indent(batteryCell(fg), 8));
    }
    if (s.showBattery && s.showSteps) {
      topCells.push('');
      topCells.push.apply(topCells, indent(cellDivider(fg), 8));
      topCells.push('');
    }
    if (s.showSteps) {
      topCells.push.apply(topCells, indent(stepsCell(fg), 8));
    }

    const bottomCells = [];
    if (s.showDate) {
      bottomCells.push.apply(bottomCells, indent(dateCell(fg), 8));
    }
    if (s.showDate && s.showWeek) {
      bottomCells.push('');
      bottomCells.push.apply(bottomCells, indent(cellDivider(fg), 8));
      bottomCells.push('');
    }
    if (s.showWeek) {
      bottomCells.push.apply(bottomCells, indent(weekCell(fg), 8));
    }

    const lines = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · layout_watchface.xml · build ' + BUILD + ' -->',
      '<!-- 未启用的控件不会出现在这里；颜色和字号按当前设计生成 -->',
      '<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:layout_width="match_parent"',
      '    android:layout_height="match_parent"',
      '    android:background="' + bg + '"',
      '    android:orientation="vertical">',
      ''
    ];

    if (topVisible) {
      lines.push('    <!-- 顶部信息条：电量 / 步数 -->');
      lines.push('    <LinearLayout');
      lines.push('        android:layout_width="match_parent"');
      lines.push('        android:layout_height="64dp"');
      lines.push('        android:gravity="center_vertical"');
      lines.push('        android:orientation="horizontal">');
      lines.push('');
      lines.push.apply(lines, topCells);
      lines.push('    </LinearLayout>');
      lines.push('');
      lines.push.apply(lines, rule(fg));
    }

    lines.push('    <!-- 中部：时间 -->');
    lines.push('    <FrameLayout');
    lines.push('        android:layout_width="match_parent"');
    lines.push('        android:layout_height="0dp"');
    lines.push('        android:layout_weight="1">');
    lines.push('');
    lines.push('        <TextView');
    lines.push('            android:id="@+id/tv_time"');
    lines.push('            android:layout_width="wrap_content"');
    lines.push('            android:layout_height="wrap_content"');
    lines.push('            android:layout_gravity="center"');
    lines.push('            android:text="12:00"');
    lines.push('            android:textColor="' + fg + '"');
    lines.push('            android:textSize="' + timeSize + 'sp"' + fontLine + ' />');

    if (ornamentVisible) {
      lines.push('');
      lines.push('        <ImageView');
      lines.push('            android:id="@+id/iv_ornament"');
      lines.push('            android:layout_width="72dp"');
      lines.push('            android:layout_height="48dp"');
      lines.push('            android:layout_gravity="top|end"');
      lines.push('            android:layout_marginTop="6dp"');
      lines.push('            android:layout_marginEnd="22dp"');
      lines.push('            android:contentDescription="@null"');
      lines.push('            android:src="@drawable/ornament" />');
    }

    lines.push('    </FrameLayout>');
    lines.push('');

    if (bottomVisible) {
      lines.push.apply(lines, rule(fg));
      lines.push('    <!-- 底部信息条：日期 / 星期 -->');
      lines.push('    <LinearLayout');
      lines.push('        android:layout_width="match_parent"');
      lines.push('        android:layout_height="64dp"');
      lines.push('        android:gravity="center_vertical"');
      lines.push('        android:orientation="horizontal">');
      lines.push('');
      lines.push.apply(lines, bottomCells);
      lines.push('    </LinearLayout>');
    }

    lines.push('</LinearLayout>');
    lines.push('');
    return lines.join('\n');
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
      ' * ' + (s.name || '未命名表盘') + ' — 由 Lunch 表盘工坊生成（build ' + BUILD + '）。',
      ' *',
      ' * 注意：package 要改成你自己工程的包名，',
      ' * 同时把 res/xml/watchface_config.xml 里 watchface 属性的包名一起改掉，',
      ' * 否则 Lunch 无法实例化这个表盘。',
      ' *',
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
      '0. 先把包名换成自己的！',
      '',
      '   生成的代码用的是占位包名 ' + PKG + '，必须改成你自己工程的包名，',
      '   而且要改两个地方，否则启动器找不到表盘：',
      '',
      '   a) WatchFaceImpl.java 第一行：package 你的包名;',
      '   b) res/xml/watchface_config.xml：watchface="你的包名.WatchFaceImpl"',
      '',
      '1. 新建 Android 应用工程（包名用你自己的）',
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
      '   java/' + PKG.replace(/\./g, '/') + '/WatchFaceImpl.java（记得改包名和目录）',
      '',
      '5. 准备图片资源（只放用到的）：',
      '',
      '   res/drawable/preview.png     表盘预览图',
      s.showBattery ? '   res/drawable/battery.png     电量图标' : null,
      s.showBattery ? '   res/drawable/charging.png    充电图标' : null,
      s.showSteps ? '   res/drawable/steps.png       步数图标' : null,
      (s.showOrnament && s.ornament !== 'none') ? '   res/drawable/ornament.png    装饰图' : null,
      '',
      '6. 编译安装后打开 Lunch：长按表盘 → 添加表盘 → 选择「' + (s.name || '未命名表盘') + '」。',
      '',
      '说明',
      '----',
      '· 表盘就是一个 Android View，布局写法与普通页面一致。',
      '· updateTime() 每分钟回调一次；updateBattery()/updateStep() 由启动器主动调用。',
      '· 当前设计：' + (s.hour24 ? '24 小时制' : '12 小时制')
        + '，电量 ' + Math.round(s.battery) + '%，步数 ' + Math.round(s.steps) + '。',
      '· 页面里关掉的控件不会出现在 layout 中，想加回来在布局里补对应 View 即可。',
      ''
    ].filter(function (line) { return line !== null; }).join('\n');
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

  global.LunchCodeGen = { files: files, version: BUILD };

})(window);
