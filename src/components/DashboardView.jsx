import React from 'react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from 'recharts';
import { ShieldAlert, Users, Award, TrendingUp } from 'lucide-react';

// Helper to clean and group vet complaints
const cleanComplaint = (q) => {
  if (!q) return '';
  let str = String(q).trim();
  if (str.toLowerCase().startsWith('abdominal') || str.toLowerCase().includes('abdominais')) return 'Abdominal';
  if (str.toLowerCase().includes('pele') || str.toLowerCase().includes('tecidos moles') || str.toLowerCase().includes('pele e tecidos')) return 'Pele/Tecidos Moles';
  if (str.toLowerCase().includes('trauma')) return 'Trauma';
  if (str.toLowerCase().includes('intoxicação') || str.toLowerCase().includes('ambiental') || str.toLowerCase().includes('intoxic')) return 'Intoxicação/Ambiental';
  if (str.toLowerCase().includes('oncologic') || str.toLowerCase().includes('oncológico')) return 'Oncológico';
  if (str.toLowerCase().includes('neurolog')) return 'Neurológico';
  if (str.toLowerCase().includes('urogenital')) return 'Urogenital';
  if (str.toLowerCase().includes('cardiovascular')) return 'Cardiovascular';
  if (str.toLowerCase().includes('respiratór')) return 'Respiratória';
  if (str.toLowerCase().includes('reprodutiv')) return 'Reprodutiva';
  if (str.toLowerCase().includes('ácido base') || str.toLowerCase().includes('eletrolítica') || str.toLowerCase().includes('endócrina') || str.toLowerCase().includes('endocrina')) return 'Metabólica/Endócrina';
  if (str.toLowerCase().includes('oftal')) return 'Oftálmico';
  
  // Default format: Capitalize first letter
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

// Custom tooltip styling
const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="custom-chart-tooltip" style={{ background: '#ffffff', border: '1px solid #ddd', padding: '0.5rem 0.75rem', borderRadius: '4px' }}>
        <p style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1e293b', marginBottom: '0.2rem' }}>{payload[0].name || data.name || data.Categoria}</p>
        <p style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600, margin: 0 }}>
          Quantidade: {payload[0].value} {data.percentage ? `(${data.percentage}%)` : ''}
        </p>
      </div>
    );
  }
  return null;
};

