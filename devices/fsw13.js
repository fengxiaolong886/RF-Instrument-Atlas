export const manual = 'https://cdn.rohde-schwarz.com.cn/pws/dl_downloads/pdm/cl_manuals/user_manual/1173_9411_01/FSW_UserManual_en_57.pdf';
export const nrManual = 'https://www.rohde-schwarz.com/uk/manual/rs-fsw-k144-nr-5g-downlink-measurements-user-manual_78701-539035.html';
const map = (data,page,kind) => data.map(([id,label,x,y,zh,en,p=page])=>({id,label,x,y,zh,en,page:p,kind}));
export const functionKeys = map([
['freq','FREQ / CHANNEL',995,128,'设置中心、起止频率。','Set center, start and stop frequencies.',474],
['span','SPAN',1043,132,'设置扫频跨度；零跨度观察时域幅度。','Set sweep span; zero span displays amplitude over time.',474],
['ampt','AMPT / SCALE',1090,135,'设置参考电平、刻度和输入衰减。','Set reference level, scaling and input attenuation.',482],
['auto','AUTO SET',1139,138,'自动查找信号并调整显示。','Find a signal and adjust display.'],
['marker','MKR',1192,140,'开启和移动标记读取坐标。','Enable and position markers.'],
['peak','PEAK SEARCH',1239,144,'将标记移至最高峰。','Move the marker to the highest peak.'],
['bw','BW',991,173,'设置 RBW 和 VBW。','Set resolution and video bandwidth.',495],
['sweep','SWEEP',1040,175,'设置扫频时间和运行方式。','Set sweep time and operation.'],
['trace','TRACE',1086,178,'设置迹线更新方式和检测器。','Set trace update mode and detector.',623],
['trig','TRIG',1132,180,'设置触发源和阈值。','Configure trigger source and level.',512],
['mkrfun','MKR FUNCT',1189,182,'选择频率计数、噪声等标记功能。','Select marker functions such as counter or noise marker.'],
['mkrto','MKR →',1234,183,'用标记值设置中心频率或参考电平。','Apply marker values to center frequency or reference level.'],
['meas','MEAS',987,220,'选择频谱、信道功率或邻道泄漏等测量。','Select Spectrum or Channel Power ACLR.',153],
['measconfig','MEAS CONFIG',1036,221,'设置当前测量的专用参数。','Configure the active measurement.'],
['lines','LINES',1080,222,'设置显示线及测量限值。','Set display lines or measurement limits.'],
['io','INPUT / OUTPUT',1127,224,'配置输入、修正及输出。','Configure inputs, corrections and outputs.'],
['single','RUN SINGLE',1184,224,'按所选触发源启动一次测量序列。','Start one measurement sequence subject to the trigger.'],
['cont','RUN CONT',1229,225,'持续响应有效触发。','Run continuously on valid trigger events.']
],48,'key');
export const keypad = map([
...[[7,8,9],[4,5,6],[1,2,3],[0,'.','−']].flatMap((r,y)=>r.map((n,x)=>[String(n),String(n),975+x*36-y*2,283+y*38,'输入数值字符。','Enter a numeric character.'])),
...['GHz','MHz','kHz','Hz'].map((n,y)=>[n,n,1082-y*2,285+y*38,'按当前字段应用单位并确认。','Apply the field unit and commit.']),
['esc','ESC',968,449,'取消当前编辑。','Cancel current entry.'],
['back','BACK SPACE',1016,448,'删除一位。','Delete one character.'],
['enter','ENTER',1063,448,'确认当前输入。','Confirm the current entry.'],
['knob','Rotary knob',1160,325,'旋转调整数值或标记，按下确认。','Rotate to adjust values or the marker, and press to confirm.'],
...[['left','←',1112,427],['up','↑',1146,410],['down','↓',1144,448],['right','→',1177,426]].map(r=>[...r,'移动焦点、标记或调整数值。','Move focus, adjust values or position the marker.']),
['undo','UNDO',1210,407,'撤销最近一次可撤销设置。','Undo the last reversible setting.'],
['redo','REDO',1207,444,'重做上次撤销的设置。','Redo the last undone setting.']
],49,'key');
export const system = map([
['power','⏻',127,713,'前面板软电源。','Front soft power.',45],
['preset','PRESET',209,710,'复位所有通道并清空撤销历史。','Reset all channels and clear undo history.',681],
['mode','MODE',262,707,'选择频谱或已安装的选件应用。','Select Spectrum or an installed application.'],
['setup','SETUP',315,704,'系统配置、版本和选件、自校准。','System configuration, options and self-alignment.',41],
['keyboard','On-screen keyboard',357,701,'切换屏幕键盘。','Toggle on-screen keyboard.'],
['display','Maximize / Split',413,699,'切换最大化与分屏。','Switch between focused and split view.'],
['focus','Change focus',452,696,'将焦点移至下一个活动窗口。','Move focus to the next active window.']
],54,'key');
export const frontPorts = map([
['screen','Touchscreen',478,348,'操作软键、参数、通道和结果窗口。','Operate softkeys, parameters, channels and results.',46],
['phones','PHONES',506,693,'监听音频解调信号。','Monitor audio demodulation.'],
['volume','VOLUME',554,690,'调节耳机音量。','Set headphone volume.'],
...[614,644,674].map((x,i)=>['fus'+i,'USB-A '+(i+1),x,683,'接存储、键盘或鼠标。','Connect storage, keyboard or mouse.']),
['sensor','POWER SENSOR',735,676,'连接兼容功率探头或智能噪声源。','Connect a compatible power sensor or smart noise source.',53],
['probe','PROBE',800,682,'为有源探头提供直流电源和接地。','Supply DC power and ground for active probes.',53],
['noise','NOISE SOURCE CONTROL',869,677,'为传统噪声源提供开关控制。开状态 +28 V，关状态 0 V。','Switch a conventional noise source: +28 V on and 0 V off.',53],
['trig1','TRIGGER 1 INPUT',1127,551,'接收外部触发。','Receive an external trigger.',51],
['trig2','TRIGGER 2 INPUT / OUTPUT',1180,544,'可设为触发输入或输出。','Select trigger input or output.',51],
['rf','RF INPUT 50 Ω',1144,633,'FSW13 的 50 Ω N 型母座射频输入。额定值见对应配置规格。','50 Ω N-type female RF input on FSW13. Refer to the applicable ratings.',51]
],54,'port');
export const rearPorts = map([
['drive','SYSTEM DRIVE',545,258,'可移除系统盘，存储固件、校正与用户数据。','Removable system drive for firmware, corrections and user data.',58],
['dp','DISPLAY PORT',390,352,'接外部显示器。','Connect an external display.'],
['dvi','DVI',470,351,'数字显示输出。','Digital display output.'],
['lan','LAN',545,346,'RJ-45 网络接口，支持远控。','RJ-45 network interface for remote control.'],
...[581,609,637,666].map((x,i)=>['rus'+i,'USB-A '+(i+1),x,345,'连接存储或外设。','Connect storage or peripherals.']),
['usbd','USB DEVICE',697,349,'USB-B 设备端，可接控制计算机。','USB-B device interface for a host computer.'],
['mains','Main switch',1120,277,'接通或断开整机交流供电。','Switch the mains supply.',58],
['ac','AC inlet',1120,334,'交流入口，以机身铭牌为准。','AC inlet; see instrument nameplate.',58],
['wide','IF WIDE OUTPUT',609,429,'选件宽带中频输出，具体带宽待确认。','Optional wide IF output; fitted bandwidth is unconfirmed.',60],
['if2','IF OUT',183,527,'实拍为盲盖。第 57 版 §4.3.2.18 所列 2 GHz／5 GHz IF OUT 接口不适用于 FSW13。','A blanking cap in the photograph. The 2 GHz/5 GHz IF OUT in rev. 57 §4.3.2.18 is unavailable on the FSW13.',64],
['blank','Rear blank',246,529,'实拍可见圆形盲盖，功能待核实。','Round cover visible; function unconfirmed.',57],
['ifvideo','IF / VIDEO / DEMOD',370,531,'由软件选择约 20 MHz 中频或 1 V 视频输出，使用条件见 Data Output 章节。','Software selects approximately 20 MHz IF or 1 V video output; see Data Output for operating restrictions.',61],
['trig3','TRIGGER 3 INPUT / OUTPUT',421,528,'第三路外触发，可设置方向。','Third external trigger, with configurable direction.',61],
['bbi','DIGITAL BASEBAND INPUT',504,528,'B17 数字 I/Q 输入。','B17 digital I/Q input.',61],
['bbo','DIGITAL BASEBAND OUTPUT',606,528,'B17 数字 I/Q 输出，与输入互斥。','B17 digital I/Q output, mutually exclusive with input.',61],
['synco','SYNC TRIGGER OUTPUT',682,534,'同步触发或 100 MHz 参考输出。','Synchronized trigger or 100 MHz reference output.',61],
['synci','SYNC TRIGGER INPUT',743,535,'接收同步触发或参考。','Receive synchronized trigger or reference.',61],
['aux','AUX PORT',823,537,'9 针低电平 TTL 控制。','9-pin low-voltage TTL control.',61],
['gpib','GPIB',970,535,'IEEE 488 远控，支持 SCPI。','IEEE 488 remote control supporting SCPI.',60],
['refin','REF INPUT 1–50 MHz',600,706,'外部频率参考输入。','External frequency reference input.',63],
['refloop','REF OUTPUT 1–50 MHz',678,707,'转送外部参考。','Pass through the external reference.',63],
['ref10','REF OUTPUT 10 MHz',760,707,'输出仪器 10 MHz 参考。','Output the instrument 10 MHz reference.',63],
['ref100in','REF INPUT 100 MHz / 1 GHz',832,716,'高频外参考，适用频率取决于硬件。','High-frequency reference; availability depends on hardware.',63],
['ref100','REF OUTPUT 100 MHz',888,718,'输出 100 MHz 参考。','Output 100 MHz reference.',64],
['ref640','REF OUTPUT 640 MHz',939,719,'实拍标注 640 MHz 参考输出。','Photograph labels a 640 MHz reference output.',64]
],59,'port');

