/**
 * Seletor de instância Evolution API
 * Mantém a instância atual em memória
 */
const instances = require('../config/instances');

let selectedInstanceId = process.env.EVOLUTION_INSTANCE_DEFAULT || instances[0]?.id || 'omnibot2';

function getInstances() {
  return instances.map(({ id, name, instanceName }) => ({
    id,
    name,
    instanceName
  }));
}

function getCurrentInstance() {
  const inst = instances.find(i => i.id === selectedInstanceId) || instances[0];
  return {
    id: inst.id,
    name: inst.name,
    instanceName: inst.instanceName,
    apiKey: inst.apiKey
  };
}

function setCurrentInstance(instanceId) {
  const inst = instances.find(i => i.id === instanceId);
  if (inst) {
    selectedInstanceId = instanceId;
    return inst;
  }
  return null;
}

function getInstance(instanceId) {
  const inst = instances.find(i => i.id === instanceId) || instances[0];
  return inst ? { id: inst.id, name: inst.name, instanceName: inst.instanceName, apiKey: inst.apiKey } : null;
}

module.exports = {
  getInstances,
  getCurrentInstance,
  setCurrentInstance,
  getInstance
};
