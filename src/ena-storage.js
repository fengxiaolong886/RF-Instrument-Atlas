export const saveTypes = Object.freeze(['State Only', 'State & Cal', 'State & Trace', 'All']);

const isStateSlot = label => typeof label === 'string' && /^State0[1-8]$/.test(label);

export function writeSlot(sim, label) {
  if (!isStateSlot(label) || !saveTypes.includes(sim.saveType)) return false;

  const includeCal = sim.saveType === 'State & Cal' || sim.saveType === 'All';
  const includeTrace = sim.saveType === 'State & Trace' || sim.saveType === 'All';
  const channels = sim.channels.map(channel => {
    const snapshot = { ...channel };
    if (!includeCal) {
      snapshot.corrected = false;
      snapshot.availableCal = false;
      snapshot.correctedPorts = null;
      snapshot.calibrationSettings = null;
      snapshot.calibrationSets = [];
    }
    if (!includeTrace) {
      snapshot.traces = channel.traces.map(trace => ({ ...trace, samples: [], memory: null }));
    }
    return snapshot;
  });

  // Record the trigger source with the saved traces so recall can display them before a new sweep.
  sim.slots[label] = structuredClone({
    channels,
    channelIndex: sim.channelIndex,
    channelCount: sim.channelCount,
    source: includeTrace && sim.autoTriggerSource ? 'Manual' : sim.source,
    scope: sim.scope,
    ...Object.fromEntries(['rfOut','triggerEvent','averageTrigger','externalEdge','invert','frequencies','updateDisplay','channelMax','wide']
      .filter(key => Object.hasOwn(sim,key)).map(key => [key,sim[key]]))
  });
  return true;
}

export function readSlot(sim, label) {
  if (!isStateSlot(label) || !Object.hasOwn(sim.slots, label)) return false;
  Object.assign(sim, structuredClone(sim.slots[label]));
  return true;
}

