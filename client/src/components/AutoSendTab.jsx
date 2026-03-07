import { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit2, Play, Clock, Calendar, Filter } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002');

const AutoSendTab = ({ selectedCompany }) => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    company: selectedCompany || 'franca',
    time: '00:00',
    days: ['all'],
    filters: [],
    delayMinutes: 7,
    instanceId: 'omnibot2',
    active: true
  });

  const instanceOptions = [
    { value: 'omnibot2', label: 'OmniBot 2' },
    { value: 'vinicius', label: 'Vinicius' },
    { value: 'douglas', label: 'Douglas' }
  ];

  const daysOptions = [
    { value: 'all', label: 'Todos os Dias' },
    { value: 'monday', label: 'Segunda-feira' },
    { value: 'tuesday', label: 'Terça-feira' },
    { value: 'wednesday', label: 'Quarta-feira' },
    { value: 'thursday', label: 'Quinta-feira' },
    { value: 'friday', label: 'Sexta-feira' },
    { value: 'saturday', label: 'Sábado' },
    { value: 'sunday', label: 'Domingo' }
  ];

  const filterOptions = [
    { value: 'dueToday', label: 'Vencem Hoje' },
    { value: 'overdue', label: 'Vencidos' },
    { value: 'installments', label: 'Parcelamentos' }
  ];

  const companyOptions = [
    { value: 'all', label: 'TODAS AS EMPRESAS' },
    { value: 'franca', label: 'FRANCA' },
    { value: 'litoral', label: 'LITORAL' },
    { value: 'mogiana', label: 'MOGIANA' },
    { value: 'imperatriz', label: 'IMPERATRIZ' }
  ];

  useEffect(() => {
    fetchSchedules();
  }, []);

  useEffect(() => {
    if (selectedCompany) {
      setFormData(prev => ({ ...prev, company: selectedCompany }));
    }
  }, [selectedCompany]);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/auto-send/schedules`);
      if (response.data.success) {
        setSchedules(response.data.data);
      }
    } catch (error) {
      console.error('Erro ao buscar agendamentos:', error);
      alert('Erro ao buscar agendamentos: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingSchedule) {
        await axios.put(`${API_URL}/api/auto-send/schedules/${editingSchedule.id}`, formData);
      } else {
        await axios.post(`${API_URL}/api/auto-send/schedules`, formData);
      }
      
      setShowModal(false);
      setEditingSchedule(null);
      resetForm();
      fetchSchedules();
    } catch (error) {
      console.error('Erro ao salvar agendamento:', error);
      alert('Erro ao salvar agendamento: ' + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este agendamento?')) {
      return;
    }
    
    try {
      await axios.delete(`${API_URL}/api/auto-send/schedules/${id}`);
      fetchSchedules();
    } catch (error) {
      console.error('Erro ao excluir agendamento:', error);
      alert('Erro ao excluir agendamento: ' + error.message);
    }
  };

  const handleEdit = (schedule) => {
    setEditingSchedule(schedule);
    setFormData({
      name: schedule.name,
      company: schedule.company,
      time: schedule.time,
      days: schedule.days,
      filters: schedule.filters,
      delayMinutes: schedule.delayMinutes || 7,
      instanceId: schedule.instanceId || 'omnibot2',
      active: schedule.active !== false
    });
    setShowModal(true);
  };

  const handleExecute = async (id) => {
    try {
      await axios.post(`${API_URL}/api/auto-send/schedules/${id}/execute`);
      alert('Agendamento executado com sucesso!');
      fetchSchedules();
    } catch (error) {
      console.error('Erro ao executar agendamento:', error);
      alert('Erro ao executar agendamento: ' + error.message);
    }
  };

  const handleToggleActive = async (schedule) => {
    try {
      await axios.put(`${API_URL}/api/auto-send/schedules/${schedule.id}`, {
        active: !schedule.active
      });
      fetchSchedules();
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      alert('Erro ao alterar status: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      company: selectedCompany || 'franca',
      time: '00:00',
      days: ['all'],
      filters: [],
      delayMinutes: 7,
      instanceId: 'omnibot2',
      active: true
    });
  };

  const handleDaysChange = (day) => {
    setFormData(prev => {
      if (day === 'all') {
        return { ...prev, days: ['all'] };
      }
      
      const newDays = prev.days.includes(day)
        ? prev.days.filter(d => d !== day)
        : [...prev.days.filter(d => d !== 'all'), day];
      
      return { ...prev, days: newDays.length === 0 ? ['all'] : newDays };
    });
  };

  const handleFiltersChange = (filter) => {
    setFormData(prev => {
      const newFilters = prev.filters.includes(filter)
        ? prev.filters.filter(f => f !== filter)
        : [...prev.filters, filter];
      
      return { ...prev, filters: newFilters };
    });
  };

  const formatDays = (days) => {
    if (days.includes('all')) {
      return 'Todos os Dias';
    }
    
    const dayLabels = {
      'monday': 'Seg',
      'tuesday': 'Ter',
      'wednesday': 'Qua',
      'thursday': 'Qui',
      'friday': 'Sex',
      'saturday': 'Sáb',
      'sunday': 'Dom'
    };
    
    return days.map(d => dayLabels[d] || d).join(', ');
  };

  const formatFilters = (filters) => {
    const filterLabels = {
      'dueToday': 'Vencem Hoje',
      'overdue': 'Vencidos',
      'installments': 'Parcelamentos'
    };
    
    return filters.map(f => filterLabels[f] || f).join(' + ');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">📅 Envios Automáticos</h2>
          <p className="text-white/80">Configure agendamentos para envio automático de mensagens</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingSchedule(null);
            setShowModal(true);
          }}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Novo Agendamento
        </button>
      </div>

      {/* Lista de Agendamentos */}
      <div className="glass rounded-2xl p-6">
        {loading ? (
          <div className="text-center py-8 text-white/80">Carregando...</div>
        ) : schedules.length === 0 ? (
          <div className="text-center py-8 text-white/80">
            Nenhum agendamento configurado. Clique em "Novo Agendamento" para criar um.
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className={`p-4 rounded-lg border-2 transition-all ${
                  schedule.active
                    ? 'bg-white/10 border-green-500/50'
                    : 'bg-white/5 border-gray-500/50 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{schedule.name}</h3>
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          schedule.active
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-500 text-white'
                        }`}
                      >
                        {schedule.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-white/80">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span className="font-semibold">Horário:</span>
                        <span>{schedule.time}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span className="font-semibold">Dias:</span>
                        <span>{formatDays(schedule.days)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4" />
                        <span className="font-semibold">Filtros:</span>
                        <span>{formatFilters(schedule.filters)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Empresa:</span>
                        <span className="uppercase">{schedule.company}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Instância:</span>
                        <span>
                          {instanceOptions.find(o => o.value === schedule.instanceId)?.label || schedule.instanceId || 'OmniBot 2'}
                        </span>
                      </div>
                      
                      {schedule.lastRun && (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Última execução:</span>
                          <span>{new Date(schedule.lastRun).toLocaleString('pt-BR')}</span>
                        </div>
                      )}
                      
                      {schedule.runCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Execuções:</span>
                          <span>{schedule.runCount}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleExecute(schedule.id)}
                      className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                      title="Executar agora"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(schedule)}
                      className="p-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(schedule)}
                      className={`p-2 rounded-lg transition-colors ${
                        schedule.active
                          ? 'bg-gray-500 hover:bg-gray-600'
                          : 'bg-green-500 hover:bg-green-600'
                      } text-white`}
                      title={schedule.active ? 'Desativar' : 'Ativar'}
                    >
                      {schedule.active ? '⏸' : '▶'}
                    </button>
                    <button
                      onClick={() => handleDelete(schedule.id)}
                      className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Criação/Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass rounded-2xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-white mb-6">
              {editingSchedule ? 'Editar Agendamento' : 'Novo Agendamento'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-white mb-2">Nome do Agendamento</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  required
                  placeholder="Ex: Envio Manhã - Vencidos"
                />
              </div>
              
              <div>
                <label className="block text-white mb-2">Instância WhatsApp (quem fará a cobrança)</label>
                <select
                  value={formData.instanceId}
                  onChange={(e) => setFormData({ ...formData, instanceId: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-800 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  style={{ backgroundColor: '#1f2937', color: 'white', appearance: 'auto' }}
                >
                  {instanceOptions.map(opt => (
                    <option key={opt.value} value={opt.value} style={{ backgroundColor: '#1f2937', color: 'white' }}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-white mb-2">Empresa</label>
                <select
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-800 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  style={{ 
                    backgroundColor: '#1f2937',
                    color: 'white',
                    appearance: 'auto'
                  }}
                  required
                >
                  {companyOptions.map(opt => (
                    <option 
                      key={opt.value} 
                      value={opt.value}
                      style={{ 
                        backgroundColor: '#1f2937',
                        color: 'white'
                      }}
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-white mb-2">Horário (HH:MM)</label>
                <input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>
              
              <div>
                <label className="block text-white mb-2">Dias da Semana</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {daysOptions.map(day => (
                    <label
                      key={day.value}
                      className={`flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                        formData.days.includes(day.value)
                          ? 'bg-blue-500 text-white'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.days.includes(day.value)}
                        onChange={() => handleDaysChange(day.value)}
                        className="hidden"
                      />
                      <span>{day.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-white mb-2">Filtros (Selecione um ou mais)</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {filterOptions.map(filter => (
                    <label
                      key={filter.value}
                      className={`flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                        formData.filters.includes(filter.value)
                          ? 'bg-purple-500 text-white'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.filters.includes(filter.value)}
                        onChange={() => handleFiltersChange(filter.value)}
                        className="hidden"
                      />
                      <span>{filter.label}</span>
                    </label>
                  ))}
                </div>
                {formData.filters.length === 0 && (
                  <p className="text-red-400 text-sm mt-2">Selecione pelo menos um filtro</p>
                )}
              </div>
              
              <div>
                <label className="block text-white mb-2">Delay entre mensagens (minutos)</label>
                <input
                  type="number"
                  value={formData.delayMinutes}
                  onChange={(e) => setFormData({ ...formData, delayMinutes: parseInt(e.target.value) || 7 })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  min="1"
                  required
                />
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-5 h-5"
                />
                <label className="text-white">Agendamento ativo</label>
              </div>
              
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={formData.filters.length === 0}
                  className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingSchedule ? 'Salvar Alterações' : 'Criar Agendamento'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSchedule(null);
                    resetForm();
                  }}
                  className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AutoSendTab;