export const modules = [
 {id:'cover',name:['上盖及屏蔽','Top cover and shielding'],detail:['机箱上盖保护内部组件，金属结构有助于屏蔽。','The metal cover protects and shields internal assemblies.'],home:[0,.92,0],offset:[0,2.3,0],size:[4.2,.09,3.6],kind:'case'},
 {id:'base',name:['底板与承载框','Base and chassis rails'],detail:['底板与机架为外部连接器和承载件提供机械支撑。','Base and rails support the internal assemblies and connectors.'],home:[0,-.79,0],offset:[0,-.65,0],size:[4.2,.1,3.6],kind:'case'},
 {id:'front',name:['显示与按键总成','Display and keypad assembly'],detail:['液晶屏、触控层和按键经控制板处理。用三维前面板查看具体位置。','Display, touch and key inputs feed the controller. See the 3D front panel for positions.'],home:[0,.05,1.82],offset:[0,.12,1.45],size:[4.35,1.8,.16],kind:'front'},
 {id:'rear',name:['后面板与插板','Rear I/O panel'],detail:['系统盘、参考、IF 输出与控制接口按实拍分区。','The reference, IF, drive and control port areas are visible in the photo.'],home:[0,.03,-1.82],offset:[0,.25,-1.65],size:[4.3,1.7,.13],kind:'rear'},
 {id:'att',name:['RF 输入与衰减','RF input and attenuation'],detail:['可调衰减平衡前端余量与噪声底。','Input attenuation trades headroom for a lower noise floor.'],home:[1.42,-.4,1.14],offset:[2,.25,.9],size:[.75,.29,.62],kind:'rf'},
 {id:'mixer',name:['预选与混频','Preselection and mixer'],detail:['此处画的是常规混频路径。装有 YIG 预选器的配置，在高于 8 GHz 时预选才有效。接近 0 Hz 时，Direct Path 可绕过模拟混频器。','This block illustrates the conventional mixer path. Where fitted, the YIG preselector is effective above 8 GHz. Near 0 Hz, Direct Path can bypass the analog mixer.'],home:[.62,-.36,.58],offset:[1,.73,.45],size:[.77,.35,.85],kind:'rf'},
 {id:'if',name:['中频滤波与增益','IF filtering and gain'],detail:['中频通道用于带宽选择和电平调理，可分出 IF 输出。','IF stages select bandwidth and condition levels and can feed IF outputs.'],home:[-.35,-.36,.55],offset:[0,1.23,.8],size:[.8,.27,.74],kind:'rf'},
 {id:'adc',name:['采样与数字处理','ADC and digital processing'],detail:['采样后由数字处理完成下变频、频谱计算和迹线检测。','Sampling feeds digital downconversion, spectral analysis and trace detection.'],home:[-1.15,-.41,.12],offset:[-1.5,.65,.5],size:[.96,.1,1.07],kind:'digital'},
 {id:'clock',name:['本振与参考','LO and reference'],detail:['内部或外部参考为本振、采样与同步提供频率基准。','The internal or external reference disciplines the LO, sampling and synchronization.'],home:[.87,-.38,-.56],offset:[1.65,.2,-.9],size:[1,.26,.65],kind:'rf'},
 {id:'baseband',name:['数字基带与同步','Digital baseband and sync'],detail:['照片可见 B17 类数字基带接口和同步触发。板卡位置为示意。','The photo shows B17-type baseband and sync ports. Board placement is schematic.'],home:[.1,-.45,-1.16],offset:[.1,.8,-1.2],size:[1.05,.1,.75],kind:'digital'},
 {id:'cpu',name:['控制板与系统盘','Controller and system drive'],detail:['系统盘保存固件和校正数据，控制板连接存储、显示、远控及操作界面。','System storage contains firmware and corrections. The controller serves storage, display, remote control and the UI.'],home:[-1.2,-.43,-1.15],offset:[-1.25,.8,-1.35],size:[1.2,.11,.82],kind:'digital'},
 {id:'power',name:['电源与散热','Power supply and cooling'],detail:['后部交流入口为内部总成供电。图中的风扇数量及机内位置为示意。','Rear mains power supplies the assemblies. Fan count and placement in the diagram are schematic.'],home:[1.22,-.42,-1.3],offset:[2.25,-.35,-1.4],size:[.9,.35,.75],kind:'power'}
];
