/* ============================================================
   Lunch 表盘工坊 — project file generator (free canvas)
   ============================================================ */

(function (global) {
  'use strict';

  const PKG = 'com.dudu.watchface.mine';
  const BUILD = '10';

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

  function sampleText(w, state) {
    if (!global.LunchFace) return '';
    return global.LunchFace.textOf(w, state, new Date(2026, 11, 5, 12, 0, 0));
  }

  function camel(id) {
    return id.replace(/_([a-z0-9])/g, function (m, c) { return c.toUpperCase(); });
  }

  function fontFamily(w) {
    if (w.font === 'mono') return 'monospace';
    if (w.font === 'serif') return 'serif';
    if (w.font === 'sans') return 'sans-serif';
    return null;
  }

  function bgColor(state) {
    return color((state.bg && state.bg.color) || '#000000');
  }

  /* ---------- background drawable ---------- */

  function gradientDrawable(state) {
    const a = Math.round(((state.bg.angle || 135) / 45)) * 45 % 360;
    const angle = (360 - a) % 360;
    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · face_bg.xml · build ' + BUILD + ' -->',
      '<shape xmlns:android="http://schemas.android.com/apk/res/android">',
      '    <gradient',
      '        android:angle="' + angle + '"',
      '        android:endColor="' + color(state.bg.color2) + '"',
      '        android:startColor="' + bgColor(state) + '"',
      '        android:type="linear" />',
      '</shape>',
      ''
    ].join('\n');
  }

  /* ---------- widget xml ---------- */

  function widgetLines(w, state) {
    const colorValue = androidColor(w.color || state.fg);
    const x = Math.round(w.x);
    const y = Math.round(w.y);
    const L = [];

    const align = w.align || '';
    const alignH = align.indexOf('h') >= 0;
    const alignV = align.indexOf('v') >= 0;
    const gravity = alignH && alignV ? 'center'
      : alignH ? 'center_horizontal'
        : alignV ? 'center_vertical'
          : 'top|start';
    const margins = [];
    if (!alignH) margins.push('    android:layout_marginLeft="' + x + 'dp"');
    if (!alignV) margins.push('    android:layout_marginTop="' + y + 'dp"');

    if (w.type === 'line') {
      L.push('<View');
      L.push('    android:id="@+id/' + w.id + '"');
      L.push('    android:layout_width="' + Math.max(1, Math.round(w.length)) + 'dp"');
      L.push('    android:layout_height="' + Math.max(1, Math.round(w.size)) + 'dp"');
      L.push('    android:layout_gravity="' + gravity + '"');
      L.push.apply(L, margins);
      L.push('    android:background="' + colorValue + '" />');
      return L;
    }

    if (w.type === 'batteryIcon' || w.type === 'stepsIcon' || w.type === 'ornament') {
      const src = w.type === 'batteryIcon' ? 'battery' : w.type === 'stepsIcon' ? 'steps' : 'ornament';
      L.push('<ImageView');
      L.push('    android:id="@+id/' + w.id + '"');
      L.push('    android:layout_width="' + Math.round(w.size) + 'dp"');
      L.push('    android:layout_height="' + Math.round(w.size) + 'dp"');
      L.push('    android:layout_gravity="' + gravity + '"');
      L.push.apply(L, margins);
      L.push('    android:contentDescription="@null"');
      L.push('    android:src="@drawable/' + src + '" />');
      return L;
    }

    const family = fontFamily(w);
    const textSize = Math.max(1, Math.round(w.size * 0.74));
    const spacing = (!family || w.font === 'segment' || !w.tracking) ? 0 : w.tracking / w.size;

    L.push('<TextView');
    L.push('    android:id="@+id/' + w.id + '"');
    L.push('    android:layout_width="wrap_content"');
    L.push('    android:layout_height="wrap_content"');
    L.push('    android:layout_gravity="' + gravity + '"');
    L.push.apply(L, margins);
    if (family) L.push('    android:fontFamily="' + family + '"');
    L.push('    android:includeFontPadding="false"');
    if (spacing > 0) L.push('    android:letterSpacing="' + spacing.toFixed(3) + '"');
    L.push('    android:text="' + escXml(sampleText(w, state)) + '"');
    L.push('    android:textColor="' + colorValue + '"');
    L.push('    android:textSize="' + textSize + 'sp"' + ((w.weight || 400) >= 600 ? '\n    android:textStyle="bold"' : '') + ' />');

    if (w.font === 'segment') {
      L.splice(0, 0, '<!-- 七段数字：把 DS-DIGI 字体放进 assets/fonts，用 Typeface 设置到 ' + w.id + ' -->');
    }
    return L;
  }

  /* ---------- layout ---------- */

  function layout(state) {
    const bg = state.bg || { type: 'solid' };
    const bgAttr = (bg.type === 'gradient' || bg.type === 'image')
      ? '@drawable/face_bg'
      : bgColor(state);

    const lines = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · layout_watchface.xml · build ' + BUILD + ' -->',
      '<!-- 坐标即 dp：' + (state.canvas ? state.canvas.w + ' × ' + state.canvas.h : '320 × 320') + ' 画布；居中控件用 layout_gravity，其余用 margin -->',
      bg.type === 'image' ? '<!-- 背景图：把图片保存为 res/drawable/face_bg.png -->' : null,
      '<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:layout_width="match_parent"',
      '    android:layout_height="match_parent"',
      '    android:background="' + bgAttr + '">',
      ''
    ].filter(function (l) { return l !== null; });

    state.widgets.forEach(function (w) {
      widgetLines(w, state).forEach(function (line) {
        lines.push('    ' + line);
      });
      lines.push('');
    });

    lines.push('</FrameLayout>');
    lines.push('');
    return lines.join('\n');
  }

  /* ---------- java ---------- */

  function java(state) {
    const widgets = state.widgets || [];
    const texts = widgets.filter(function (w) {
      return ['time', 'battery', 'steps', 'date', 'week', 'text'].indexOf(w.type) >= 0;
    });
    const images = widgets.filter(function (w) {
      return ['batteryIcon', 'stepsIcon', 'ornament'].indexOf(w.type) >= 0;
    });

    const timeWidgets = texts.filter(function (w) { return w.type === 'time'; });
    const batteryWidgets = texts.filter(function (w) { return w.type === 'battery'; });
    const stepWidgets = texts.filter(function (w) { return w.type === 'steps'; });
    const dateWidgets = texts.filter(function (w) { return w.type === 'date'; });
    const weekWidgets = texts.filter(function (w) { return w.type === 'week'; });
    const batteryIcons = images.filter(function (w) { return w.type === 'batteryIcon'; });

    const fields = [];
    texts.forEach(function (w) { fields.push('    private TextView ' + camel(w.id) + ';'); });
    images.forEach(function (w) { fields.push('    private ImageView ' + camel(w.id) + ';'); });

    const finds = [];
    texts.forEach(function (w) { finds.push('        ' + camel(w.id) + ' = findViewById(R.id.' + w.id + ');'); });
    images.forEach(function (w) { finds.push('        ' + camel(w.id) + ' = findViewById(R.id.' + w.id + ');'); });
    batteryIcons.forEach(function (w) {
      finds.push('        ' + camel(w.id) + '.setImageResource(R.drawable.battery);');
    });

    const timeSets = [];
    if (timeWidgets.length) {
      timeSets.push('        String hourText = pad(hour);');
      timeSets.push('        String minuteText = pad(cal.get(Calendar.MINUTE));');
      if (state.showSeconds) {
        timeSets.push('        String secondText = pad(cal.get(Calendar.SECOND)); // updateTime 每分钟一次，显示秒需自己用 Handler 每秒调用');
        timeWidgets.forEach(function (w) {
          timeSets.push('        ' + camel(w.id) + '.setText(hourText + ":" + minuteText + ":" + secondText);');
        });
      } else {
        timeWidgets.forEach(function (w) {
          timeSets.push('        ' + camel(w.id) + '.setText(hourText + ":" + minuteText);');
        });
      }
    }
    if (dateWidgets.length) {
      timeSets.push('        String dateText = pad(cal.get(Calendar.MONTH) + 1) + "-" + pad(cal.get(Calendar.DAY_OF_MONTH));');
      dateWidgets.forEach(function (w) { timeSets.push('        ' + camel(w.id) + '.setText(dateText);'); });
    }
    if (weekWidgets.length) {
      timeSets.push('        String weekText = WEEK[cal.get(Calendar.DAY_OF_WEEK) - 1];');
      weekWidgets.forEach(function (w) { timeSets.push('        ' + camel(w.id) + '.setText(weekText);'); });
    }

    const hourDecl = state.hour24
      ? ['        int hour = cal.get(Calendar.HOUR_OF_DAY);']
      : ['        int hour = cal.get(Calendar.HOUR);', '        if (hour == 0) hour = 12;'];

    const batteryLines = [];
    if (batteryWidgets.length || batteryIcons.length) {
      batteryLines.push('');
      batteryLines.push('    @Override');
      batteryLines.push('    public void updateBattery(int level, int status) {');
      batteryWidgets.forEach(function (w) {
        batteryLines.push('        ' + camel(w.id) + '.setText(level + "%");');
      });
      if (batteryIcons.length) {
        batteryLines.push('        boolean charging = status == BatteryManager.BATTERY_STATUS_CHARGING;');
        batteryIcons.forEach(function (w) {
          batteryLines.push('        ' + camel(w.id) + '.setImageResource(charging ? R.drawable.charging : R.drawable.battery);');
        });
      }
      batteryLines.push('    }');
    }
    const batteryMethod = batteryLines.join('\n');

    const stepMethod = stepWidgets.length ? [
      '',
      '    @Override',
      '    public void updateStep(int step) {',
      stepWidgets.map(function (w) {
        return '        ' + camel(w.id) + '.setText(String.valueOf(step));';
      }).join('\n'),
      '    }'
    ].join('\n') : '';

    const needBatteryManager = batteryWidgets.length > 0 || batteryIcons.length > 0;
    const needImageView = images.length > 0;
    const segWidgets = texts.filter(function (w) { return w.font === 'segment'; });
    const needTypeface = segWidgets.length > 0;

    const imports = [
      'import android.content.Context;',
      needTypeface ? 'import android.graphics.Typeface;' : null,
      needBatteryManager ? 'import android.os.BatteryManager;' : null,
      'import android.view.LayoutInflater;',
      needImageView ? 'import android.widget.ImageView;' : null,
      'import android.widget.TextView;',
      '',
      'import com.dudu.wearlauncher.model.WatchFace;',
      '',
      'import java.util.Calendar;'
    ].filter(function (l) { return l !== null; }).join('\n');

    const body = [
      'package ' + PKG + ';',
      '',
      imports,
      '',
      '/**',
      ' * ' + (state.name || '未命名表盘') + ' — 由 Lunch 表盘工坊生成（build ' + BUILD + '）。',
      ' *',
      ' * 注意：package 要改成你自己工程的包名，',
      ' * 同时把 res/xml/watchface_config.xml 里 watchface 属性的包名一起改掉。',
      ' *',
      ' * 布局：res/layout/layout_watchface.xml',
      ' */',
      'public class WatchFaceImpl extends WatchFace {',
      '',
      '    private static final String[] WEEK =',
      '            {"SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"};',
      ''
    ];

    if (fields.length) {
      body.push(fields.join('\n'));
      body.push('');
    }

    body.push('    public WatchFaceImpl(Context context) {');
    body.push('        super(context);');
    body.push('    }');
    body.push('');
    body.push('    @Override');
    body.push('    public void initView() {');
    body.push('        LayoutInflater.from(getContext()).inflate(R.layout.layout_watchface, this);');
    if (finds.length) body.push(finds.join('\n'));
    segWidgets.forEach(function (w) {
      body.push('        applySegmentFont(' + camel(w.id) + ');');
    });
    body.push('    }');

    if (timeWidgets.length || dateWidgets.length || weekWidgets.length) {
      body.push('');
      body.push('    @Override');
      body.push('    public void updateTime() {');
      body.push('        Calendar cal = Calendar.getInstance();');
      if (timeWidgets.length) body.push(hourDecl.join('\n'));
      body.push(timeSets.join('\n'));
      body.push('    }');
    }

    if (batteryMethod) body.push(batteryMethod);
    if (stepMethod) body.push(stepMethod);

    if (needTypeface) {
      body.push('');
      body.push('    /** 七段字体放在 assets/fonts/DS-DIGI-1.ttf；没放时会自动回退系统字体 */');
      body.push('    private void applySegmentFont(TextView view) {');
      body.push('        try {');
      body.push('            Typeface tf = Typeface.createFromAsset(getContext().getAssets(), "fonts/DS-DIGI-1.ttf");');
      body.push('            view.setTypeface(tf);');
      body.push('        } catch (Exception ignored) {');
      body.push('            // 没有字体文件也能正常显示，只是变成普通字体');
      body.push('        }');
      body.push('    }');
    }

    body.push('');
    body.push('    private static String pad(int value) {');
    body.push('        return value < 10 ? "0" + value : String.valueOf(value);');
    body.push('    }');
    body.push('}');
    body.push('');

    return body.join('\n');
  }

  /* ---------- config ---------- */

  function config(state) {
    return [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- 由 Lunch 表盘工坊生成 · build ' + BUILD + ' -->',
      '<!-- 把 watchface 属性的包名换成你自己的包名 -->',
      '<config',
      '    preview="@drawable/preview"',
      '    name="' + escXml(state.name || '未命名表盘') + '"',
      '    watchface="' + PKG + '.WatchFaceImpl"',
      '    settings_activity=""',
      '/>',
      ''
    ].join('\n');
  }

  /* ---------- assets guide ---------- */

  function assets(state) {
    const widgets = state.widgets || [];
    const bg = state.bg || { type: 'solid' };

    const seg = widgets.filter(function (w) { return w.font === 'segment'; });
    const iconOf = function (type) {
      return widgets.filter(function (w) { return w.type === type; })[0];
    };
    const batteryIcon = iconOf('batteryIcon');
    const stepsIcon = iconOf('stepsIcon');
    const ornament = iconOf('ornament');

    const names = {
      time: '时间', battery: '电量', steps: '步数', date: '日期', week: '星期',
      text: '文本', batteryIcon: '电量图标', stepsIcon: '步数图标', ornament: '装饰', line: '分割线'
    };

    const L = [];
    const add = function (s) { L.push(s); };

    add('素材与字体说明');
    add('================');
    add('');
    add('导出的文件只有布局 / 配置 / Java，字体和图片需要你自己补进工程。');
    add('');

    add('一、字体');
    add('--------');
    if (seg.length) {
      add('这份设计用到七段数码字体的控件：');
      seg.forEach(function (w) {
        add('  · ' + w.id + '（' + (names[w.type] || w.type) + '）');
      });
      add('');
      add('七段字体不是系统字体，要放文件：');
      add('  1. 把字体（例如 DS-DIGI-1.ttf）放到：');
      add('     app/src/main/assets/fonts/DS-DIGI-1.ttf');
      add('  2. 代码里这样引用（生成的 WatchFaceImpl 已经写好 applySegmentFont，可直接用）：');
      add('       Typeface tf = Typeface.createFromAsset(getContext().getAssets(), "fonts/DS-DIGI-1.ttf");');
      add('       tvTime1.setTypeface(tf);');
      add('  3. 想换字体文件名，改 applySegmentFont 里的路径即可。');
      add('  4. 没放字体文件时会 catch 住并回退系统字体，不会崩溃。');
      add('  5. XML 里的 textSize 是按普通字体估的，套上七段字体后可以再微调 1~4sp。');
    } else {
      add('这份设计没有用到七段字体。');
    }
    add('');
    add('其他字体是系统自带的，不用放文件：');
    add('  mono  → android:fontFamily="monospace"');
    add('  sans  → android:fontFamily="sans-serif"');
    add('  serif → android:fontFamily="serif"');
    add('');

    add('二、图片');
    add('--------');
    const imgs = [];
    if (batteryIcon) imgs.push(['battery.png', '电量图标', batteryIcon.size]);
    if (batteryIcon) imgs.push(['charging.png', '充电图标', batteryIcon.size]);
    if (stepsIcon) imgs.push(['steps.png', '步数图标', stepsIcon.size]);
    if (ornament) imgs.push(['ornament.png', '装饰图', ornament.size]);
    imgs.push(['preview.png', '表盘预览图', Math.max(state.canvas.w, state.canvas.h)]);
    if (bg.type === 'image') imgs.push(['face_bg.png', '背景图', Math.max(state.canvas.w, state.canvas.h)]);

    if (imgs.length) {
      add('布局 / 配置里引用到的 drawable：');
      imgs.forEach(function (item) {
        const px = Math.round(item[2] * 3);
        add('  ' + item[0].padEnd(14) + item[1] + '   建议 ' + Math.round(item[2]) + 'dp（3x 约 ' + px + '×' + px + 'px）');
      });
    }
    add('');
    add('放文件：');
    add('  app/src/main/res/drawable/xxx.png');
    add('  （文件名必须全小写，不能有中文、空格、短横线，只能用下划线）');
    add('');
    add('引用方式：');
    add('  · 布局里写的是 @drawable/battery 这种名字，换图保持同名即可；');
    add('    想换名字就去 layout_watchface.xml 里改 @drawable/xxx。');
    add('  · 代码里用 R.drawable.battery 引用。');
    add('  · preview.png 可以直接用本页「下载 PNG」导出的图，改个名就行。');
    if (bg.type === 'image') {
      add('  · face_bg.png 只在「图片背景」时使用，尺寸按画布 ' + state.canvas.w + '×' + state.canvas.h + 'dp 准备。');
    }
    if (bg.type === 'gradient') {
      add('  · 渐变背景已经生成了 res/drawable/face_bg.xml，不用图片。');
    }
    add('');

    add('三、检查清单');
    add('------------');
    add('[ ] 包名改成自己的（WatchFaceImpl.java + watchface_config.xml）');
    if (seg.length) add('[ ] 放好七段字体 assets/fonts/DS-DIGI-1.ttf');
    if (imgs.length) add('[ ] 放好上面列出的图片到 res/drawable/');
    add('[ ] 编译安装，在 Lunch 里长按表盘 → 添加表盘');
    add('');

    return L.join('\n');
  }

  /* ---------- guide ---------- */

  function guide(state) {
    const widgets = state.widgets || [];
    const has = function (type) {
      return widgets.some(function (w) { return w.type === type; });
    };
    const segCount = widgets.filter(function (w) { return w.font === 'segment'; }).length;
    const bg = state.bg || { type: 'solid' };

    const res = [
      '   res/drawable/preview.png     表盘预览图（导出 PNG 改名即可）'
    ];
    if (bg.type === 'gradient') res.push('   res/drawable/face_bg.xml     渐变背景（本页生成）');
    if (bg.type === 'image') res.push('   res/drawable/face_bg.png     背景图（自己放进去）');
    if (has('battery') || has('batteryIcon')) res.push('   res/drawable/battery.png     电量图标');
    if (has('batteryIcon')) res.push('   res/drawable/charging.png    充电图标');
    if (has('stepsIcon')) res.push('   res/drawable/steps.png       步数图标');
    if (has('ornament')) res.push('   res/drawable/ornament.png    装饰图');

    return [
      'Lunch 表盘接入步骤',
      '==================',
      '',
      '0. 先把包名换成自己的！',
      '',
      '   生成代码用的是占位包名 ' + PKG + '，必须改成你自己工程的包名，',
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
      bg.type === 'gradient' ? '   res/drawable/face_bg.xml' : null,
      '   java/' + PKG.replace(/\./g, '/') + '/WatchFaceImpl.java（记得改包名和目录）',
      '',
      '5. 准备图片与字体资源（不会自动带上，需要自己放）：',
      '',
      res.join('\n'),
      segCount ? '   app/src/main/assets/fonts/DS-DIGI-1.ttf   七段数码字体（用了 ' + segCount + ' 个七段控件）' : null,
      '',
      '   图片放到 res/drawable/，文件名全小写；',
      '   字体放到 assets/fonts/，代码里用 Typeface.createFromAsset 引用（生成代码已写好）。',
      '   详细说明见「素材说明」标签。',
      '',
      '6. 编译安装后打开 Lunch：长按表盘 → 添加表盘 → 选择「' + (state.name || '未命名表盘') + '」。',
      '',
      '布局说明',
      '--------',
      '· 画布 ' + (state.canvas ? state.canvas.w + ' × ' + state.canvas.h : '320 × 320') + ' dp，导出的 layout_marginLeft/Top 就是画布里的 X/Y。',
      '· 居中的控件用 layout_gravity="center / center_horizontal / center_vertical" 定位，',
      '  不带 margin，所以在不同分辨率的表盘上依然左右对称。',
      '· 没有居中的控件按绝对坐标（margin）摆放，拖动改的就是这两个值。',
      '· 七段数码是自定义字体渲染，工程里需要自己放 DS-DIGI 并在代码里 setTypeface。',
      '· 当前共 ' + widgets.length + ' 个控件。',
      ''
    ].filter(function (l) { return l !== null; }).join('\n');
  }

  /* ---------- files ---------- */

  function files(state) {
    const list = [
      {
        key: 'config', label: 'watchface_config.xml', file: 'watchface_config.xml', lang: 'xml',
        path: 'res/xml/watchface_config.xml', content: config(state)
      },
      {
        key: 'layout', label: 'layout_watchface.xml', file: 'layout_watchface.xml', lang: 'xml',
        path: 'res/layout/layout_watchface.xml', content: layout(state)
      },
      {
        key: 'java', label: 'WatchFaceImpl.java', file: 'WatchFaceImpl.java', lang: 'java',
        path: 'java/' + PKG.replace(/\./g, '/') + '/WatchFaceImpl.java', content: java(state)
      }
    ];

    if (state.bg && state.bg.type === 'gradient') {
      list.push({
        key: 'bg', label: 'face_bg.xml', file: 'face_bg.xml', lang: 'xml',
        path: 'res/drawable/face_bg.xml', content: gradientDrawable(state)
      });
    }

    list.push({
      key: 'assets', label: '素材说明', file: 'README-assets.txt', lang: 'text',
      path: 'README-assets.txt', content: assets(state)
    });

    list.push({
      key: 'guide', label: '接入步骤', file: 'README.txt', lang: 'text',
      path: 'README.txt', content: guide(state)
    });

    return list;
  }

  global.LunchCodeGen = { files: files, version: BUILD };

})(window);
