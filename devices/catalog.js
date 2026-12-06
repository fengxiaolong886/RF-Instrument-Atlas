const commonPanelStyle='src/fsw/style.css';
export const categories={
  network:['矢量网络分析仪','Vector network analyzer'],
  spectrum:['频谱分析仪','Spectrum analyzer'],
  generator:['矢量信号发生器','Vector signal generator']
};

export const devices=[
  {id:'e5071c',model:'E5071C',brand:'Keysight',category:'network',range:'300 kHz – 20 GHz',
    description:['四端口 S 参数测量与 N4691B 电子校准。','Four-port S-parameters and N4691B electronic calibration.'],
    aliases:['ENA','VNA','矢网','网络分析','安捷伦','是德'],cover:'devices/e5071c-assets/model-front.png',coverPosition:'50% 50%',
    page:{source:'src',output:'E5071C.html',styles:['src/style.css']}},
  {id:'fsw13',model:'FSW13',brand:'Rohde & Schwarz',category:'spectrum',range:'2 Hz – 13.6 GHz',
    description:['扫频、RBW、峰值标记、外触发和邻道功率。','Sweeps, RBW, peak markers, external triggers and ACLR.'],
    aliases:['FSW','R&S','罗德与施瓦茨','频谱仪','信号分析'],cover:'devices/fsw13-assets/model-front.png',coverPosition:'50% 50%',
    page:{source:'src/fsw',output:'FSW13.html',styles:[commonPanelStyle]}},
  {id:'smw200a',model:'SMW200A',brand:'Rohde & Schwarz',category:'generator',range:'100 kHz – 6 GHz',
    description:['双路 RF、I/Q 基带、ARB 回放与触发。','Dual RF paths, IQ baseband, ARB playback and triggering.'],
    aliases:['SMW','R&S','罗德与施瓦茨','信号源','信号发生器'],cover:'devices/smw200a-assets/model-front.png',coverPosition:'50% 50%',
    page:{source:'src/smw',output:'SMW200A.html',styles:[commonPanelStyle,'src/smw/style.css']}}
];

export const workshops=[
  {id:'smw-fsw',title:['信号源与频谱仪联动','Generator and spectrum analyzer'],
    description:['连接虚拟 RF 电缆，调电平、找载波、观察调制谱。','Connect a virtual RF cable, adjust the level, find a carrier, and view a modulated spectrum.'],
    members:{generator:'smw200a',analyzer:'fsw13'},path:'SMW200A RF A → FSW13 RF INPUT',
    page:{source:'src/lab',output:'SMW-FSW-Lab.html',styles:[]}}
];


