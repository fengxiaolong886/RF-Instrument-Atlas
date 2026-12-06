const edit = (label,zh,field,unit,min=0,max=Infinity) => ({label,zh,field,unit,min,max});
const select = (field, ...values) => values.map(label=>({label,set:[field,label]}));
const action = (label,zh,command) => ({label,zh,command});
const next = (label,zh,menu) => ({label,zh,menu});
export const menus = {
  home:[next('Frequency','频率','freq'),next('Span','跨度','span'),next('Amplitude','幅度','ampt'),next('Bandwidth','带宽','bw'),next('Measurement','测量','meas'),next('Setup','设置','setup')],
  freq:[edit('Center','中心频率','center','Hz',2),edit('Start','起始频率','start','Hz',2),edit('Stop','终止频率','stop','Hz',2)],
  span:[edit('Span','跨度','span','Hz'),action('Full Span','全跨度','full'),action('Zero Span','零跨度','zero')],
  ampt:[edit('Ref Level','参考电平','reference','dBm',-150,30),edit('Range / Div','每格刻度','division','dB',.1,20),edit('RF Attenuation','RF 衰减','attenuation','dB',0,70)],
  bw:[edit('Res BW','分辨率带宽','rbw','Hz',1,10e6),edit('Video BW','视频带宽','vbw','Hz',1,10e6),action('Auto RBW / VBW','自动带宽','autobw')],
  sweep:[edit('Sweep Time','扫频时间','sweepTime','s',.0001,60),action('Run Single','单次运行','single'),action('Run Continuous','连续运行','cont'),action('Abort','停止','abort')],
  trace:[...select('traceMode','Clear Write','Max Hold','Min Hold','Average','View'),next('Detector','检测器','detector')],
  detector:select('detector','Auto Peak','Positive Peak','Negative Peak','RMS','Sample'),
  trig:[...select('trigger','Free Run','External 1','External 2','External 3','IF Power'),edit('Trigger Level','触发电平','triggerLevel','dBm',-150,30)],
  marker:[action('Marker On','启用标记','mark'),action('Marker Off','关闭标记','markoff'),action('Delta Mode','差值模式','delta'),action('Peak Search','寻找峰值','peak')],
  mkrfun:[action('Frequency Counter','频率计数','counter'),action('Marker Noise','噪声标记','mnoise'),action('Normal','普通标记','normal')],
  mkrto:[action('Marker to Center','标记频率设为中心','mcenter'),action('Marker to Ref Level','标记电平设为参考','mref')],
  meas:[...select('measurement','Spectrum','Channel Power ACLR','Occupied Bandwidth'),next('Measurement Config','测量配置','measconfig')],
  measconfig:[edit('Channel Bandwidth','信道带宽','channelBW','Hz',10,100e6),edit('Channel Spacing','信道间隔','spacing','Hz',10,500e6)],
  lines:[edit('Upper Limit','上限线','limit','dBm',-170,30),action('Limit Off','关闭限值','nolim')],
  io:[edit('External Attenuation','外部衰减修正','correction','dB',-100,100),next('Trigger','触发','trig'),action('Export Trace','导出迹线','export')],
  setup:[next('Alignment','自校准','align'),next('System Config','系统配置','sysconfig'),next('Reference Frequency','频率参考','ref')],
  align:[action('Start Self Alignment','启动自校准','align')],
  sysconfig:[action('Versions + Options','版本与选件','options')],
  ref:[...select('referenceSource','Internal','External'),edit('External Reference','外部参考频率','externalRef','Hz',1e6,50e6)],
  mode:[action('Spectrum','频谱','spec'),action('5G NR overview','5G NR 概览','nr')],
  nr:[action('Signal Description','信号描述','nrDesc'),action('Radio Frame Config','无线帧配置','nrRadio'),action('Trigger / Signal Capture','触发与采集','nrCapture'),action('Results','结果窗口','nrResults')]
};
