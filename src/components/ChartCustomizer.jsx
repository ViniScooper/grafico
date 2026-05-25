import React from 'react';
import { BarChart2, TrendingUp, AreaChart, PieChart, Compass, Activity, Eye, EyeOff, Sliders, ChevronDown } from 'lucide-react';

const PALETTES = [
  { 
    name: 'Arco-Íris Vibrante', 
    colors: [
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
    ] 
  },
  { name: 'Menta Verde', colors: ['#10b981', '#059669', '#34d399', '#0d9488', '#6ee7b7'] },
  { name: 'Azul Pacífico', colors: ['#0284c7', '#0369a1', '#38bdf8', '#075985', '#bae6fd'] },
  { name: 'Frutas Tropicais', colors: ['#f43f5e', '#ea580c', '#eab308', '#ec4899', '#facc15'] },
  { name: 'Flores Roxas', colors: ['#7c3aed', '#6d28d9', '#a78bfa', '#c4b5fd', '#8b5cf6'] },
  { name: 'Cinza Executivo', colors: ['#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'] }
];

export default function ChartCustomizer({ 
  columns, 
  config, 
  onConfigChange,
  originalData
}) {
  const numericColumns = columns.filter(col => col.type === 'numeric');
  const allColumnNames = columns.map(col => col.name);

  const handleChartTypeChange = (type) => {
    onConfigChange({ ...config, type });
  };

  const handleXAxisChange = (e) => {
    onConfigChange({ ...config, xAxisKey: e.target.value });
  };

  const handleYAxisToggle = (colName) => {
    let newYAxisKeys = [...config.yAxisKeys];
    if (newYAxisKeys.includes(colName)) {
      // Don't allow empty Y axis if there is at least one
      if (newYAxisKeys.length > 1) {
        newYAxisKeys = newYAxisKeys.filter(k => k !== colName);
      }
    } else {
      newYAxisKeys.push(colName);
    }
    onConfigChange({ ...config, yAxisKeys: newYAxisKeys });
  };

  const handlePaletteSelect = (paletteIndex) => {
    onConfigChange({ ...config, paletteIndex });
  };

  const updateField = (field, value) => {
    onConfigChange({ ...config, [field]: value });
  };

  // Sort settings
  const handleSortKeyChange = (e) => {
    onConfigChange({ ...config, sortKey: e.target.value });
  };

  const handleSortOrderChange = (e) => {
    onConfigChange({ ...config, sortOrder: e.target.value });
  };

  // Filter settings
  const handleFilterColumnChange = (e) => {
    const colName = e.target.value;
    onConfigChange({ 
      ...config, 
      filterColumn: colName,
      filterValue: '' // Reset filter value when column changes
    });
  };

  const handleFilterOperatorChange = (e) => {
    onConfigChange({ ...config, filterOperator: e.target.value });
  };

  const handleFilterValueChange = (e) => {
    onConfigChange({ ...config, filterValue: e.target.value });
  };

  const chartTypes = [
    { type: 'bar', label: 'Barras', icon: BarChart2 },
    { type: 'line', label: 'Linhas', icon: TrendingUp },
    { type: 'area', label: 'Área', icon: AreaChart },
    { type: 'pie', label: 'Pizza', icon: PieChart },
    { type: 'radar', label: 'Radar', icon: Compass },
    { type: 'scatter', label: 'Dispersão', icon: Activity },
  ];

  return (
    <div className="sidebar-inner" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* CHART TYPE SELECTOR */}
      <div className="glass-card fade-in" style={{ padding: '1.25rem' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          Tipo de Gráfico
        </h4>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '0.5rem'
        }}>
          {chartTypes.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              className={`tab-btn ${config.type === type ? 'active' : ''}`}
              style={{
                flexDirection: 'column',
                gap: '0.25rem',
                padding: '0.6rem 0.25rem',
                fontSize: '0.75rem',
                borderRadius: '8px',
                height: '60px'
              }}
              onClick={() => handleChartTypeChange(type)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* AGREGATION MODE SELECTOR */}
      <div className="glass-card fade-in" style={{ padding: '1.25rem' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          Modo do Gráfico
        </h4>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={config.aggregationEnabled}
              onChange={(e) => {
                const checked = e.target.checked;
                const newGroupBy = checked ? (config.aggregationGroupBy || allColumnNames[0]) : '';
                onConfigChange({
                  ...config,
                  aggregationEnabled: checked,
                  aggregationGroupBy: newGroupBy,
                  title: checked ? `Frequência de ${newGroupBy}` : config.title
                });
              }}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Contar Frequência de Categorias
          </label>
        </div>
        
        {config.aggregationEnabled && (
          <div className="form-group" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
            <label style={{ fontSize: '0.8rem' }}>Coluna para Agrupar e Contar</label>
            <select
              className="select-field"
              value={config.aggregationGroupBy}
              onChange={(e) => {
                const newGroupBy = e.target.value;
                onConfigChange({ 
                  ...config, 
                  aggregationGroupBy: newGroupBy,
                  title: `Frequência de ${newGroupBy}`
                });
              }}
            >
              {allColumnNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <p className="input-helper" style={{ fontSize: '0.75rem', marginBottom: '0.75rem' }}>
              Excelente para analisar dados qualitativos/textos (ex: Raça, Sexo, Queixa) contando a ocorrência de cada termo.
            </p>
          </div>
        )}

        {(config.aggregationEnabled || config.type === 'pie') && (
          <div className="form-group" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={config.groupOthers !== false}
                onChange={(e) => onConfigChange({ ...config, groupOthers: e.target.checked })}
                style={{ accentColor: 'var(--color-primary)' }}
              />
              Agrupar categorias menores em "Outros"
            </label>
          </div>
        )}
      </div>

      {/* MAPPING AXES */}
      <div className="glass-card fade-in" style={{ padding: '1.25rem' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          Mapeamento de Dados
        </h4>
        
        {config.aggregationEnabled ? (
          <div style={{ 
            padding: '0.75rem', 
            background: 'var(--color-primary-glow)', 
            borderRadius: '8px', 
            border: '1px solid rgba(16, 185, 129, 0.15)', 
            fontSize: '0.825rem', 
            color: 'var(--text-secondary)',
            lineHeight: '1.4'
          }}>
            <p style={{ fontWeight: 600, color: 'var(--color-primary)', marginBottom: '0.25rem' }}>Eixos Automáticos</p>
            No modo de contagem, o Eixo X é a categoria <strong>{config.aggregationGroupBy}</strong> e o Eixo Y é a contagem total de registros (<strong>Quantidade</strong>).
          </div>
        ) : (
          <>
            {/* X AXIS */}
            <div className="form-group">
              <label>Eixo X (Rótulos)</label>
              <select 
                className="select-field"
                value={config.xAxisKey}
                onChange={handleXAxisChange}
              >
                {allColumnNames.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            {/* Y AXIS */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Eixo Y (Valores/Métricas)</label>
              <div className="yaxis-checkbox-list">
                {allColumnNames.map((name) => {
                  const isNumeric = numericColumns.some(c => c.name === name);
                  return (
                    <label key={name} className="yaxis-checkbox-item">
                      <input
                        type="checkbox"
                        checked={config.yAxisKeys.includes(name)}
                        onChange={() => handleYAxisToggle(name)}
                      />
                      <span style={{ 
                        color: isNumeric ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontStyle: isNumeric ? 'normal' : 'italic'
                      }}>
                        {name} {!isNumeric && '(Texto)'}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="input-helper">Você pode selecionar múltiplos valores para comparar séries.</p>
            </div>
          </>
        )}
      </div>

      {/* STYLING & CUSTOMIZATION */}
      <div className="glass-card fade-in" style={{ padding: '1.25rem' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          Aparência e Títulos
        </h4>

        <div className="form-group">
          <label>Título do Gráfico</label>
          <input 
            type="text"
            className="input-field"
            placeholder="Ex: Vendas por Mês"
            value={config.title}
            onChange={(e) => updateField('title', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Subtítulo do Gráfico</label>
          <input 
            type="text"
            className="input-field"
            placeholder="Ex: Ano de 2026"
            value={config.subtitle}
            onChange={(e) => updateField('subtitle', e.target.value)}
          />
        </div>

        {/* CURATED COLOR THEMES */}
        <div className="form-group">
          <label>Tema de Cores</label>
          <div className="color-swatch-list">
            {PALETTES.map((p, idx) => (
              <div 
                key={p.name}
                className={`color-swatch ${config.paletteIndex === idx ? 'active' : ''}`}
                title={p.name}
                style={{
                  background: `linear-gradient(135deg, ${p.colors[0]}, ${p.colors[1] || p.colors[0]})`
                }}
                onClick={() => handlePaletteSelect(idx)}
              />
            ))}
          </div>
          <p className="input-helper" style={{ marginTop: '0.4rem' }}>
            Paleta: {PALETTES[config.paletteIndex].name}
          </p>
        </div>

        {/* TOGGLES */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={config.showGrid} 
              onChange={(e) => updateField('showGrid', e.target.checked)}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Grade de Fundo
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={config.showLegend} 
              onChange={(e) => updateField('showLegend', e.target.checked)}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Legendas
          </label>
        </div>
      </div>

      {/* SORT AND FILTERS */}
      <div className="glass-card fade-in" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Sliders size={16} className="brand-icon" />
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
            Filtros e Ordenação
          </h4>
        </div>

        {/* SORT */}
        <div className="config-grid" style={{ marginBottom: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Ordenar Por</label>
            <select className="select-field" value={config.sortKey} onChange={handleSortKeyChange}>
              <option value="">Sem ordenação</option>
              {allColumnNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Ordem</label>
            <select className="select-field" value={config.sortOrder} onChange={handleSortOrderChange}>
              <option value="asc">Crescente</option>
              <option value="desc">Decrescente</option>
            </select>
          </div>
        </div>

        {/* FILTER */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
          <div className="form-group">
            <label>Filtrar Coluna</label>
            <select className="select-field" value={config.filterColumn} onChange={handleFilterColumnChange}>
              <option value="">Nenhum filtro</option>
              {allColumnNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          {config.filterColumn && (
            <div className="config-grid">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Operação</label>
                <select className="select-field" value={config.filterOperator} onChange={handleFilterOperatorChange}>
                  <option value="contains">Contém</option>
                  <option value="equals">Igual a</option>
                  <option value="greater">Maior que</option>
                  <option value="less">Menor que</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Valor</label>
                <input 
                  type="text"
                  className="input-field"
                  placeholder="Filtrar por..."
                  value={config.filterValue}
                  onChange={handleFilterValueChange}
                />
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
export { PALETTES };
