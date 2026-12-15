import type { ComponentType } from 'react';
import { useState } from 'react';
import { Categories, Suppliers, Products } from '../pages/Catalogs';
import { Purchases, Movements, Consumption } from '../pages/Operations';
import { Stock, Expirations, Reports } from '../pages/Queries';
import "../css/styles.css"

const pages: Record<string, ComponentType> = { Productos: Products, 'Categorías': Categories, Proveedores: Suppliers, Compras: Purchases, Movimientos: Movements,
  Existencias: Stock, Caducidades: Expirations, Consumo: Consumption, Reportes: Reports };

export default function App() {
  const [page, setPage] = useState('Productos');
  const Page = pages[page];
  return (
    <div className="app">
      <nav>{Object.keys(pages).map(p => <button key={p} aria-current={p === page} onClick={() => setPage(p)}>{p}</button>)}</nav>
      <main><h1>{page}</h1><Page key={page} /></main>
    </div>
  );
}
