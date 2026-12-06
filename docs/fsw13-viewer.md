# FSW13 三维图册与训练台

打开 `dist/FSW13.html` 即可离线使用。右上角切换中文和英文。面板按键保留实物英文铭文。

| 页面 | 内容 |
| --- | --- |
| 前面板 | 依据所提供照片校正透视后，重建 63 个可点选的三维部件，覆盖功能键、数字与单位键、系统键、旋钮、屏幕、RF 输入和外设接口。点选可阅读用途并打开手册对应页。支持的键可在训练台直接触发。 |
| 后面板 | 依据照片重建 28 个可点选的背板部件，包括系统盘、LAN、显示输出、USB、宽 IF、数字基带、同步、触发、GPIB、AUX、参考和电源。 |
| 爆炸图 | 12 个可点选模块，可旋转、缩放和调整展开量。虚线表示功能连接。模块位置、尺寸、板卡芯片和散热细节均为教学示意。 |
| 模拟操作 | 用按键和软键操作频率、跨度、零跨度、幅度、带宽、触发、迹线、检测器、标记、限值、OBW、信道功率/ACLR、自校准与 CSV 导出。电平、带宽滤波、检测器、触发和自校准采用教学模型。 |
| 5G NR | 提供信号描述、无线帧、触发采集与结果窗导览。尚未实现标准解调、EVM、星座图计算、实机选件验证或实时采样。 |

## 练习

1. 在模拟操作页载入双音练习。按 BW、Res BW，用数字键和单位键在 1 MHz 与 100 kHz 之间切换。窄带宽下观察两峰，按 PEAK SEARCH 读取主峰。
2. 选脉冲 CW，中心设为 1 GHz。按 SPAN、Zero Span。TRIG 选择 External 1，按 RUN SINGLE，使用“外部触发”发送脉冲，完成后导出 CSV。
3. 选 5 MHz 演示信道，按 AUTO SET，再按 MEAS、Channel Power ACLR。MEAS CONFIG 可编辑信道宽度和间隔。频率范围应完整覆盖两个邻道。
4. 把虚拟 RF 输入设为“已断开”，按 SETUP、Alignment、Start Self Alignment。实机操作还须等待预热并移除 RF 输入信号。

## 资料

- [FSW User Manual 1173.9411.02，第 57 版](https://cdn.rohde-schwarz.com.cn/pws/dl_downloads/pdm/cl_manuals/user_manual/1173_9411_01/FSW_UserManual_en_57.pdf)。第 41–42 页自校准，第 44–64 页面板和接口，第 141 页 RBW 示例，第 153–207 页信道功率和 ACLR，第 512 页起触发，第 613 页起迹线检测，第 681 页复位。
- [R&S FSW-K144 5G NR Downlink Measurements](https://www.rohde-schwarz.com/uk/manual/rs-fsw-k144-nr-5g-downlink-measurements-user-manual_78701-539035.html)。
- [R&S FSW Realtime User Manual](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6484_01/FSW_Realtime_UserManual_en_28.pdf)。其通用采集框图用于核对采样和数字处理原理。
- 项目原照保存在 `devices/fsw13-assets`，用于校正布局和确认铭文。离线版展示三维面板与模型渲染封面。

已有公开 GitHub 结果中，[FSW43 SCPI 模拟](https://github.com/javahama-web/pyvisa_SCPI_FSW43_SIM)提供命令参考。检索范围内尚无可直接采用的 FSW13 内部 CAD 或完整训练器。

三维面板支持正视、斜视、旋转和针对选中部件的放大。按键、同轴接头、数字插槽和铭文均由模型绘制。机身尺寸与难以从照片确认的细节为估算值。
