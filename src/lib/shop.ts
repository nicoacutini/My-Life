// Tienda: accesorios para la estatua, comprados con oro. Se pierden si la estatua se rompe.
export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  cost: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'nombre', name: 'Nombre grabado', desc: 'Tu nombre tallado en oro al pie de la estatua.', cost: 30 },
  { id: 'aura', name: 'Aura dorada', desc: 'Un halo de luz cálida alrededor de la figura.', cost: 45 },
  { id: 'pedestal', name: 'Pedestal de mármol', desc: 'Una base de mármol con vetas de oro.', cost: 70 },
  { id: 'particulas', name: 'Polvo de oro', desc: 'Partículas doradas que flotan a su alrededor.', cost: 90 },
  { id: 'columnas', name: 'Columnas del templo', desc: 'Dos columnas jónicas la enmarcan, como en un templo.', cost: 140 },
];

export const shopItem = (id: string) => SHOP_ITEMS.find((i) => i.id === id);
