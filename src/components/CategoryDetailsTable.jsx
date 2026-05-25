import React, { useState } from 'react';
import { Search, ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';

export default function CategoryDetailsTable({ data, title, defaultSearch = '' }) {
  const [searchTerm, setSearchTerm] = useState(defaultSearch);
  const [sortField, setSortField] = useState('value'); // 'name' or 'value'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' or 'desc'

  if (!data || data.length === 0) return null;

  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0) || 1;

  // Filter and sort the category data
  const filteredData = data
    .filter(item => {
      const name = item.name || item.Categoria || 'Não informado';
      return String(name).toLowerCase().includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
      const nameA = a.name || a.Categoria || 'Não informado';
      const nameB = b.name || b.Categoria || 'Não informado';
      const valA = Number(a.value) || 0;
      const valB = Number(b.value) || 0;

      if (sortField === 'name') {
        return sortOrder === 'asc' 
          ? String(nameA).localeCompare(String(nameB)) 
          : String(nameB).localeCompare(String(nameA));
      } else {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
    });

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div 
      className="details-table-card fade-in" 
      style={{ 
        marginTop: '1.25rem', 
        padding: '1.25rem', 
        background: 'rgba(255, 255, 255, 0.7)', 
        borderRadius: '12px', 
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
      }}
    >
      {/* Table Header Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {title || 'Tabela de Distribuição Completa'}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Total: {total} ocorrências distribuídas em {data.length} categorias
          </span>
        </div>
        
        {/* Search Bar */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="input-field"
            placeholder="Buscar categoria..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              fontSize: '0.8rem',
              padding: '0.35rem 0.75rem 0.35rem 2rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              outline: 'none',
              width: '180px',
              height: '32px',
              background: '#ffffff',
              margin: 0
            }}
          />
        </div>
      </div>

      {/* Scrollable Table Area */}
      <div 
        style={{ 
          maxHeight: '220px', 
          overflowY: 'auto', 
          border: '1px solid rgba(16, 185, 129, 0.12)', 
          borderRadius: '8px', 
          background: '#ffffff' 
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem', textAlign: 'left' }}>
          <thead>
            <tr 
              style={{ 
                background: 'rgba(16, 185, 129, 0.04)', 
                borderBottom: '1px solid rgba(16, 185, 129, 0.1)', 
                color: 'var(--text-secondary)', 
                position: 'sticky', 
                top: 0, 
                zIndex: 1 
              }}
            >
              <th 
                onClick={() => toggleSort('name')}
                style={{ padding: '0.5rem 0.75rem', cursor: 'pointer', userSelect: 'none', fontWeight: 600 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Categoria
                  {sortField === 'name' ? (
                    sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                  ) : <ArrowUpDown size={12} style={{ color: 'var(--text-muted)' }} />}
                </div>
              </th>
              <th 
                onClick={() => toggleSort('value')}
                style={{ padding: '0.5rem 0.75rem', cursor: 'pointer', userSelect: 'none', textAlign: 'right', fontWeight: 600 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }}>
                  Frequência
                  {sortField === 'value' ? (
                    sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                  ) : <ArrowUpDown size={12} style={{ color: 'var(--text-muted)' }} />}
                </div>
              </th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: 600 }}>Porcentagem</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.length > 0 ? (
              filteredData.map((item, idx) => {
                const name = item.name || item.Categoria || 'Não informado';
                const count = Number(item.value) || 0;
                const pct = ((count / total) * 100).toFixed(1);
                
                return (
                  <tr 
                    key={idx} 
                    style={{ 
                      borderBottom: '1px solid rgba(0, 0, 0, 0.03)',
                      transition: 'background var(--transition-fast)'
                    }}
                    className="table-row-hover"
                  >
                    <td style={{ padding: '0.5rem 0.75rem', fontWeight: 500, color: '#334155' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {item.color && (
                          <span 
                            style={{ 
                              display: 'inline-block', 
                              width: '10px', 
                              height: '10px', 
                              borderRadius: '50%', 
                              backgroundColor: item.color,
                              flexShrink: 0,
                              boxShadow: '0 1px 3px rgba(0,0,0,0.15)'
                            }} 
                          />
                        )}
                        <span>{name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: 700, color: 'var(--color-primary)' }}>
                      {count}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {pct}%
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={3} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Nenhuma categoria encontrada para a busca
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
