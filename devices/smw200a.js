export const manual = 'https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6632_01/SMW200A_UserManual_en_43.pdf';
const items = (data,page,kind='port') => data.map(([id,label,x,y,zh,en,p=page])=>({id,label,x,y,zh,en,page:p,kind}));
export const utility = items([
 ['preset','PRESET',59,312,'恢复测量相关的状态，关闭当前对话框。','Reset signal settings and close active dialogs.',724],
 ['save','SAVE / RCL',66,359,'保存或调出设备设置。','Save or recall instrument settings.',732],
 ['local','LOCAL',71,400,'从远程控制切回面板本地操作。','Return from remote to local operation.'],
 ['setup','SETUP',75,441,'打开系统设置、参考和连接器配置入口。','Open system, reference and connector settings.',756],
 ['hcopy','HCOPY',80,481,'打开屏幕截图对话框。','Open the display hardcopy dialog.'],
 ['info','INFO',85,521,'查看仪器消息和状态。','Show instrument messages and status.'],
 ['help','HELP',91,563,'查看与当前窗口相关的帮助。','Open context-sensitive help.'],
 ['power','⏻',103,676,'前面板开机／待机键。','Switch between ready and standby.',38]
],42,'key');

export const functions = items([
 ['freq','FREQ',778,322,'激活频率输入。再次按下切换到另一路。','Edit frequency. Press again to switch paths.'],
 ['level','LEVEL',833,322,'激活电平输入。再次按下切换到另一路。','Edit level. Press again to switch paths.'],
 ['diagram','DIAGRAM',886,322,'把信号框图带到前台，最小化对话框。','Bring the signal diagram forward and minimize dialogs.'],
 ['rf','RF ON/OFF',774,363,'全局关闭 RF 输出，再按恢复上次一路或两路的开启状态。','Switch all RF outputs off, then restore the previous active outputs.',43],
 ['mod','MOD ON/OFF',829,363,'全局关闭调制，再按恢复上次调制状态。','Switch all modulations off, then restore the previous active state.',43],
 ['user','USER',882,363,'用户定义的快捷键。','Run the user-defined shortcut.'],
 ['next','NEXT WINDOW',976,326,'切换活动窗口。','Cycle through the active dialogs.',44],
 ['resize','RESIZE WINDOW',1031,326,'扩大当前对话框的显示区域。','Expand the active dialog.',44],
 ['esc','ESC',973,365,'退出输入或关闭对话框。','Cancel an edit or close the dialog.',43],
 ['toggle','ON/OFF TOGGLE',1028,366,'切换当前高亮块或选项的状态。','Toggle the highlighted block or option.',43]
],42,'key');

const numRows = [['7','8','9','G/n'],['4','5','6','M/μ'],['1','2','3','k/m'],['0','.','+/−','x1']];
export const keypad = items([
 ...numRows.flatMap((row,r)=>row.map((key,c)=>[key,key,766+c*41-r*2,421+r*38,
  c===3?'按字段应用对应单位，并确认输入。':'输入数字、小数点或切换符号。',
  c===3?'Apply the field unit and commit.':'Enter a digit, decimal point, or change the sign.'])),
 ['insert','INSERT',765,575,'切换插入和覆盖模式。','Toggle insert and overwrite mode.'],
 ['back','BACK SPACE',818,575,'删除光标左侧字符。','Delete the preceding character.'],
 ['enter','ENTER',872,575,'确认输入，或选中当前项。','Confirm the entry or activate the selected item.'],
 ['knob','Rotary knob',995,455,'旋转调节数值或移动焦点，按下确认。','Turn to adjust or move the selection, press to confirm.',44],
 ...[['left','←',946,558],['up','↑',982,543],['down','↓',980,577],['right','→',1023,558]].map(row=>[...row,'移动焦点或调整当前数值。','Move the selection or adjust the active value.',44])
],43,'key');

