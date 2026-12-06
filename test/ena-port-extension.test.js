import test from 'node:test';
import assert from 'node:assert/strict';
import {newExtensionPort, extensionLoss, extendPorts} from '../src/ena-port-extension.js';

test('one-point and two-point loss use the exact published frequency laws',()=>{
  const p={...newExtensionPort(),loss1:2,freq1:1e9,freq2:4e9,loss2:8,include1:true};
  assert.equal(extensionLoss(4e9,p),4);
  assert.equal(extensionLoss(2e9,{...p,include2:true}),4);
  assert.equal(extensionLoss(4e9,{...p,include2:true}),8);
});

test('reflection applies one port twice and transmission applies one pass at each port',()=>{
  const ports=[{...newExtensionPort(),coax:1e-9,dcLoss:1},newExtensionPort()];
  const trace=[[1e9,-10,-30]];
  assert.deepEqual(extendPorts(trace,'S11',{enabled:true,ports}),[[1e9,-8,690]]);
  assert.deepEqual(extendPorts(trace,'S21',{enabled:true,ports}),[[1e9,-9,330]]);
  assert.equal(extendPorts(trace,'S11',{enabled:false,ports}),trace);
});
