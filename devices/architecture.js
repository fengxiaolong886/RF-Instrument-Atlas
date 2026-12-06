import { manual as fswManual } from './fsw13.js';
import { manual as smwManual } from './smw200a.js';
import { ecalSource } from './n4691b.js';

const enaHelp='https://helpfiles.keysight.com/csg/e5071c/';
const enaPrinciples=enaHelp+'product_information/general_principles_of_operation/';
const fswIQ='https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6449_01/FSW_IQAnalyzer_UserManual_en_45.pdf';
const source=(url,zh,en)=>({url,label:[zh,en]});
const page=(manual,number,zh,en)=>source(manual+'#page='+number,zh,en);

export const architecture=[
  {
    id:'e5071c',
    role:['评价被测件的反射与传输','Characterize DUT reflection and transmission'],
    comparison:['内部扫频激励 → 被测件（DUT）→ 幅度和相位比值','Built-in sweep → device under test (DUT) → magnitude and phase ratios'],
    overview:[
      'E5071C 自己发出已知激励，同时测参考、反射和传输。以 Port 1 激励为例，Port 1 的返回波给出 S11，Port 2 接到的传输波给出 S21，两者分别除以同一次激励的参考波。',
      'The E5071C generates a known stimulus and measures its reference, reflection, and transmission. With Port 1 driven, S11 uses the returning wave at Port 1 and S21 uses the transmitted wave at Port 2, each normalized to the same incident reference.'
    ],
    scope:[
      '功能路径对照 Keysight 帮助。爆炸图用高频四端口维修资料定位主要总成，板级外形、内部电路和线束细节仍有示意成分。',
      'The functional path follows Keysight Help. The exploded view uses the high-frequency four-port service guide to locate major assemblies, with schematic board, circuit, and harness details.'
    ],
    sources:{
      system:source(enaPrinciples+'system_description.htm','Keysight · 系统框图','Keysight · System description'),
      data:source(enaPrinciples+'data_processing.htm','Keysight · 数据处理流程','Keysight · Data processing'),
      cal:source(enaHelp+'measurement/calibration/calibration.htm','Keysight · 校准与 ECal','Keysight · Calibration and ECal'),
      ecal:source(ecalSource,'N4691B · ECal 参考指南','N4691B · ECal reference guide'),
      service:page('https://www.jays.co.kr/12_Files/E5071C_SG.pdf',149,'E5071C 维修指南 · 图 5-17','E5071C Service Guide · Fig. 5-17'),
      assembly:page('https://www.jays.co.kr/12_Files/E5071C_SG.pdf',130,'E5071C 维修指南 · 图 5-3','E5071C Service Guide · Fig. 5-3')
    },
    stages:[
      {
        id:'source', title:['扫频激励','Swept stimulus'], signal:['设定频段、点数和功率 → 已知 RF 激励','Frequency range, points, and power → known RF stimulus'],
        detail:['频率合成源产生逐频点的激励。Start／Stop 和 Sweep Setup 决定测哪些频点，功率设置决定激励电平。',
          'The synthesized source generates stimulus at each frequency point. Start, Stop, and Sweep Setup define the points, while the power setting controls the stimulus level.'],
        part:['synth0','频率合成板','Synthesizer'], sim:['sweep-setup','Sweep Setup'], refs:['system','service']
      },{
        id:'ports', title:['端口切换与分波','Port selection and wave separation'], signal:['源信号与被测件响应 → 参考波和测试波','Source and DUT response → reference and test waves'],
        detail:['开关将激励送到当前源端口，定向耦合器分出参考波与反射波。其余参与测量的端口可以接收穿过被测件的传输波。测 S12 时，激励方向和 S21 相反。',
          'The source switch selects the driven port. Directional couplers separate the reference and reflected waves. Other participating ports can receive transmitted waves. S12 reverses the stimulus direction used for S21.'],
        part:['front-rf-1','Port 1 面板测试口','Port 1 panel connector'], sim:['meas','Meas'], refs:['system','service']
      },{
        id:'receiver', title:['相干接收','Coherent receivers'], signal:['参考波与测试波 → 数字中频样本','Reference and test waves → digital IF samples'],
        detail:['各参考与测试通道独立下变频后采样。保留相对相位，数字处理才能区分同样幅度下不同的相位响应。四端口机型的维修图可定位接收总成。',
          'Reference and test channels are downconverted and sampled independently. Preserving relative phase lets processing distinguish responses with equal magnitude and different phase. The four-port service figure identifies the receiver assemblies.'],
        part:['rx1','Port 1 接收总成','Port 1 receiver assembly'], refs:['system','data','service']
      },{
        id:'results', title:['复数比值与迹线','Complex ratios and traces'], signal:['数字中频 → S 参数、相位或 Smith 图','Digital IF → S-parameters, phase, or Smith chart'],
        detail:['数字滤波得到参考和测试信号的复数值，计算比值，再按当前校准状态应用误差修正，最后生成所选格式的迹线。Meas 决定测哪一种 S 参数，Format 决定怎样读同一组数据。',
          'Digital filtering extracts complex reference and test values. The instrument forms ratios, applies any enabled error correction, and formats the trace. Meas selects the S-parameter and Format selects how its data is displayed.'],
        part:['dsp','DSP 板','DSP board'], sim:['format','Format'], refs:['data']
      }
    ],
    branches:[
      {
        id:'ecal', title:['校准参考面 · N4691B','Calibration plane · N4691B'], signal:['已知校准状态 → 误差系数 → 修正后的结果','Known calibration states → error terms → corrected result'],
        detail:['用 USB 控制电子校准附件，A、B 接到需要校准的两个端口。校准采集后，保持线缆和参考面一致，取下 N4691B 再接被测件。测量时由仪器应用保存的误差系数。',
          'USB controls the ECal module and its A and B ports connect to the two ports being calibrated. After acquiring calibration data, preserve the cabling and reference planes, then replace the module with the DUT. The analyzer applies the stored error terms during measurement.'],
        part:['ecal','N4691B 校准附件','N4691B calibration module'], sim:['cal','Cal / ECal'], refs:['cal','ecal','data']
      },{
        id:'platform', title:['控制、供电与散热','Control, power, and cooling'], signal:['面板设置与运行条件 → 驱动测量系统','Panel settings and operating conditions → measurement system operation'],
        detail:['数字系统执行扫频、读数和显示设置。电源与风扇维持系统运行。高频机型维修图可定位数字母板、DSP 板、电源和风扇总成。',
          'The digital system handles sweeps, data, and display settings. The power supply and fans keep the instrument operating. The high-frequency service illustration locates the digital motherboard, DSP, supply, and fans.'],
        part:['digital','数字母板','Digital motherboard'], refs:['data','assembly']
      }
    ],
    exercise:{
      title:['用同一个滤波器读 S21 和 S11','Read S21 and S11 on the same filter'],
      text:['选 Port 1、2 做 ECal，接入带通滤波器。先读 S21 的通带与带外抑制，再切到 S11 查看输入反射。',
        'Calibrate ports 1 and 2 with ECal, then connect a bandpass filter. Read its S21 passband and rejection, then switch to S11 to inspect the input reflection.'],
      target:['sim','cal']
    }
  },
  {
    id:'fsw13',
    role:['测量输入信号的频谱与调制','Measure spectrum and modulation of an input signal'],
    comparison:['外部 RF → 接收与数字分析 → 频谱、功率或解调结果','External RF → receiver and digital analysis → spectrum, power, or demodulation results'],
    overview:['FSW13 从 RF INPUT 接收待测信号。常用频谱模式把接收到的能量按频率显示；I/Q 和解调应用使用采样数据进一步分析信号。',
      'The FSW13 receives the signal at RF INPUT. Spectrum mode displays received energy versus frequency. I/Q and demodulation applications analyze sampled signal data in more detail.'],
    scope:['这里按常规 RF 接收路径串讲。近零频率可走 Direct Path，跳过模拟混频；预选、采集带宽和应用能力与所装选件及设置有关。爆炸图的内部位置和尺寸为教学示意。',
      'This walkthrough follows conventional RF reception. Near-zero frequencies can use Direct Path and bypass the analog mixer. Preselection, acquisition bandwidth, and applications depend on settings and options. Internal placement and size in the exploded view are illustrative.'],
    sources:{
      input:page(fswManual,482,'FSW 手册 · 电平与输入衰减','FSW manual · Level and attenuation'),
      path:page(fswManual,368,'FSW 手册 · RF 与 Direct Path','FSW manual · RF and Direct Path'),
      bw:page(fswManual,495,'FSW 手册 · RBW 和 VBW','FSW manual · RBW and VBW'),
      iq:page(fswIQ,23,'FSW I/Q Analyzer · 图 5-1','FSW I/Q Analyzer · Fig. 5-1'),
      trace:page(fswManual,614,'FSW 手册 · 检测器','FSW manual · Detectors'),
      marker:page(fswManual,554,'FSW 手册 · 标记','FSW manual · Markers'),
      trigger:page(fswManual,512,'FSW 手册 · 触发','FSW manual · Trigger'),
      ref:page(fswManual,785,'FSW 手册 · 参考频率','FSW manual · Reference frequency'),
      system:page(fswManual,789,'FSW 手册 · 系统配置','FSW manual · System configuration'),
      power:page(fswManual,58,'FSW 手册 · 电源入口','FSW manual · Power connection')
    },
    stages:[
      {
        id:'input', title:['RF 输入与衰减','RF input and attenuation'], signal:['外部 RF → 调整到合适电平的 RF','External RF → level-conditioned RF'],
        detail:['输入衰减影响后级过载裕量和显示噪底。AMPT / SCALE 里的参考电平定义显示标尺顶部，自动耦合时还会参与衰减选择。',
          'Input attenuation affects overload margin and the displayed noise floor. Reference level in AMPT / SCALE defines the top of the scale and also informs attenuation when auto-coupled.'],
        part:['att','输入衰减组件','Input attenuator'], sim:['ampt','AMPT / SCALE'], refs:['input','path']
      },{
        id:'conversion', title:['调谐与下变频','Tuning and downconversion'], signal:['待分析 RF 与本振 → 中频（IF）','RF of interest plus local oscillator → intermediate frequency (IF)'],
        detail:['常规路径通过混频把关注的射频段搬移到中频。中心频率和跨度决定看哪一段；预选和低频直通取决于设置与配置。',
          'The conventional path mixes the selected RF range down to IF. Center frequency and span define the range of interest. Preselection and near-zero direct routing depend on settings and configuration.'],
        part:['mixer','混频与本振模块','Mixer and LO'], sim:['freq','FREQ / CHANNEL'], refs:['path']
      },{
        id:'capture', title:['中频与数字采样','IF and digital sampling'], signal:['模拟 IF → 数字样本','Analog IF → digital samples'],
        detail:['ADC 将中频变成数字样本。例如 I/Q Analyzer 的常规 RF 采集随后进行数字下变频、滤波和重采样，生成可捕获的复数 I/Q。',
          'The ADC digitizes the IF. For example, conventional RF capture in the I/Q Analyzer follows with digital downconversion, filtering, and resampling to produce complex I/Q samples.'],
        part:['adc','ADC 采集模块','ADC acquisition module'], refs:['iq','path']
      },{
        id:'analysis', title:['分析带宽与检测','Analysis bandwidth and detection'], signal:['接收数据 → 谱线或应用测量数据','Received data → spectral bins or application data'],
        detail:['在 Spectrum 里，RBW 决定相邻频率成分的分辨能力。检测器决定每个显示点如何汇总其覆盖的采样值，VBW 对检波后结果进行平滑。',
          'In Spectrum, RBW determines how closely spaced components can be resolved. The detector sets how each display point summarizes its samples. VBW smooths the detected result.'],
        part:['baseband','数字处理模块','Digital processing module'], sim:['bw','BW'], refs:['bw','trace']
      },{
        id:'results', title:['显示、标记与派生结果','Trace, markers, and derived results'], signal:['谱线或采集数据 → 峰值、信道功率或解调结果','Spectrum or captures → peaks, channel power, or demodulation results'],
        detail:['TRACE 控制迹线更新和保留方式。MKR 和 PEAK SEARCH 从迹线读坐标；信道功率、ACLR 和调制分析各用自己的测量配置。',
          'TRACE controls trace updates and holds. MKR and PEAK SEARCH read positions on the trace. Channel power, ACLR, and modulation analysis each use their own measurement settings.'],
        sim:['trace','TRACE'], refs:['trace','marker']
      }
    ],
    branches:[
      {
        id:'timing', title:['参考与采集触发','Reference and acquisition trigger'], signal:['频率基准或触发事件 → 锁定频率基准或决定何时采集','Frequency reference or trigger event → frequency lock or acquisition timing'],
        detail:['外部参考为频率基准提供同步。触发决定何时开始一次扫频或捕获。双机练习可分别观察改信号频率后如何调谐，以及改变触发后何时出结果。',
          'An external reference provides frequency synchronization. A trigger specifies when a sweep or capture starts. In the two-instrument workshop, retune after changing the carrier and observe when triggering produces results.'],
        part:['clock','时钟与参考模块','Clock and reference module'], sim:['trig','TRIG'], refs:['trigger','ref']
      },{
        id:'platform', title:['控制与供电','Control and power'], signal:['面板和系统设置 → 测量应用与仪器状态','Panel and system settings → measurement applications and instrument state'],
        detail:['面板和显示屏用于选择应用、输入参数和读取结果；SETUP 提供系统配置。后面板电源入口给整机供电。爆炸图中的控制和电源节点供定位学习。',
          'The panel and display select applications, enter settings, and present results. SETUP exposes system configuration, and the rear AC inlet powers the instrument. The exploded view shows illustrative control and power nodes.'],
        part:['cpu','控制节点','Controller node'], refs:['system','power']
      }
    ],
    exercise:{
      title:['用两种 RBW 看同一个双音','View the same two-tone signal at two RBWs'],
      text:['载入双音，比较 1 MHz 和 100 kHz 下的峰形，再用 PEAK SEARCH 读取主峰。保持输入信号不变。',
        'Load the two-tone example, compare the peaks at 1 MHz and 100 kHz RBW, then use PEAK SEARCH to read the main peak. Keep the input signal the same.'],
      target:['sim','tutorial']
    }
  },
  {
    id:'smw200a',
    role:['生成可控的 RF 或 I/Q 测试信号','Generate controlled RF or I/Q test signals'],
    comparison:['波形或连续波设置 → 路由与调制 → RF／I/Q 输出','Waveform or CW settings → routing and modulation → RF/IQ output'],
    overview:['先定义要产生的基带波形，再决定把哪路 I/Q 送到哪个输出。双 RF 路径各自设频率、电平和输出状态。做连续波时，可以直接设置 RF 路径并保持调制关闭。',
      'Define the baseband waveform and route its I/Q stream to an output. Each RF path has its own frequency, level, and output state. For CW, set the RF path directly and leave modulation off.'],
    scope:['主链按双路设备的内部数字基带到 RF 输出讲解。手册中的 Stream Mapper、AWGN 等是功能块；内部 PCB、屏蔽盒位置和尺寸为示意，菜单和可选分支取决于实装配置。',
      'The main chain follows internal digital baseband to RF in a dual-path unit. Stream Mapper and AWGN are functional blocks. Internal boards, shield placement, and size are illustrative, and available menus and branches depend on options.'],
    sources:{
      blocks:page(smwManual,81,'SMW 手册 · 系统框图','SMW manual · System overview'),
      processing:page(smwManual,83,'SMW 手册 · 噪声、映射、调制与 RF','SMW manual · AWGN, mapping, modulation, and RF'),
      route:page(smwManual,64,'SMW 手册 · RF／模拟 I/Q／数字 I/Q 路由','SMW manual · RF, analog I/Q, and digital I/Q routing'),
      cw:page(smwManual,55,'SMW 手册 · 连续波示例','SMW manual · CW example'),
      trigger:page(smwManual,58,'SMW 手册 · 基带外部触发','SMW manual · External baseband trigger'),
      ref:page(smwManual,502,'SMW 手册 · 参考频率','SMW manual · Reference frequency'),
      system:page(smwManual,153,'SMW 手册 · 系统配置','SMW manual · System configuration')
    },
    stages:[
      {
        id:'baseband', title:['基带与可选噪声','Baseband and optional noise'], signal:['数字调制、ARB 或外部数字 I/Q → I/Q 流','Digital modulation, ARB, or external digital I/Q → I/Q streams'],
        detail:['Baseband A/B 生成内部波形，BB Input 接收外部数字基带。AWGN 可在有相应选件时向信号加噪。I/Q 样本描述波形随时间的复数包络。',
          'Baseband A/B generate internal waveforms, while BB Input accepts external digital baseband. With the relevant option, AWGN adds noise. I/Q samples describe the time-varying complex envelope.'],
        part:['coderA','基带 A 功能位置','Baseband A function'], sim:['base','Baseband A'], refs:['blocks','processing']
      },{
        id:'routing', title:['I/Q 流映射','I/Q stream mapping'], signal:['I/Q 流 → 所选 RF 路径或 I/Q 输出支路','I/Q streams → selected RF path or I/Q output branch'],
        detail:['Stream Mapper 决定哪路波形送往哪个目标。基带 A 和 RF A 是两个独立的概念，例如配置允许时可把流 A 送往 RF B。路由和输出开启各自设置。',
          'The Stream Mapper selects a destination for each waveform. Baseband A and RF A are separate concepts: for example, stream A can feed RF B when the configuration allows. Routing and output enable are configured separately.'],
        part:['map','I/Q 映射示意节点','I/Q mapping node'], sim:['map','I/Q Stream Mapper'], refs:['route','processing']
      },{
        id:'modulation', title:['I/Q 矢量调制','I/Q vector modulation'], signal:['复数基带与载波 → 矢量调制信号','Complex baseband and carrier → vector-modulated signal'],
        detail:['I/Q Mod 把复数包络映射到载波的幅度与相位。也可以在支持的配置中由外部模拟 I/Q 输入直接喂给调制器。',
          'I/Q Mod maps the complex envelope to carrier amplitude and phase. Supported configurations can also feed external analog I/Q directly into the modulator.'],
        part:['modA','I/Q 调制节点 A','I/Q modulation node A'], sim:['modulator','I/Q Mod A'], refs:['processing']
      },{
        id:'output', title:['RF 输出与电平','RF output and level'], signal:['载波或已调信号 → RF A／RF B','Carrier or modulated waveform → RF A or RF B'],
        detail:['FREQ 设载波频率，LEVEL 设输出电平，RF 路径的 State 控制是否输出。基带、调制和 RF 输出各有状态。生成连续波时可只开相应 RF 输出。',
          'FREQ sets the carrier, LEVEL sets the output level, and RF path State enables output. Baseband, modulation, and RF output have separate states. A CW setup can enable only the relevant RF output.'],
        part:['rfA','RF A 输出总成','RF A output assembly'], sim:['rfmenu','RF A'], refs:['cw','processing']
      }
    ],
    branches:[
      {
        id:'iq-outputs', title:['模拟与数字 I/Q 输出','Analog and digital I/Q outputs'], signal:['映射后的基带 → I/Q 端口','Mapped baseband → I/Q connectors'],
        detail:['需要输出基带时，可选模拟或数字 I/Q 端口作为目标，再开启相应输出。可用端口取决于硬件。',
          'To output baseband, select an analog or digital I/Q connector as the destination and enable that output. Available ports depend on installed hardware.'],
        sim:['iouts','I/Q Outputs'], refs:['route']
      },{
        id:'timing', title:['参考与基带触发','Reference and baseband trigger'], signal:['频率参考或触发边沿 → 频率同步或基带播放时序','Frequency reference or trigger edge → frequency synchronization or playback timing'],
        detail:['Reference Frequency 设置本振的频率基准。基带外触发可以通过配置后的 USER 端口控制波形播放时刻。RF Sweep / List 使用独立的触发设置。',
          'Reference Frequency configures the oscillator reference. A configured USER port can trigger baseband playback. RF Sweep / List has separate trigger settings.'],
        part:['ref','参考时钟节点','Reference clock node'], sim:['reference','Reference Frequency'], refs:['trigger','ref']
      },{
        id:'platform', title:['控制与供电','Control and power'], signal:['面板设置 → 系统路由、输出配置与状态','Panel settings → system routing, output configuration, and status'],
        detail:['触屏功能框图与面板按键负责设置波形、路由和输出。系统配置决定可调用的信号路径；电源为整机提供运行条件。',
          'The touch-screen block diagram and panel controls configure waveforms, routing, and outputs. System configuration determines the available paths, and the power supply supports instrument operation.'],
        part:['cpu','系统控制节点','System controller node'], refs:['blocks','system']
      }
    ],
    exercise:{
      title:['把连续波发给 FSW13','Send a CW signal to the FSW13'],
      text:['在双机练习中连接 RF A 和 RF INPUT。启动连续波示例，在 SMW 上改频率或电平，再到 FSW 找峰并比较读数。',
        'In the linked workshop, connect RF A to RF INPUT. Start the CW example, change frequency or level on the SMW, then find the peak on the FSW and compare the readings.'],
      target:['lab','smw-fsw']
    }
  }
];