const userCopy = [
 ['默认输出基带 A Marker 1。','Default output is baseband A Marker 1.'],
 ['默认输出基带 A Marker 2。','Default output is baseband A Marker 2.'],
 ['默认输入 Global Trigger 1。','Default input is Global Trigger 1.'],
 ['默认输入 Global Trigger 2。','Default input is Global Trigger 2.'],
 ['默认输出 Signal Valid A。','Default output is Signal Valid A.'],
 ['默认未分配，可在 Global Connectors 中配置。','Unassigned by default. Configure in Global Connectors.']
];
const user = (i,x,y)=>['user'+i,'USER '+i,x,y,...userCopy[i-1],i<=3?45:50];
const auxIQ = (path,axis,x,y)=>['ai'+path+axis,axis+' IN '+path,x,y,'外部模拟 '+axis+' 分量输入，直接送入 '+path+' 路 I/Q 调制器。','External analog '+axis+' input to path '+path+' I/Q modulator.'];
export const frontPorts = items([
 ['screen','Touchscreen',421,449,'显示 A/B 状态栏、信号链和配置对话框。','Shows both path status bars, signal routing and dialogs.',40],
 auxIQ('A','I',1207,350),auxIQ('A','Q',1202,418),
 auxIQ('B','I',1192,491),auxIQ('B','Q',1181,568),
 ...[772,880].map((x,i)=>['fusb'+i,'USB-A '+(i+1),x,637,'连接存储、鼠标或键盘。','Connect storage, a mouse or keyboard.']),
 ['sensor','SENSOR',988,632,'连接兼容 R&S NRP 功率探头。','Connect a compatible R&S NRP power sensor.'],
 user(1,775,697),user(2,876,698),user(3,979,700),
 ...[['A',1091,684],['B',1204,682]].map(([id,x,y])=>['out'+id,'RF '+id+' · 50 Ω',x,y,
  id+' 路射频输出，实拍铭牌为 100 kHz–6 GHz，N 型母头。','Path '+id+' RF output, labeled 100 kHz–6 GHz. N female.',46])
],45);

