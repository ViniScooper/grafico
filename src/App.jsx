import React, { useState } from 'react';
import DataImporter from './components/DataImporter';
import ChartCustomizer from './components/ChartCustomizer';
import DataEditor from './components/DataEditor';
import ChartRenderer from './components/ChartRenderer';
import DashboardView from './components/DashboardView';
import { BarChart3, Database, FileSpreadsheet, RefreshCw, Sparkles, FolderOpen, Sliders, TrendingUp } from 'lucide-react';

const DEMO_DATA = [
  { "Mês": "Janeiro", "Vendas": 4200, "Meta": 4000, "Custos": 2100 },
  { "Mês": "Fevereiro", "Vendas": 4800, "Meta": 4100, "Custos": 2200 },
  { "Mês": "Março", "Vendas": 5100, "Meta": 4200, "Custos": 2500 },
  { "Mês": "Abril", "Vendas": 5300, "Meta": 4300, "Custos": 2400 },
  { "Mês": "Maio", "Vendas": 6200, "Meta": 4400, "Custos": 2800 },
  { "Mês": "Junho", "Vendas": 7500, "Meta": 4500, "Custos": 3100 },
  { "Mês": "Julho", "Vendas": 6800, "Meta": 4600, "Custos": 2900 },
  { "Mês": "Agosto", "Vendas": 7200, "Meta": 4700, "Custos": 3000 }
];

const DEMO_COLUMNS = [
  { name: "Mês", type: "categorical" },
  { name: "Vendas", type: "numeric" },
  { name: "Meta", type: "numeric" },
  { name: "Custos", type: "numeric" }
];

const INITIAL_CONFIG = {
  type: 'bar',
  xAxisKey: '',
  yAxisKeys: [],
  title: 'Análise de Desempenho',
  subtitle: 'Vendas, Metas e Custos Operacionais',
  paletteIndex: 0,
  showGrid: true,
  showLegend: true,
  sortKey: '',
  sortOrder: 'asc',
  filterColumn: '',
  filterOperator: 'contains',
  filterValue: '',
  aggregationEnabled: false,
  aggregationGroupBy: '',
  groupOthers: true
};

