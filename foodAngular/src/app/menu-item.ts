export interface MenuItem {
  id: number;
  name: string;
  ingredients: string[];
  category: string;
  price: number;
  available: boolean;
  outOfStockIngredients: string[];
}