export const rearPorts = items([
 ...[['A','I',138,298],['A','Q',202,332],['B','I',140,370],['B','Q',205,404]].map(([id,axis,x,y])=>
  ['ri'+id+axis,'Rear '+axis+' '+id,x,y,'机架安装的后置模拟 I/Q 输入位置；照片为封盖。','Rear analog I/Q input position for rack installations. This position is covered.',49]),
 ...[['A',163,502],['B',167,609]].map(([id,x,y])=>['rrf'+id,'Rear RF '+id,x,y,'后置射频选件安装位，实拍为盖板。','Optional rear RF position, shown covered.',49]),
 ['refin','REF IN',264,304,'外部参考输入，参考源由两路共用。','External reference input shared by both paths.',49],
 ['refout','REF OUT',336,302,'为外部仪器提供参考同步信号。','Provide a reference for other instruments.',49],
 ...[['A',265],['B',339]].map(([id,x])=>['inst'+id,'INST TRIG '+id,x,371,'触发扫频或列表模式，和基带 USER 触发是不同入口。','Trigger sweep or list mode, independently of baseband USER triggers.',52]),
 user(4,267,442), user(5,339,441), user(6,345,509),
 ['efc','EFC',266,510,'以外部控制信号微调内部参考频率。','Electronically tune the internal oscillator via external frequency control.',50],
 ['loin','LO IN',257,574,'相干本振输入选件位置；实拍为封盖。','Optional phase-coherent LO input position, shown covered.',50],
 ['loout','LO OUT',259,637,'相干本振输出选件位置；实拍为封盖。','Optional phase-coherent LO output position, shown covered.',50],
 ['gpib','IEC 625 / IEEE 488',224,721,'GPIB 远控接口，支持 SCPI。','GPIB interface for SCPI remote control.',50],
 ['ssd','SYSTEM DRIVE',619,314,'可移除系统盘，和所属设备绑定。运转时不得移除。','Removable system drive bound to this unit. Keep installed during operation.',50],
 ['dp','DISPLAY PORT',461,408,'实拍的 DisplayPort。第 43 版将其列为预留。','DisplayPort visible in the photo. Rev. 43 lists it as reserved.'],
 ['dvi','DVI',547,407,'实拍为 DVI，较新手册图示 HDMI。此实机视频输出支持情况待确认。','The photo shows DVI, while newer diagrams show HDMI. Video support on this unit is unconfirmed.'],
 ['lan','LAN',625,402,'RJ-45 网络接口，支持远控、远程操作和文件传输。','RJ-45 for network control, remote operation and data transfer.'],
 ...[663,690,716,742].map((x,i)=>['rusb'+i,'Rear USB-A '+(i+1),x,397,'实拍的 USB 主机接口，可接外设和存储。','USB host port visible in the photo; connects peripherals and storage.']),
 ['usbdevice','USB DEVICE',772,399,'USB-B 设备口，可连接控制电脑。','USB-B device port for a control computer.'],
 ['mains','Mains switch',1121,331,'交流主开关，为内部电源接通或切断交流。','Connect or disconnect mains to the power supply.'],
 ['ac','AC inlet',1110,380,'交流电源输入，规格以实物铭牌为准。','AC input. Use the ratings on the instrument label.'],
 ['coder1','CODER 1 · DIG I/Q IN/OUT',618,618,'标准型基带板数字 I/Q 接口，对应框图 CODER 1。','Digital I/Q on the standard baseband board, shown as CODER 1.',52],
 ['coder2','CODER 2 · DIG I/Q IN/OUT',1019,599,'第二基带板数字 I/Q 接口。','Digital I/Q for the second baseband board.',52],
 ...[[525,634],[710,623],[769,615],[951,608],[1094,596],[1146,592]].map(([x,y],i)=>['tmc'+(i+1),'T/M/C '+(i+1),x,y,
  ['本地基带时钟输出。','本地基带触发输入。','本地基带 Marker 3 输出。'][i%3]+' 可配置。',
  ['Local baseband clock output.','Local baseband trigger input.','Local baseband Marker 3 output.'][i%3]+' Configurable.']),
 ...[[498,716],[556,706]].map(([x,y],i)=>['ext'+i,'EXT '+(i+1),x,y,'外部模拟调制输入，可供 RF A/B 使用。','External analog modulation input, selectable by paths A and B.',52]),
 ...[[628,694],[933,670]].map(([x,y],i)=>['dout'+i,'DIG I/Q OUT '+(i+1),x,y,'基带映射板的数字 IQ 输出，信号由 Stream Mapper 分配。','Digital IQ output from the baseband mapper; route via Stream Mapper.',52]),
 ...[[718,696],[768,690],[821,685],[870,679],[1008,670],[1051,664],[1102,659],[1142,653]].map(([x,y],i)=>['iqout'+i,
  (i<4?'OUT 1 ':'OUT 2 ')+['I / LF OUT','Ī','Q','Q̄'][i%4],x,y,
  i%4===0?'模拟 I 输出，也可作为内部 LF 发生器输出，同口不能同时分配。':'模拟基带输出分量，差分功能取决于选件。',
  i%4===0?'Analog I or internal LF output. Both cannot share the connector at once.':'Analog baseband output component; differential operation depends on options.',53]),
 ['adapter','Unidentified accessory',117,177,'机顶可见直角转接件，型号、接口和用途无法从照片确认。','A right-angle adapter is visible above the unit. Exact type and purpose are unconfirmed.',null]
],51);

export const helpPhoto = items([
 ['version','Help · FW 5.30.047.xx',790,347,'照片中的帮助版本行写 FW 5.30.047.xx and later。第 43 版手册则针对 FW 5.50.042.75 及以后。','The photo shows help for FW 5.30.047.xx and later. Manual rev. 43 covers FW 5.50.042.75 and later.',2],
 ['photoA','A · 837.500 MHz',550,81,'照片中 A 路设置为 837.5 MHz、−60 dBm，RF 和调制关闭。','Path A is set to 837.5 MHz and −60 dBm, with RF and modulation off.',55],
 ['photoB','B · 444.000 MHz',534,128,'照片中 B 路设置为 444 MHz、−7.61 dBm，RF 和调制关闭。','Path B is set to 444 MHz and −7.61 dBm, with RF and modulation off.',55]
],2);

