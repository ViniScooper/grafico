import React, { useRef, useState } from 'react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from 'recharts';
import html2canvas from 'html2canvas';
import { ShieldAlert, Users, Award, TrendingUp, Download, Plus, BarChart2, PieChart as PieIcon, X, TableProperties } from 'lucide-react';
import CategoryDetailsTable from './CategoryDetailsTable';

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
      <div className="custom-chart-tooltip" style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: '0.5rem 0.75rem', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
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
  const [customChartCol, setCustomChartCol] = useState('');
  const [customChartType, setCustomChartType] = useState('bar'); // 'bar' or 'pie'
  const [showAllComplaints, setShowAllComplaints] = useState(false);
  const [showAllBreeds, setShowAllBreeds] = useState(false);
  const [showAllCustom, setShowAllCustom] = useState(false);
  const [showComplaintsTable, setShowComplaintsTable] = useState(false);
  const [showCustomTable, setShowCustomTable] = useState(false);
  
  // Visibility states for the default cards
  const [visibleCharts, setVisibleCharts] = useState({
    species: true,
    complaints: true,
    gender: true,
    breeds: true
  });

  // Card Refs for exporting individual charts
  const cardSpeciesRef = useRef(null);
  const cardComplaintsRef = useRef(null);
  const cardGenderRef = useRef(null);
  const cardBreedsRef = useRef(null);
  const cardCustomRef = useRef(null);

  // Dynamic column cleaning helper
  const getCleanHeader = (name) => {
    if (name.startsWith('CÃES_')) return `Cachorro - ${name.replace('CÃES_', '')}`;
    if (name.startsWith('GATOS_')) return `Gato - ${name.replace('GATOS_', '')}`;
    return name;
  };

  // Helper to dynamically find a column name regardless of casing, accents or separator spacing
  const findColName = (cols, animalKeywords, subKeywords) => {
    return cols.find(c => {
      const name = c.name.toLowerCase();
      const matchesAnimal = animalKeywords.some(kw => name.includes(kw));
      const matchesSub = subKeywords.some(kw => name.includes(kw));
      return matchesAnimal && matchesSub;
    })?.name;
  };

  // Export helper for a single card element
  const handleExportCard = async (cardRef, filename) => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#ffffff', // Clean white background matching light theme
        scale: 2.5, // 2.5x scale for high crisp resolution
        logging: false,
        useCORS: true
      });
      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = imgData;
      link.click();
    } catch (err) {
      console.error('Erro ao exportar o card:', err);
    }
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

    // Top 5 or All Complaints
    const sortedComplaints = Object.keys(allComplaints)
      .map(name => ({ name, value: allComplaints[name] }))
      .sort((a, b) => b.value - a.value);

    let complaintsData = [];
    if (showAllComplaints) {
      const totalComplaintsAll = sortedComplaints.reduce((sum, item) => sum + item.value, 0) || 1;
      complaintsData = sortedComplaints.map(item => ({
        ...item,
        percentage: ((item.value / totalComplaintsAll) * 100).toFixed(1)
      }));
    } else {
      const totalComplaintsTop5 = sortedComplaints.slice(0, 5).reduce((sum, item) => sum + item.value, 0) || 1;
      complaintsData = sortedComplaints.slice(0, 5).map(item => ({
        ...item,
        percentage: ((item.value / totalComplaintsTop5) * 100).toFixed(1)
      }));
    }

    // Sex Data
    const totalSex = Object.values(sexCounts).reduce((sum, val) => sum + val, 0) || 1;
    const sexData = Object.keys(sexCounts)
      .map(name => ({ name, value: sexCounts[name], percentage: ((sexCounts[name] / totalSex) * 100).toFixed(1) }))
      .filter(item => item.value > 0);

    // Top 8 or All Breeds
    const sortedBreeds = Object.keys(allBreeds)
      .map(name => ({ name, value: allBreeds[name] }))
      .sort((a, b) => b.value - a.value);

    const breedData = showAllBreeds ? sortedBreeds : sortedBreeds.slice(0, 8);

    // Calculate dynamic 5th custom chart data
    let customChartData = [];
    let customChartDataFull = [];
    let customChartDataOriginalLength = 0;
    if (customChartCol) {
      const counts = {};
      data.forEach(row => {
        let val = row[customChartCol];
        if (val === undefined || val === null || String(val).trim() === '') {
          return; // Skip empty cells (prevents counting blanks as "Não informado")
        }
        val = String(val).trim();
        if (val.length > 0) {
          val = val.charAt(0).toUpperCase() + val.slice(1);
        }
        counts[val] = (counts[val] || 0) + 1;
      });

      customChartDataFull = Object.keys(counts)
        .map(key => ({ name: key, value: counts[key] }))
        .sort((a, b) => b.value - a.value);

      customChartData = customChartDataFull;
      customChartDataOriginalLength = customChartDataFull.length;

      // Slice group for Pie
      if (customChartType === 'pie' && customChartDataFull.length > 7 && !showAllCustom) {
        const top = customChartDataFull.slice(0, 6);
        const othersCount = customChartDataFull.slice(6).reduce((sum, item) => sum + item.value, 0);
        if (othersCount > 0) {
          top.push({ name: 'Outros', value: othersCount });
        }
        customChartData = top;
      }
    }

    // Colors matching user's Plotly dashboard (expanded for high contrast)
    const speciesColors = ['#3498db', '#e74c3c']; // Cães: Blue, Gatos: Red
    const complaintColors = [
      '#ef4444', // Crimson Red
      '#3b82f6', // Bright Blue
      '#10b981', // Emerald Green
      '#f59e0b', // Amber Yellow
      '#8b5cf6', // Violet Purple
      '#f97316', // Orange
      '#ec4899', // Pink
      '#06b6d4', // Cyan
      '#14b8a6', // Teal
      '#6366f1', // Indigo
      '#a855f7', // Purple
      '#e11d48', // Rose
      '#059669', // Deep Green
      '#d97706', // Dark Yellow/Orange
      '#0891b2'  // Deep Cyan
    ];
    const sexColors = ['#0ea5e9', '#ec4899', '#94a3b8']; // Blue, Pink, Gray

    const anyChartVisible = visibleCharts.species || visibleCharts.complaints || visibleCharts.gender || visibleCharts.breeds || customChartCol;

    return (
      <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* ADD DYNAMIC 5TH CHART & VISIBILITY CONTROLS */}
        <div className="glass-card" style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
          
          {/* Custom chart selector */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Plus size={18} className="brand-icon" />
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>Gráfico Adicional:</span>
              <select 
                className="select-field" 
                style={{ width: '250px', padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                value={customChartCol}
                onChange={(e) => setCustomChartCol(e.target.value)}
              >
                <option value="">+ Selecionar coluna para adicionar gráfico...</option>
                {columns.map(col => (
                  <option key={col.name} value={col.name}>{getCleanHeader(col.name)}</option>
                ))}
              </select>
            </div>

            {customChartCol && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Layout:</span>
                <div className="tab-container" style={{ margin: 0, padding: '0.15rem' }}>
                  <button 
                    className={`tab-btn ${customChartType === 'bar' ? 'active' : ''}`}
                    onClick={() => setCustomChartType('bar')}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                  >
                    <BarChart2 size={13} style={{ marginRight: '3px' }} /> Barras
                  </button>
                  <button 
                    className={`tab-btn ${customChartType === 'pie' ? 'active' : ''}`}
                    onClick={() => setCustomChartType('pie')}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                  >
                    <PieIcon size={13} style={{ marginRight: '3px' }} /> Pizza
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Visibility Checkboxes */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Gráficos Ativos:</span>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 500 }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.species} 
                  onChange={(e) => setVisibleCharts({ ...visibleCharts, species: e.target.checked })} 
                  style={{ accentColor: 'var(--color-primary)' }}
                /> Espécie
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 500 }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.complaints} 
                  onChange={(e) => setVisibleCharts({ ...visibleCharts, complaints: e.target.checked })} 
                  style={{ accentColor: 'var(--color-primary)' }}
                /> Queixas
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 500 }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.gender} 
                  onChange={(e) => setVisibleCharts({ ...visibleCharts, gender: e.target.checked })} 
                  style={{ accentColor: 'var(--color-primary)' }}
                /> Gênero
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 500 }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.breeds} 
                  onChange={(e) => setVisibleCharts({ ...visibleCharts, breeds: e.target.checked })} 
                  style={{ accentColor: 'var(--color-primary)' }}
                /> Raças
              </label>
            </div>
          </div>

        </div>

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
        {anyChartVisible ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '2rem' }}>
            
            {/* Chart 1: Distribuição por Espécie */}
            {visibleCharts.species && (
              <div ref={cardSpeciesRef} className="glass-card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                    Distribuição por Espécie
                  </h4>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => handleExportCard(cardSpeciesRef, 'distribuicao_especie')}
                      title="Baixar PNG"
                    >
                      <Download size={15} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => setVisibleCharts({ ...visibleCharts, species: false })}
                      title="Ocultar Gráfico"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, minHeight: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      <Pie
                        data={speciesData}
                        cx="50%"
                        cy="50%"
                        innerRadius={0}
                        outerRadius={80}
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
            )}

            {visibleCharts.complaints && (
              <div ref={cardComplaintsRef} className="glass-card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                    {showAllComplaints ? 'Todas as Queixas Clínicas' : 'Top 5 Queixas Clínicas'}
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', border: '1px solid rgba(16, 185, 129, 0.25)' }}
                      onClick={() => setShowAllComplaints(!showAllComplaints)}
                    >
                      {showAllComplaints ? 'Ver Top 5' : 'Ver Todas'}
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ 
                        padding: '0.2rem 0.5rem', 
                        fontSize: '0.75rem', 
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        background: showComplaintsTable ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                        fontWeight: showComplaintsTable ? 600 : 400
                      }}
                      onClick={() => setShowComplaintsTable(!showComplaintsTable)}
                      title="Exibir tabela de detalhes com todas as queixas"
                    >
                      <TableProperties size={13} style={{ marginRight: '3px' }} />
                      Tabela
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => handleExportCard(cardComplaintsRef, showAllComplaints ? 'todas_queixas_clinicas' : 'top_queixas_clinicas')}
                      title="Baixar PNG"
                    >
                      <Download size={15} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => setVisibleCharts({ ...visibleCharts, complaints: false })}
                      title="Ocultar Gráfico"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, minHeight: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      <Pie
                        data={complaintsData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, percent }) => percent >= 0.03 ? `${(percent * 100).toFixed(0)}%` : null}
                        labelLine={(props) => {
                          if (props.percent < 0.03) return null;
                          const pts = props.points;
                          if (!pts || pts.length < 2) return null;
                          return <line x1={pts[0].x} y1={pts[0].y} x2={pts[1].x} y2={pts[1].y} stroke={props.stroke} strokeWidth={1} fill="none" />;
                        }}
                        style={{ outline: 'none' }}
                      >
                        {complaintsData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={complaintColors[index % complaintColors.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {showComplaintsTable && (
                  <CategoryDetailsTable 
                    data={sortedComplaints.map((item, index) => ({
                      ...item,
                      color: complaintColors[index % complaintColors.length]
                    }))} 
                    title="Distribuição Detalhada de Queixas Clínicas" 
                  />
                )}
              </div>
            )}

            {/* Chart 3: Distribuição por Gênero */}
            {visibleCharts.gender && (
              <div ref={cardGenderRef} className="glass-card" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                    Distribuição por Gênero
                  </h4>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => handleExportCard(cardGenderRef, 'distribuicao_genero')}
                      title="Baixar PNG"
                    >
                      <Download size={15} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => setVisibleCharts({ ...visibleCharts, gender: false })}
                      title="Ocultar Gráfico"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, minHeight: '280px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      <Pie
                        data={sexData}
                        cx="50%"
                        cy="50%"
                        innerRadius={0}
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, percent }) => percent >= 0.03 ? `${name}: ${(percent * 100).toFixed(0)}%` : null}
                        labelLine={(props) => {
                          if (props.percent < 0.03) return null;
                          const pts = props.points;
                          if (!pts || pts.length < 2) return null;
                          return <line x1={pts[0].x} y1={pts[0].y} x2={pts[1].x} y2={pts[1].y} stroke={props.stroke} strokeWidth={1} fill="none" />;
                        }}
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
            )}

            {/* Chart 4: Top 8 Raças */}
            {visibleCharts.breeds && (
              <div ref={cardBreedsRef} className="glass-card" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                    {showAllBreeds ? 'Todas as Raças Atendidas' : 'Top Raças Atendidas'}
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', border: '1px solid rgba(16, 185, 129, 0.25)' }}
                      onClick={() => setShowAllBreeds(!showAllBreeds)}
                    >
                      {showAllBreeds ? 'Ver Top 8' : 'Ver Todas'}
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => handleExportCard(cardBreedsRef, showAllBreeds ? 'todas_racas_atendidas' : 'top_racas_atendidas')}
                      title="Baixar PNG"
                    >
                      <Download size={15} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => setVisibleCharts({ ...visibleCharts, breeds: false })}
                      title="Ocultar Gráfico"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, minHeight: '280px', maxHeight: '500px', overflowY: 'auto' }}>
                  <div style={{ height: showAllBreeds ? `${Math.max(280, breedData.length * 28)}px` : '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={breedData} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.08)" />
                        <XAxis type="number" stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                        <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" width={110} style={{ fontSize: '0.75rem', fontWeight: 500 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* DYNAMIC 5TH CUSTOM CHART CARD */}
            {customChartCol && (
              <div ref={cardCustomRef} className="glass-card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column', gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                    Distribuição de {getCleanHeader(customChartCol)}
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {customChartType === 'pie' && customChartDataOriginalLength > 7 && (
                      <button 
                        className="btn btn-secondary btn-sm" 
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', border: '1px solid rgba(16, 185, 129, 0.25)' }}
                        onClick={() => setShowAllCustom(!showAllCustom)}
                      >
                        {showAllCustom ? 'Agrupar Menores' : 'Ver Todos'}
                      </button>
                    )}
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ 
                        padding: '0.2rem 0.5rem', 
                        fontSize: '0.75rem', 
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        background: showCustomTable ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                        fontWeight: showCustomTable ? 600 : 400
                      }}
                      onClick={() => setShowCustomTable(!showCustomTable)}
                      title="Exibir tabela de detalhes com todos os itens"
                    >
                      <TableProperties size={13} style={{ marginRight: '3px' }} />
                      Tabela
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => handleExportCard(cardCustomRef, `distribuicao_${customChartCol.toLowerCase()}`)}
                      title="Baixar PNG"
                    >
                      <Download size={15} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                      onClick={() => setCustomChartCol('')}
                      title="Remover Gráfico do Painel"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, minHeight: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {customChartType === 'pie' ? (
                      <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                        <Pie
                          data={customChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={0}
                          outerRadius={85}
                          dataKey="value"
                          label={({ name, percent }) => percent >= 0.03 ? `${name}: ${(percent * 100).toFixed(0)}%` : null}
                          labelLine={(props) => {
                            if (props.percent < 0.03) return null;
                            const pts = props.points;
                            if (!pts || pts.length < 2) return null;
                            return <line x1={pts[0].x} y1={pts[0].y} x2={pts[1].x} y2={pts[1].y} stroke={props.stroke} strokeWidth={1} fill="none" />;
                          }}
                          style={{ outline: 'none' }}
                        >
                          {customChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={complaintColors[index % complaintColors.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    ) : (
                      <BarChart data={customChartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.08)" />
                        <XAxis dataKey="name" stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                        <YAxis stroke="var(--text-secondary)" style={{ fontSize: '0.8rem' }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="value" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
                {customChartType === 'pie' && customChartDataOriginalLength > 5 && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.5rem 1.5rem 1rem 1.5rem', fontStyle: 'italic', textAlign: 'center' }}>
                    * Nota: Rótulos menores que 3% foram ocultados para evitar sobreposição. Alterne para o formato de **Barras** ou passe o mouse sobre as fatias para ver detalhes.
                  </p>
                )}
                {showCustomTable && (
                  <CategoryDetailsTable 
                    data={customChartDataFull.map((item, index) => ({
                      ...item,
                      color: complaintColors[index % complaintColors.length]
                    }))} 
                    title={`Distribuição Detalhada - ${getCleanHeader(customChartCol)}`} 
                  />
                )}
              </div>
            )}

          </div>
        ) : (
          <div className="glass-card empty-state" style={{ minHeight: '200px' }}>
            <h3>Nenhum Gráfico Ativo</h3>
            <p>Selecione pelo menos um gráfico na barra de seleção acima para exibi-lo no painel.</p>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // DEFAULT DYNAMIC DASHBOARD FOR ANY OTHER DATABASE
  // -------------------------------------------------------------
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
        return; // Skip empty cells
      }
      val = String(val).trim();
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
        {dashboardCharts.map((chart, idx) => {
          // Dynamic Ref for each generic card
          const cardRef = useRef(null);
          return (
            <div key={chart.colName} ref={cardRef} className="glass-card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.5rem' }}>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, textTransform: 'capitalize' }}>
                  Distribuição de {chart.colName}
                </h4>
                <button 
                  className="btn btn-secondary btn-sm" 
                  style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'transparent', boxShadow: 'none', color: 'var(--text-secondary)' }}
                  onClick={() => handleExportCard(cardRef, `distribuicao_${chart.colName.toLowerCase()}`)}
                  title="Baixar PNG"
                >
                  <Download size={15} />
                </button>
              </div>
              
              <div style={{ flex: 1, minHeight: '260px' }}>
                {chart.chartData.length <= 4 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      <Pie
                        data={chart.chartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        dataKey="value"
                        label={({ name, percent }) => percent >= 0.03 ? `${name}: ${(percent * 100).toFixed(0)}%` : null}
                        labelLine={(props) => {
                          if (props.percent < 0.03) return null;
                          const pts = props.points;
                          if (!pts || pts.length < 2) return null;
                          return <line x1={pts[0].x} y1={pts[0].y} x2={pts[1].x} y2={pts[1].y} stroke={props.stroke} strokeWidth={1} fill="none" />;
                        }}
                        style={{ outline: 'none' }}
                      >
                        {chart.chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={genericColors[index % genericColors.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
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
          );
        })}
      </div>
    </div>
  );
}
export { cleanComplaint };
