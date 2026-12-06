export const verificationProtocol='rf-atlas.verification.v1';

export function watchVerification({setup,update,snapshot}){
  if(parent===window)return;
  let active=false;
  window.addEventListener('message',event=>{
    if(event.source!==parent||event.data?.protocol!==verificationProtocol)return;
    const {type,config,request}=event.data;
    if(type==='setup'){
      setup(config);
      active=true;
      parent.postMessage({protocol:verificationProtocol,type:'ready'},'*');
    }else if(active&&type==='update')update?.(config);
    else if(active&&type==='capture'){
      parent.postMessage({protocol:verificationProtocol,type:'evidence',request,data:snapshot()},'*');
    }
  });
}