const block = (id,name,detail,kind,home,offset,size)=>({id,name,detail,kind,home,offset,size});
export const modules = [
 block('cover',['机箱上盖','Top cover'],['保护组件并组成金属屏蔽外壳。','Protects assemblies and forms part of the metal enclosure.'],'case',[0,.86,0],[0,2.1,0],[4.2,.08,3.6]),
 block('base',['底板和导轨','Base and rails'],['承载板卡、面板及射频组件。','Supports the boards, panels and RF modules.'],'case',[0,-.78,0],[0,-.68,0],[4.2,.1,3.6]),
 block('front',['显示与前面板','Display and front panel'],['状态栏控制两路频率与电平，触控和按键操作信号框图。','Front controls and touchscreen operate both signal paths.'],'front',[0,.02,1.8],[0,0,1.6],[4.3,1.7,.17]),
 block('rear',['后面板和槽位','Rear panel and slots'],['可由实拍识别 CODER 和数字 I/Q 输出板的外部连接位置。','Photographs identify the rear connector positions for CODER and digital I/Q cards.'],'rear',[0,0,-1.79],[0,.3,-1.65],[4.3,1.7,.15]),
 block('coderA',['基带 A · CODER 1','Baseband A · CODER 1'],['生成调制符号或回放 ARB，接收触发并生成 Marker。外部数字 I/Q 可成为基带输入。','Generates modulation or ARB replay, receives triggers and emits markers. External digital IQ can feed baseband.'],'digital',[-1.48,-.4,-.29],[-1.35,.8,-.55],[.75,.1,1.0]),
 block('coderB',['基带 B · CODER 2','Baseband B · CODER 2'],['第二路基带生成。A/B 代表独立可配置的基带处理流。','Second baseband generator with independently configured processing.'],'digital',[-.6,-.4,-.29],[-.65,1.15,-.57],[.74,.1,1]),
 block('map',['I/Q 流映射与基带输出','I/Q stream mapping and outputs'],['把流送往 RF A/B 或模拟、数字 I/Q 输出。路径选择与输出使能分开。手册在此描述的是逻辑功能，图中外形为示意。','Routes streams to RF A/B or analog/digital I/Q. Routing and output enable are separate. The pictured form is a schematic representation of this logical function.'],'digital',[.27,-.4,-.38],[.01,1.65,-.9],[.8,.1,1.08]),
 block('modA',['I/Q 调制 A','I/Q modulator A'],['内部流或前面板模拟 I/Q 驱动矢量调制器，将信号加载到 A 路载波。','The vector modulator accepts mapped IQ or front-panel analog IQ and modulates the A carrier.'],'rf',[-1.34,-.35,.78],[-1.47,.72,.66],[.68,.28,.55]),
 block('modB',['I/Q 调制 B','I/Q modulator B'],['第二个 RF 路径的矢量调制器。','Vector modulator for the second RF path.'],'rf',[-.46,-.35,.78],[-.44,1.13,.66],[.68,.28,.55]),
 block('rfA',['RF A · 电平链','RF A · level chain'],['频率合成、电平控制和输出开关构成 RF A 功能链，末端为前面板 50 Ω 输出。','Synthesis, level control and output switching feed RF A at the front-panel 50 Ω port.'],'rf',[.46,-.34,.9],[.79,1.05,.6],[.78,.34,.7]),
 block('rfB',['RF B · 电平链','RF B · level chain'],['同样提供独立的载波频率、电平与输出状态。','Independent carrier frequency, level and output state.'],'rf',[1.45,-.34,.91],[1.53,.54,.7],[.78,.34,.7]),
 block('ref',['参考与频率合成','Reference and synthesizers'],['内部振荡器或共享外部参考为 A/B 提供基准。EFC 与相干 LO 是不同接口。','Internal oscillator or shared external reference disciplines both paths. EFC and coherent LO are distinct.'],'rf',[1.38,-.35,-.27],[1.65,1.35,-.61],[.86,.23,.66]),
 block('cpu',['控制主板与系统盘','Controller and system drive'],['运行仪器软件、管理设置和远控接口。','Runs instrument software and manages settings and remote interfaces.'],'digital',[-1.16,-.38,-1.32],[-1.2,.55,-1.55],[1.47,.11,.63]),
 block('power',['电源及散热','Power and cooling'],['后置交流入口供电，散热组件的数量与位置待实物确认。','Rear mains powers the unit. Cooling component locations and count are unconfirmed.'],'power',[.91,-.37,-1.33],[1.05,.4,-1.65],[1.6,.32,.62])
];
export const links = [['coderA','map'],['coderB','map'],['map','modA'],['map','modB'],['modA','rfA'],['modB','rfB'],['ref','rfA'],['ref','rfB'],['cpu','front']];
