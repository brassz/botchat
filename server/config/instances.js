/**
 * Configuração das instâncias Evolution API
 * Cada instância tem nome e API key próprios
 */
module.exports = [
  {
    id: 'omnibot2',
    name: 'OmniBot 2',
    instanceName: 'omni2',
    apiKey: process.env.EVOLUTION_API_KEY || '47D7D2601B26-4433-A14E-19C9C521E405'
  },
  {
    id: 'vinicius',
    name: 'Vinicius',
    instanceName: 'vinicius',
    apiKey: '142CE646BFB4-49A2-9BB5-D775F2B4FD22'
  },
  {
    id: 'douglas',
    name: 'Douglas',
    instanceName: 'douglas',
    apiKey: 'C90BA26A8886-42A1-88CA-32876067F1D2'
  }
];
