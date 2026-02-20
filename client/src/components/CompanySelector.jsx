const CompanySelector = ({ selectedCompany, onSelect }) => {
  const companies = {
    franca: 'FRANCA',
    mogiana: 'MOGIANA',
    litoral: 'LITORAL',
    imperatriz: 'IMPERATRIZ'
  }

  return (
    <div className="flex items-center gap-4">
      <label className="text-white font-semibold">Empresa:</label>
      <select
        value={selectedCompany}
        onChange={(e) => onSelect(e.target.value)}
        className="px-4 py-2 bg-white/20 text-white rounded-lg border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {Object.entries(companies).map(([key, name]) => (
          <option key={key} value={key} className="bg-gray-800 text-white">
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}

export default CompanySelector

