// Laravel envía los decimales como texto
export type Decimal = number | string;
export type Category = { id: number; name: string; description: string | null };
export type Supplier = { id: number; name: string; contact: string | null; phone: string | null; email: string | null; address: string | null };
export type Product = { id: number; code: string; name: string; category_id: number | null; type: 'material' | 'medicamento' | 'insumo'; unit: string; min_stock: Decimal; total?: Decimal | null; available?: Decimal | null };
export type CatalogOption = { id: number; name: string };
export type Batch = { id: number; product_id: number; lot: string; expires_at: string | null; quantity: Decimal; product: CatalogOption };
type MovementRow = {
  id: number;
  product_id: number;
  type: 'entrada' | 'salida' | 'consumo' | 'ajuste';
  quantity: Decimal;
  created_at: string;
  treatment: string | null;
  product: CatalogOption | null;
  batch: Pick<Batch, 'id' | 'lot'> | null;
};
export type Movement = MovementRow & { notes: string | null };
export type ConsumptionMovement = MovementRow & { type: 'consumo'; patient: string | null };
export type PurchaseItem = {
  product_id: number;
  product: Pick<Product, 'name'> | null;
  batches: Pick<Batch, 'lot'>[];
};
export type Purchase = { id: number; date: string; invoice: string | null; total: Decimal; supplier: Pick<Supplier, 'name'> | null; items: PurchaseItem[] };
export type Report = { value: number; consumed: number; top: { id?: number; name: string; unit: string; used: Decimal; cost: Decimal }[] };
export type Option = [value: string | number, label: string];
export type Field = [key: string, label: string, type?: string | Option[], optional?: boolean];
export type Values = Record<string, unknown>;
