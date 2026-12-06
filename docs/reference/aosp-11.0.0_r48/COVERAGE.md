# AOSP 真源覆盖清单（第 50 轮全量审计）

比对基线：
- A11 = `aosp-mirror/platform_frameworks_base` @ `android-11.0.0_r48`
- A8.1 = 同仓库 @ `android-8.1.0_r1`
- 目录：`core/res/res/{drawable,anim,interpolator,color}/`
- 机器可读版本：`COVERAGE.json`；断言由 `npm run verify:audit` 复跑。

## 当前状态

| 项 | 数量 |
|---|---:|
| A11 真源副本 | **31** |
| A8.1 对照副本（`*.android-8.1.0_r1.xml`） | **31** |
| A8.1↔A11 逐字节一致 | **30** |
| 实质差异 | **1**（`switch_track_material.xml`） |
| 404 假文件 / 缺对照 / 空文件 | **0** |

早期按猜测文件名下载失败留下的 4 份 `404: Not Found` 空壳已删除；
补入 2 份真实 interpolator、19 份缺失的 A8.1 对照，并单独补了
`res/color/switch_track_material.xml` 的对照（本地为区分同名 drawable，
存作 `switch_track_material.color.xml`）。

## 唯一差异：`switch_track_material.xml`

A8.1（`res/drawable/switch_track_material.xml`）是**颜色状态表**：

```xml
<selector>
    <item android:state_enabled="false" android:color="?attr/colorForeground"
          android:alpha="?attr/disabledAlpha" />
    <item android:state_checked="true" android:color="?attr/colorControlActivated" />
    <item android:color="?attr/colorForeground" />
</selector>
```

A11 同路径改成了**定义形状的 layer-list drawable**：

```xml
<layer-list>
    <item android:gravity="center_vertical|fill_horizontal"
          android:start="4dp" android:end="4dp">
        <shape android:shape="rectangle" android:tint="@color/switch_track_material">
            <corners android:radius="7dp" />
            <solid android:color="@color/white_disabled_material" />
            <size android:height="14dp" />
        </shape>
    </item>
</layer-list>
```

即 A11 才明确给出第 46 轮项目采用的 **14dp 高 / 7dp 圆角 / 4dp 内缩**轨道几何。
A8.1 的颜色逻辑仍在 `res/color/switch_track_material.xml`（本地 `.color.xml`），
**那份两代逐字节一致**。

**口径更正**：此前 README / 中文速览 / 各轮报告里「AOSP 8.1 与 Android 11 的
开关 / 勾选控件几何与动画资源逐字节一致」属于过度概括。准确说法是：

> 31 份中 30 份逐字节一致；勾选 / 单选的全部 vector 与动画资源一致（故
> CheckBox / RadioButton 两代共用同一套 framework 实现）；唯一差异是开关轨道
> drawable，项目按 A11 几何实现。

该差异不影响第 49 轮的形状结论（CheckBox / RadioButton 形状来自
`btn_checkbox_*` / `btn_radio_*`，两组全部一致）。

## 早期误命名的 4 份 404 文件

AOSP `res/interpolator/` 下真实只有 6 个相关 interpolator：

```
btn_checkbox_checked_mtrl_animation_interpolator_{0,1}.xml
btn_checkbox_unchecked_mtrl_animation_interpolator_{0,1}.xml
btn_radio_to_off_mtrl_animation_interpolator_0.xml
btn_radio_to_on_mtrl_animation_interpolator_0.xml
```

早期误以为每个 `*_animation.xml` 都有配套的 `_interpolator_0.xml`，
按动画名拼出 4 个不存在的路径，把 404 页面存成了「真源」。已删除，
并补入上面后 2 个真实文件（A11 + A8.1 各一份）。

## 套件证据文件命名约定

`docs/verify-*.json` **按套件命名**，文件名里的轮次号表示该套件**首次引入**
的轮次，内容始终为最近一次**生产子路径**（`127.0.0.1:5301/md1-md2-port/`）
运行结果。例如 `verify-r48-checkbox.json` 现在装的是第 49 轮重写后的
85 项脚本输出，不是第 48 轮的 61 项。这是既有约定，不是错配。
`verify-r42.json` / `verify-r43.json` 是早期无 `checks` 数组的历史格式，
保留原貌，不计入合计。
