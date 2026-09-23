import type { FinanceCategory } from '../types';

export const DEFAULT_CATEGORIES: Omit<FinanceCategory, 'id'>[] = [
  { name: 'Comida', icon: '🍽️', type: 'expense' },
  { name: 'Supermercado', icon: '🛒', type: 'expense' },
  { name: 'Transporte', icon: '🚌', type: 'expense' },
  { name: 'Vivienda', icon: '🏠', type: 'expense' },
  { name: 'Servicios', icon: '💡', type: 'expense' },
  { name: 'Salud', icon: '🩺', type: 'expense' },
  { name: 'Ocio', icon: '🎉', type: 'expense' },
  { name: 'Compras', icon: '🛍️', type: 'expense' },
  { name: 'Educación', icon: '📖', type: 'expense' },
  { name: 'Otros gastos', icon: '📦', type: 'expense' },
  { name: 'Sueldo', icon: '💼', type: 'income' },
  { name: 'Ventas', icon: '🧾', type: 'income' },
  { name: 'Otros ingresos', icon: '✨', type: 'income' },
];

export const CATEGORY_ICONS = ['🍽️', '🛒', '🚌', '🏠', '💡', '🩺', '🎉', '🛍️', '📖', '📦', '💼', '🧾', '✨', '☕', '🎁', '✈️', '🐶', '👶', '💊', '📱', '🚗', '💇', '🏋️', '💰'];
