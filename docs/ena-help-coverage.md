# E5071C 4K5 模拟功能与原厂帮助对照

「模拟操作」中的「练习设备与原厂帮助」可打开当前菜单对应的 Keysight 帮助。界面和模拟数据可离线使用，打开原厂帮助需要联网。连接面板、校准件和操作手势沿用实拍重建。 [原厂帮助首页](https://helpfiles.keysight.com/csg/e5071c/home.htm)

| 范围 | 可操作内容 | 对照资料 |
| --- | --- | --- |
| Preset 与教学实例 | Preset 恢复 0 dBm、201 点、70 kHz IFBW、S11 Log Mag。4K5 模拟频率边界用选件规格 300 kHz–20 GHz，通用默认表列的 100 kHz 不作为此配置的起始边界。「载入原厂带通练习设置」独立设定 947.5 MHz 中心、200 MHz 跨距、401 点、−10 dBm、10 kHz IFBW、S21。 | [默认设置](https://helpfiles.keysight.com/csg/e5071c/product_information/default_conditions/default_conditions.htm) · [选件](https://helpfiles.keysight.com/csg/e5071c/product_information/options.htm) · [带通示例](https://helpfiles.keysight.com/csg/e5071c/quick_start_guide/measurement_example_of_a_bandpass_filter.htm) |
| Sweep Setup | Power 子菜单、端口功率、耦合、斜率与 RF Out、扫频时间和延时、点数、线性、对数、分段和功率扫频、零跨距。分段表可编辑，频率与点序显示可切换。 | [激励](https://helpfiles.keysight.com/csg/e5071c/measurement/setting_measurement_conditions/setting_stimulus_conditions.htm) · [分段扫描](https://helpfiles.keysight.com/csg/e5071c/measurement/optimizing_measurements/performing_a_segment_by_segment_sweep_segment_sweep.htm) |
| Trigger | 全机触发源和扫描范围、通道的 Hold／Single／Continuous、模拟外部与总线脉冲、逐点采集、平均触发。扫频节奏为演示近似。 | [触发](https://helpfiles.keysight.com/csg/e5071c/measurement/making_measurements/setting_up_the_trigger_and_making_measurements.htm) · [平均触发](https://helpfiles.keysight.com/csg/e5071c/measurement/making_measurements/setting_the_averaging_trigger_function.htm) |
| Meas、Format、Scale、Avg、Display | 16 个 S 参数。幅度、相位、群时延、SWR、Smith 与 Polar 子菜单。按通道保存 IFBW 与平均设置，按迹线设置格式、平滑、尺度、参考位置/值、电气延迟、相位偏移。最多 4 个模拟通道，每通道最多 16 条迹线，支持内存轨迹和复数数据运算。 | [设置作用域](https://helpfiles.keysight.com/csg/e5071c/measurement/setting_measurement_conditions/setting_channels_and_traces.htm) · [格式](https://helpfiles.keysight.com/csg/e5071c/programming/command_reference/command_finder/format.htm) · [平均](https://helpfiles.keysight.com/csg/e5071c/programming/command_reference/command_finder/average.htm) · [显示](https://helpfiles.keysight.com/csg/e5071c/programming/command_reference/command_finder/display.htm) |
| Marker、Analysis | 9 个普通标记和参考标记、最大/最小/目标、带宽、标记转起始/终止/中心、限值线编辑和 PASS／FAIL。限值按格式化响应插值。 | [标记](https://helpfiles.keysight.com/csg/e5071c/measurement/data_analysis/analyzing_data_on_the_trace_using_the_marker.htm) · [限值](https://helpfiles.keysight.com/csg/e5071c/measurement/data_analysis/limit_test.htm) |
| Cal、ECal | 1～4 端口机械校准；配套 N4691B 的直接 1/2 端口和 ECal Assistant 的逐对重接练习。校准按通道和端口覆盖保存，设置变化后显示 Cor、C?、C!、Off 或 ---。校准件采集和校准效应是模拟，预热及真实硬件系数未模拟。 | [校准入口](https://helpfiles.keysight.com/csg/e5071c/measurement/calibration/calibration.htm) · [状态](https://helpfiles.keysight.com/csg/e5071c/measurement/calibration/checking_calibration_status.htm) · [双端口 ECal 助手](https://helpfiles.keysight.com/csg/e5071c/measurement/calibration/calibration_with_ecal_%28electronic_calibration%29/full_3_port_and_full_4_port_calibration_using_2_port_ecal.htm) |
| Save/Recall、System、Macro | State01～State08 会话状态槽，四种存储类型和 Auto Trig Source。可下载模拟 CSV、Touchstone、迹线 PNG。练习宏可加载/运行/中止并引导多端口校准。 | [存储](https://helpfiles.keysight.com/csg/e5071c/measurement/data_output/saving_and_recalling_instrument_state.htm) · [面板](https://helpfiles.keysight.com/csg/e5071c/overview/front_panel_names_and_functions_of_parts.htm) |

支持范围以实际软键为准。当前模型包含带通滤波器、直通、开路电缆、开路、短路、负载六种虚拟被测件。它没有真实固件，也没有采集或控制实机。增强时域分析套件的完整 TDR 工作台、全矩阵夹具嵌入与去嵌、频偏、真实低延迟触发与 I/O 电气时序、ECal 预热与真实校准系数、任意 VBA 执行、SCPI 远控设备和系统维护页面仍未复刻。



## 高级分析

| 菜单 | 可操作内容 | 对照资料 |
| --- | --- | --- |
| Cal → Port Extensions | 各端口同轴延迟、波导延迟和截止频率、直流损耗、单点和双点频变损耗补偿。S11 走同一端口两次，S21 各走一次输入和输出端口。 | [端口延伸与损耗](https://helpfiles.keysight.com/csg/e5071c/measurement/optimizing_measurements/improving_phase_measurement_accuracy.htm) |
| Analysis → Fixture Simulator / Conversion | 对反射 S 参数支持参考阻抗重归一化。可转换为反射、串联传输或并联传输的 Z/Y，也可执行反演或共轭。 | [参数转换](https://helpfiles.keysight.com/csg/e5071c/measurement/data_analysis/performing_parameter_conversion_of_measurement_results.htm) · [夹具仿真](https://helpfiles.keysight.com/csg/e5071c/programming/remote_control/analyzing_data/analysis_using_the_fixture_simulator.htm) |
| Analysis → Transform | Option 010 的带通脉冲、低通阶跃和低通脉冲。低通需等间隔谐波频率点，可用 Set Freq Low Pass 调整。支持窗函数、Kaiser Beta、时间范围、秒轴、标记和 CSV。变换幅值归一化与真机可能不同。 | [时域变换](https://helpfiles.keysight.com/csg/e5071c/measurement_with_options/time_domain_analysis/transformation_to_time_domain.htm) |
| Analysis → Gating | Bandpass 保留门内响应，Notch 抑制门内响应，支持四种门形与最小门宽检查。时间门改变复数频域迹线。门沿采用升余弦近似。 | [时间门](https://helpfiles.keysight.com/csg/e5071c/measurement_with_options/time_domain_analysis/deleting_unnecessary_data_in_time_domain_gating.htm) |

选虚拟被测件 Cable (Open)，保持 S11，在 Transform 中选低通脉冲并按 Set Freq Low Pass。模拟电缆单程延迟为 1.2 ns，开路回波约 2.4 ns。Cal → Port Extensions → Extension Port 1 → Coax. Extension 输入 1.2 ns，再启用 Extensions，可对照回波位置的变化。