export default function App() {
  const [importedData, setImportedData] = useState(null); // Original
  const [currentData, setCurrentData] = useState(null);   // Edited
  const [columns, setColumns] = useState([]);
  const [fileName, setFileName] = useState('');
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [showImporter, setShowImporter] = useState(true);
  const [activeMainTab, setActiveMainTab] = useState('dashboard'); // 'dashboard', 'customizer', 'table'

  // Load imported database
  const handleDataLoaded = ({ data, columns, fileName }) => {
    setImportedData(data);
    setCurrentData(data);
    setColumns(columns);
    setFileName(fileName);
    setShowImporter(false);
    setActiveMainTab('dashboard'); // Auto-switch to the beautiful dashboard tab on load!

    // Setup intelligent config defaults based on columns
    const firstCat = columns.find(c => c.type === 'categorical') || columns[0];
    const numericCols = columns.filter(c => c.type === 'numeric');
    
    // Auto-detect non-numeric databases to enable aggregation (Group and Count) automatically
    const autoAggregate = numericCols.length === 0;

    const defaultYKeys = numericCols.length > 0 
      ? [numericCols[0].name] 
      : [columns[1]?.name || columns[0].name];

    setConfig({
      ...INITIAL_CONFIG,
      xAxisKey: firstCat ? firstCat.name : columns[0].name,
      yAxisKeys: defaultYKeys,
      title: autoAggregate ? `Frequência de ${firstCat?.name || columns[0]?.name}` : `Gráfico de ${fileName.split('.')[0]}`,
      subtitle: autoAggregate ? `Contagem de ocorrências do arquivo ${fileName}` : `Visualização de dados do arquivo ${fileName}`,
      aggregationEnabled: autoAggregate,
      aggregationGroupBy: autoAggregate ? (firstCat?.name || columns[0]?.name) : ''
    });
  };

  // Load Demo Data
  const handleLoadDemo = () => {
    handleDataLoaded({
      data: DEMO_DATA,
      columns: DEMO_COLUMNS,
      fileName: 'Dados de Demonstração.xlsx'
    });
  };

  const handleDataChange = (updatedData) => {
    setCurrentData(updatedData);
  };

  const handleResetData = () => {
    setCurrentData([...importedData]);
  };

  const handleResetAll = () => {
    setImportedData(null);
    setCurrentData(null);
    setColumns([]);
    setFileName('');
    setConfig(INITIAL_CONFIG);
    setShowImporter(true);
    setActiveMainTab('dashboard');
  };

  // Check if current data differs from original
  const hasChanges = JSON.stringify(importedData) !== JSON.stringify(currentData);

  // Apply sorting and filtering dynamically
  const getProcessedData = () => {
    if (!currentData) return [];
    
    let processed = [...currentData];

    // 1. FILTERING (Applied to original records)
    if (config.filterColumn && config.filterValue !== '') {
      const col = config.filterColumn;
      const op = config.filterOperator;
      const filterVal = config.filterValue.toLowerCase();
      const colSchema = columns.find(c => c.name === col);
      const isNumeric = colSchema?.type === 'numeric';

      processed = processed.filter(row => {
        const cellVal = row[col];
        if (cellVal === undefined || cellVal === null) return false;

        if (isNumeric) {
          const numCell = Number(cellVal);
          const numFilter = Number(filterVal);
          if (isNaN(numCell) || isNaN(numFilter)) return false;

          switch (op) {
            case 'equals': return numCell === numFilter;
            case 'greater': return numCell > numFilter;
            case 'less': return numCell < numFilter;
            default: return String(cellVal).toLowerCase().includes(filterVal);
          }
        } else {
          const stringCell = String(cellVal).toLowerCase();
          switch (op) {
            case 'equals': return stringCell === filterVal;
            default: return stringCell.includes(filterVal);
          }
        }
      });
    }

    // 2. AGGREGATION (Group and Count Frequencies)
    if (config.aggregationEnabled && config.aggregationGroupBy) {
      const counts = {};
      processed.forEach(row => {
        let val = row[config.aggregationGroupBy];
        if (val === undefined || val === null || String(val).trim() === '') {
          return; // Skip blank cells (avoids counting empty rows in side-by-side tables)
        }
        val = String(val).trim();
        if (val.length > 0) {
          // Capitalize first letter to merge cases like "urogenital" and "Urogenital"
          val = val.charAt(0).toUpperCase() + val.slice(1);
        }
        counts[val] = (counts[val] || 0) + 1;
      });

      // Map counts into Recharts-friendly structure
      processed = Object.keys(counts).map(key => ({
        "Categoria": key,
        "Quantidade": counts[key]
      }));

      const order = config.sortOrder === 'asc' ? 1 : -1;
      processed.sort((a, b) => {
        return (a.Quantidade - b.Quantidade) * order;
      });
    } else {
      // 3. NORMAL SORTING (Only when aggregation is disabled)
      if (config.sortKey) {
        const sortCol = config.sortKey;
        const order = config.sortOrder === 'asc' ? 1 : -1;
        const colSchema = columns.find(c => c.name === sortCol);
        const isNumeric = colSchema?.type === 'numeric';

        processed.sort((a, b) => {
          let valA = a[sortCol];
          let valB = b[sortCol];

          if (valA === undefined || valA === null) return 1 * order;
          if (valB === undefined || valB === null) return -1 * order;

          if (isNumeric) {
            return (Number(valA) - Number(valB)) * order;
          } else {
            return String(valA).localeCompare(String(valB)) * order;
          }
        });
      }
    }

    return processed;
  };

  const processedData = getProcessedData();

  // Override config parameters for ChartRenderer in Aggregation Mode
  const displayConfig = config.aggregationEnabled ? {
    ...config,
    xAxisKey: "Categoria",
    yAxisKeys: ["Quantidade"],
    title: config.title || `Frequência de ${config.aggregationGroupBy}`,
  } : config;

  return (
    <div className="app-container">
      {/* HEADER BAR */}
      <header className="app-header">
        <div className="brand">
          <BarChart3 className="brand-icon" size={28} />
          <h1>StudioGraf</h1>
          <span style={{
            fontSize: '0.75rem',
            background: 'var(--color-primary-glow)',
            color: 'var(--color-primary)',
            padding: '0.2rem 0.6rem',
            borderRadius: '20px',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            fontWeight: 600,
            letterSpacing: '0.5px'
          }}>
            V2.0
          </span>
        </div>

        {fileName && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <Database size={16} className="brand-icon" />
              <span>Base: <strong>{fileName}</strong></span>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleResetAll}>
              <FolderOpen size={14} /> Trocar Base
            </button>
          </div>
        )}
      </header>

      {/* DASHBOARD BODY */}
      <div className="dashboard-grid">
        
        {/* LEFT SIDEBAR */}
        <aside className="sidebar">
          {showImporter || !currentData ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <DataImporter onDataLoaded={handleDataLoaded} />
              
              {!currentData && (
                <button 
                  className="btn btn-secondary" 
                  style={{ 
                    border: '1px dashed var(--border-color)',
                    background: 'rgba(255,255,255,0.02)',
                    display: 'flex',
                    gap: '0.75rem'
                  }}
                  onClick={handleLoadDemo}
                >
                  <Sparkles size={16} style={{ color: 'var(--color-warning)' }} />
                  <span>Carregar Dados de Exemplo</span>
                </button>
              )}
              
              {currentData && (
                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%' }}
                  onClick={() => setShowImporter(false)}
                >
                  Voltar para Ajustes
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Personalização</h3>
                <button 
                  className="btn btn-secondary btn-sm" 
                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                  onClick={() => setShowImporter(true)}
                >
                  + Nova Base
                </button>
              </div>
              <ChartCustomizer 
                columns={columns} 
                config={config} 
                onConfigChange={setConfig} 
                originalData={importedData}
              />
            </div>
          )}
        </aside>

        {/* MAIN PANEL CONTENT */}
        <main className="content-area">
          {currentData ? (
            <>
              {/* TABS SELECTOR */}
              <div className="tab-container" style={{ width: 'fit-content', marginBottom: '0.5rem', background: '#ffffff', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)', alignSelf: 'flex-start', margin: 0 }}>
                <button 
                  className={`tab-btn ${activeMainTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveMainTab('dashboard')}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '6px' }}
                >
                  <TrendingUp size={16} /> Painel Clínico
                </button>
                <button 
                  className={`tab-btn ${activeMainTab === 'customizer' ? 'active' : ''}`}
                  onClick={() => setActiveMainTab('customizer')}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '6px' }}
                >
                  <Sliders size={16} /> Gráfico Livre
                </button>
                <button 
                  className={`tab-btn ${activeMainTab === 'table' ? 'active' : ''}`}
                  onClick={() => setActiveMainTab('table')}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '6px' }}
                >
                  <FileSpreadsheet size={16} /> Tabela de Dados
                </button>
              </div>

              {/* RENDER VIEWS BASED ON TAB */}
              {activeMainTab === 'dashboard' && (
                <DashboardView data={currentData} columns={columns} />
              )}

              {activeMainTab === 'customizer' && (
                <ChartRenderer 
                  data={processedData} 
                  config={displayConfig} 
                  onConfigChange={setConfig}
                />
              )}

              {activeMainTab === 'table' && (
                <DataEditor 
                  data={currentData} 
                  columns={columns} 
                  onDataChange={handleDataChange} 
                  onResetData={handleResetData}
                  hasChanges={hasChanges}
                />
              )}
            </>
          ) : (
            <div className="empty-state glass-card" style={{ margin: 'auto', maxWidth: '500px' }}>
              <FileSpreadsheet size={64} className="empty-state-icon" style={{ color: 'var(--color-primary)' }} />
              <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>Nenhum Dado Carregado</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: '1.5' }}>
                Importe uma planilha do Excel, arquivo CSV (com qualquer delimitador), insira um link do Google Sheets ou simplesmente cole colunas de dados para gerar gráficos interativos instantaneamente.
              </p>
              <button className="btn btn-primary" onClick={handleLoadDemo} style={{ display: 'flex', gap: '0.5rem', margin: '0 auto' }}>
                <Sparkles size={16} /> Experimentar com Dados de Exemplo
              </button>
            </div>
          )}
        </main>

      </div>
    </div>
  );
}