export default function DashboardView({ data, columns }) {
  // Helper to dynamically find a column name regardless of casing, accents or separator spacing
  const findColName = (cols, animalKeywords, subKeywords) => {
    return cols.find(c => {
      const name = c.name.toLowerCase();
      const matchesAnimal = animalKeywords.some(kw => name.includes(kw));
      const matchesSub = subKeywords.some(kw => name.includes(kw));
      return matchesAnimal && matchesSub;
    })?.name;
  };

  // Find the list of Dog and Cat columns dynamically
  const dogColsList = columns.filter(c => {
    const name = c.name.toLowerCase();
    return name.includes('cão') || name.includes('cãe') || name.includes('cae');
  });
  const catColsList = columns.filter(c => {
    const name = c.name.toLowerCase();
    return name.includes('gato');
  });
  
  const isVetData = dogColsList.length > 0 && catColsList.length > 0;

  if (isVetData) {
    const dogRaceCol = findColName(columns, ['cão', 'cãe', 'cae'], ['raça', 'raca']) || 'CÃES_Raça';
    const dogSexCol = findColName(columns, ['cão', 'cãe', 'cae'], ['sexo']) || 'CÃES_Sexo';
    const dogComplaintCol = findColName(columns, ['cão', 'cãe', 'cae'], ['queixa']) || 'CÃES_Queixa';

    const catRaceCol = findColName(columns, ['gato'], ['raça', 'raca']) || 'GATOS_Raça';
    const catSexCol = findColName(columns, ['gato'], ['sexo']) || 'GATOS_Sexo';
    const catComplaintCol = findColName(columns, ['gato'], ['queixa']) || 'GATOS_Queixa';

    // Count species
    let dogsCount = 0;
    let catsCount = 0;

    // Collect all complaints, breeds, sex for unified list
    const allComplaints = {};
    const allBreeds = {};
    const sexCounts = { 'Macho': 0, 'Fêmea': 0, 'Não informado': 0 };

    data.forEach(row => {
      // Process dog entries
      const dogRace = row[dogRaceCol];
      const dogSex = row[dogSexCol];
      const dogComplaint = row[dogComplaintCol];

      if (dogRace || dogSex || dogComplaint) {
        dogsCount++;
        
        // Sex
        if (dogSex) {
          const s = String(dogSex).trim().toLowerCase();
          if (s.startsWith('m')) sexCounts['Macho']++;
          else if (s.startsWith('f')) sexCounts['Fêmea']++;
          else sexCounts['Não informado']++;
        }

        // Complaint
        const q = cleanComplaint(dogComplaint);
        if (q) allComplaints[q] = (allComplaints[q] || 0) + 1;

        // Breed
        if (dogRace) {
          const r = String(dogRace).trim();
          allBreeds[r] = (allBreeds[r] || 0) + 1;
        }
      }

      // Process cat entries
      const catRace = row[catRaceCol];
      const catSex = row[catSexCol];
      const catComplaint = row[catComplaintCol];

      if (catRace || catSex || catComplaint) {
        catsCount++;

        // Sex
        if (catSex) {
          const s = String(catSex).trim().toLowerCase();
          if (s.startsWith('m')) sexCounts['Macho']++;
          else if (s.startsWith('f')) sexCounts['Fêmea']++;
          else sexCounts['Não informado']++;
        }

        // Complaint
        const q = cleanComplaint(catComplaint);
        if (q) allComplaints[q] = (allComplaints[q] || 0) + 1;

        // Breed
        if (catRace) {
          const r = String(catRace).trim();
          allBreeds[r] = (allBreeds[r] || 0) + 1;
        }
      }
    });

    const totalSpecies = dogsCount + catsCount || 1;
    const speciesData = [
      { name: 'Cães', value: dogsCount, percentage: ((dogsCount / totalSpecies) * 100).toFixed(1) },
      { name: 'Gatos', value: catsCount, percentage: ((catsCount / totalSpecies) * 100).toFixed(1) }
    ];

    // Top 5 Complaints
    const sortedComplaints = Object.keys(allComplaints)
      .map(name => ({ name, value: allComplaints[name] }))
      .sort((a, b) => b.value - a.value);

    const totalComplaintsTop5 = sortedComplaints.slice(0, 5).reduce((sum, item) => sum + item.value, 0) || 1;
    const complaintsData = sortedComplaints.slice(0, 5).map(item => ({
      ...item,
      percentage: ((item.value / totalComplaintsTop5) * 100).toFixed(1)
    }));

    // Sex Data
    const totalSex = Object.values(sexCounts).reduce((sum, val) => sum + val, 0) || 1;
    const sexData = Object.keys(sexCounts)
      .map(name => ({ name, value: sexCounts[name], percentage: ((sexCounts[name] / totalSex) * 100).toFixed(1) }))
      .filter(item => item.value > 0);

    // Top 5 Breeds
    const breedData = Object.keys(allBreeds)
      .map(name => ({ name, value: allBreeds[name] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    // Colors matching user's Plotly dashboard
    const speciesColors = ['#3498db', '#e74c3c']; // Cães: Blue, Gatos: Red
    const complaintColors = ['#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#95a5a6']; // Plotly colors
    const sexColors = ['#0ea5e9', '#ec4899', '#94a3b8']; // Blue, Pink, Gray

    return (
      <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* VET STATS CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(52, 152, 219, 0.1)', color: '#3498db', borderRadius: '12px' }}>
              <Users size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total de Pacientes</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{totalSpecies}</h3>
            </div>
          </div>
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(231, 76, 60, 0.1)', color: '#e74c3c', borderRadius: '12px' }}>
              <ShieldAlert size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Gatos Atendidos</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{catsCount}</h3>
            </div>
          </div>
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(46, 204, 113, 0.1)', color: '#2ecc71', borderRadius: '12px' }}>
              <Award size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Cães Atendidos</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{dogsCount}</h3>
            </div>
          </div>
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(155, 89, 182, 0.1)', color: '#9b59b6', borderRadius: '12px' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Queixas Mapeadas</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{Object.keys(allComplaints).length}</h3>
            </div>
          </div>
        </div>

        {/* CLINIC CHARTS GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '2rem' }}>
          
          {/* Chart 1: Distribuição por Espécie */}
          <div className="glass-card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
              Distribuição por Espécie
            </h4>
            <div style={{ flex: 1, minHeight: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  <Pie
                    data={speciesData}
                    cx="50%"
                    cy="45%"
                    innerRadius={0}
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percentage }) => `${name}: ${percentage}%`}
                    style={{ outline: 'none' }}
                  >
                    {speciesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={speciesColors[index % speciesColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Top 5 Queixas Clínicas */}
          <div className="glass-card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
              Top 5 Queixas Clínicas (Geral)
            </h4>
            <div style={{ flex: 1, minHeight: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  <Pie
                    data={complaintsData}
                    cx="50%"
                    cy="45%"
                    innerRadius={50}
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percentage }) => `${percentage}%`}
                    style={{ outline: 'none' }}
                  >
                    {complaintsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={complaintColors[index % complaintColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Distribuição por Gênero */}
          <div className="glass-card" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
              Distribuição por Gênero
            </h4>
            <div style={{ flex: 1, minHeight: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  <Pie
                    data={sexData}
                    cx="50%"
                    cy="45%"
                    innerRadius={0}
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percentage }) => `${name}: ${percentage}%`}
                    style={{ outline: 'none' }}
                  >
                    {sexData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={sexColors[index % sexColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Top 8 Raças */}
          <div className="glass-card" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
              Top Raças Atendidas
            </h4>
            <div style={{ flex: 1, minHeight: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breedData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.08)" />
                  <XAxis type="number" stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                  <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" width={100} style={{ fontSize: '0.75rem', fontWeight: 500 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // DEFAULT DYNAMIC DASHBOARD FOR ANY OTHER DATABASE
  // -------------------------------------------------------------
  
  // Find top categorical columns (up to 3)
  const catColumns = columns.filter(c => c.type === 'categorical').slice(0, 3);

  if (catColumns.length === 0) {
    return (
      <div className="glass-card empty-state" style={{ minHeight: '300px' }}>
        <h3>Sem dados de categoria</h3>
        <p>Não há colunas de categoria suficientes para gerar um painel automatizado.</p>
      </div>
    );
  }

  // For each categorical column, build frequency dataset
  const dashboardCharts = catColumns.map(col => {
    const counts = {};
    data.forEach(row => {
      let val = row[col.name];
      if (val === undefined || val === null || String(val).trim() === '') {
        val = 'Não informado';
      } else {
        val = String(val).trim();
      }
      counts[val] = (counts[val] || 0) + 1;
    });

    const chartData = Object.keys(counts)
      .map(key => ({ name: key, value: counts[key] }))
      .sort((a, b) => b.value - a.value);

    return {
      colName: col.name,
      chartData: chartData.slice(0, 10), // Limit top 10 categories
      totalCount: chartData.length
    };
  });

  const genericColors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e'];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.5rem' }}>
        Visão Geral dos Dados ({data.length} registros)
      </h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        {dashboardCharts.map((chart, idx) => (
          <div key={chart.colName} className="glass-card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, textAlign: 'center', marginBottom: '1.25rem', textTransform: 'capitalize' }}>
              Distribuição de {chart.colName}
            </h4>
            
            <div style={{ flex: 1, minHeight: '260px' }}>
              {chart.chartData.length <= 4 ? (
                // Use Pie Chart for small categories
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Pie
                      data={chart.chartData}
                      cx="50%"
                      cy="45%"
                      outerRadius={85}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      style={{ outline: 'none' }}
                    >
                      {chart.chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={genericColors[index % genericColors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                // Use Bar Chart for larger categories
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart.chartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.08)" />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                    <YAxis stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" fill={genericColors[idx % genericColors.length]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export { cleanComplaint };
