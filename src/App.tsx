import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { Sale, Product, DailySummary, Category } from './types';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dailySales, setDailySales] = useState<Sale[]>([]);
  const [dailySummaries, setDailySummaries] = useState<DailySummary[]>([]);
  const [currentView, setCurrentView] = useState<'pos' | 'calendar' | 'scan'>('pos');

  // Cargar datos del localStorage al iniciar
  useEffect(() => {
    const savedProducts = localStorage.getItem('pos-products');
    const savedCategories = localStorage.getItem('pos-categories');
    const savedSummaries = localStorage.getItem('pos-summaries');
    const savedLogin = localStorage.getItem('pos-logged-in');
    const savedDayFinalized = localStorage.getItem('pos-day-finalized');

    // Categorías por defecto para productos de limpieza
    const defaultCategories: Category[] = [
      { id: 'detergentes', name: 'Detergentes', icon: '🧽', color: 'from-blue-500 to-blue-600' },
      { id: 'desinfectantes', name: 'Desinfectantes', icon: '🦠', color: 'from-green-500 to-green-600' },
      { id: 'limpiadores', name: 'Limpiadores', icon: '✨', color: 'from-purple-500 to-purple-600' },
      { id: 'accesorios', name: 'Accesorios', icon: '🧹', color: 'from-orange-500 to-orange-600' },
      { id: 'aromatizantes', name: 'Aromatizantes', icon: '🌸', color: 'from-pink-500 to-pink-600' },
    ];

    if (savedCategories) {
      setCategories(JSON.parse(savedCategories));
    } else {
      setCategories(defaultCategories);
      localStorage.setItem('pos-categories', JSON.stringify(defaultCategories));
    }

    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      // Productos por defecto para productos de limpieza
      const defaultProducts: Product[] = [
        { id: '1', name: 'Detergente Líquido 1L', price: 3500, category: 'detergentes' },
        { id: '2', name: 'Desinfectante Multiuso', price: 2800, category: 'desinfectantes' },
        { id: '3', name: 'Limpiador de Vidrios', price: 2200, category: 'limpiadores' },
        { id: '4', name: 'Escoba Premium', price: 4500, category: 'accesorios' },
        { id: '5', name: 'Aromatizante Lavanda', price: 1800, category: 'aromatizantes' },
        { id: '6', name: 'Jabón en Polvo 500g', price: 2500, category: 'detergentes' },
        { id: '7', name: 'Alcohol en Gel 250ml', price: 1500, category: 'desinfectantes' },
        { id: '8', name: 'Limpiador de Pisos', price: 3200, category: 'limpiadores' },
      ];
      setProducts(defaultProducts);
      localStorage.setItem('pos-products', JSON.stringify(defaultProducts));
    }

    // Cargar solo las ventas de hoy desde todas las ventas guardadas
    const allSales = JSON.parse(localStorage.getItem('pos-all-sales') || '[]');
    const today = new Date().toDateString();
    const todaySales = allSales.filter((sale: Sale) => 
      new Date(sale.timestamp).toDateString() === today
    );
    setDailySales(todaySales);

    if (savedSummaries) {
      setDailySummaries(JSON.parse(savedSummaries));
    }

    // Verificar si el día ya fue finalizado
    const todayFinalized = savedDayFinalized === today;
    if (todayFinalized && savedDayFinalized) {
      setDailySales([]); // Limpiar ventas del día si ya fue finalizado
    }

    if (savedLogin === 'true') {
      setIsLoggedIn(true);
    }
  }, []);

  // Guardar ventas diarias - solo actualizar las ventas de hoy
  useEffect(() => {
    if (dailySales.length > 0) {
      const allSales = JSON.parse(localStorage.getItem('pos-all-sales') || '[]');
      const today = new Date().toDateString();
      
      // Filtrar todas las ventas que NO son de hoy
      const otherDaySales = allSales.filter((sale: Sale) => 
        new Date(sale.timestamp).toDateString() !== today
      );
      
      // Combinar ventas de otros días con las ventas de hoy actualizadas
      const updatedAllSales = [...otherDaySales, ...dailySales];
      localStorage.setItem('pos-all-sales', JSON.stringify(updatedAllSales));
    }
  }, [dailySales]);

  // Guardar resúmenes
  useEffect(() => {
    if (dailySummaries.length > 0) {
      localStorage.setItem('pos-summaries', JSON.stringify(dailySummaries));
    }
  }, [dailySummaries]);

  // Guardar categorías
  useEffect(() => {
    if (categories.length > 0) {
      localStorage.setItem('pos-categories', JSON.stringify(categories));
    }
  }, [categories]);

  const handleLogin = () => {
    setIsLoggedIn(true);
    localStorage.setItem('pos-logged-in', 'true');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('pos-logged-in');
  };

  const addSale = (sale: Sale) => {
    setDailySales(prev => [...prev, sale]);
  };

  const finalizeDayWithSummary = (summary: DailySummary) => {
    setDailySummaries(prev => [...prev, summary]);
    setDailySales([]);
    // Marcar el día como finalizado
    const today = new Date().toDateString();
    localStorage.setItem('pos-day-finalized', today);
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Dashboard
      products={products}
      setProducts={setProducts}
      categories={categories}
      setCategories={setCategories}
      dailySales={dailySales}
      setDailySales={setDailySales}
      dailySummaries={dailySummaries}
      currentView={currentView}
      setCurrentView={setCurrentView}
      addSale={addSale}
      finalizeDayWithSummary={finalizeDayWithSummary}
      onLogout={handleLogout}
    />
  );
}

export default App;