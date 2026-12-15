import { useState, type FormEvent } from 'react';
import {
  PackagePlus,
  Edit2,
  Trash2,
  RotateCcw,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import type { Product, User } from '../types';

interface InventoryPageProps {
  user: User;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

export default function InventoryPage({ user, products, setProducts }: InventoryPageProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<Product['categoria']>('Escolar');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');

  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setCodigo('');
    setNombre('');
    setCategoria('Escolar');
    setPrecio('');
    setStock('');
  };

  const refreshProducts = async () => {
    const updated = await api.getProducts(true);
    setProducts(updated);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanCodigo = codigo.trim().toUpperCase();
    const cleanNombre = nombre.trim();
    const numPrecio = parseFloat(precio);
    const numStock = parseInt(stock, 10);

    if (!cleanCodigo || !cleanNombre || precio === '' || stock === '') {
      setError('Todos los campos del producto son obligatorios.');
      return;
    }

    if (!/^[A-Z]{3}-\d{3}$/.test(cleanCodigo)) {
      setError('El código debe tener el formato de 3 letras, guion y 3 números como ESC-001.');
      return;
    }

    if (cleanNombre.length < 3) {
      setError('El nombre del artículo debe tener al menos 3 caracteres.');
      return;
    }

    if (isNaN(numPrecio) || numPrecio <= 0) {
      setError('El precio unitario debe ser mayor a 0.');
      return;
    }

    if (isNaN(numStock) || numStock < 0) {
      setError('El stock no puede ser negativo.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        codigo: cleanCodigo,
        nombre: cleanNombre,
        categoria,
        precio: numPrecio,
        stock: numStock,
      };

      if (editingId !== null) {
        await api.updateProduct(editingId, payload);
        setSuccess(`Producto "${cleanNombre}" actualizado en PostgreSQL.`);
      } else {
        await api.createProduct(payload);
        setSuccess(`Producto "${cleanNombre}" registrado en PostgreSQL.`);
      }

      await refreshProducts();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product: Product) => {
    setError('');
    setSuccess('');
    setEditingId(product.id);
    setCodigo(product.codigo);
    setNombre(product.nombre);
    setCategoria(product.categoria);
    setPrecio(product.precio.toString());
    setStock(product.stock.toString());
  };

  const handleLogicalDelete = async (id: number, prodNombre: string) => {
    setError('');
    setSuccess('');
    try {
      await api.deleteProduct(id);
      await refreshProducts();
      setSuccess(`Baja lógica aplicada a "${prodNombre}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al dar de baja el producto.');
    }
  };

  const handleRestore = async (id: number, prodNombre: string) => {
    setError('');
    setSuccess('');
    try {
      await api.restoreProduct(id);
      await refreshProducts();
      setSuccess(`Producto "${prodNombre}" restaurado correctamente.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restaurar el producto.');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesDeleted = showDeleted ? p.deletedAt !== null : p.deletedAt === null;
    const q = search.toLowerCase();
    const matchesSearch =
      p.nombre.toLowerCase().includes(q) ||
      p.codigo.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q);
    return matchesDeleted && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-[#0F172A]">Inventario</h2>
        <p className="text-xs text-slate-500">
          Administra el catálogo de materiales escolares y de oficina.
        </p>
      </div>

      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
          <span>{success}</span>
        </div>
      )}

      {user.role === 'admin' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2 mb-3">
            <PackagePlus className="w-4 h-4 text-[#2563EB]" />
            {editingId ? 'Editar Material' : 'Registrar Nuevo Material'}
          </h3>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Código</label>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="ESC-005"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs uppercase font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nombre del Material</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Marcadores Acrílicos x4"
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as Product['categoria'])}
                className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
              >
                <option value="Escolar">Escolar</option>
                <option value="Oficina">Oficina</option>
                <option value="Papelería">Papelería</option>
                <option value="Arte">Arte</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Precio Unit.</label>
                <input
                  type="number"
                  step="0.5"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  placeholder="15.5"
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Stock</label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="25"
                  className="w-full bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl px-3 py-2 text-xs font-medium"
                />
              </div>
            </div>

            <div className="md:col-span-5 flex justify-end gap-2 pt-1">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition disabled:opacity-60"
              >
                {saving
                  ? 'Guardando...'
                  : editingId
                  ? 'Guardar Cambios'
                  : 'Agregar al Inventario'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, nombre o categoría..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-[#0F172A] rounded-full text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDeleted(!showDeleted)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition ${
              showDeleted
                ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#93C5FD]'
                : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
            }`}
          >
            {showDeleted ? 'Ver Materiales Activos' : 'Ver Papelera'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="p-2.5">Código</th>
                <th className="p-2.5">Material</th>
                <th className="p-2.5">Categoría</th>
                <th className="p-2.5">Precio Unitario</th>
                <th className="p-2.5">Stock</th>
                <th className="p-2.5">Estado</th>
                {user.role === 'admin' && <th className="p-2.5 text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={user.role === 'admin' ? 7 : 6} className="p-6 text-center text-slate-400">
                    No se encontraron materiales en esta vista.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2.5 font-mono font-bold text-[#2563EB]">{product.codigo}</td>
                    <td className="p-2.5 font-semibold text-[#0F172A]">{product.nombre}</td>
                    <td className="p-2.5">
                      <span className="px-2.5 py-0.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-[11px] font-semibold">
                        {product.categoria}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-700 font-medium">
                      {Number(product.precio).toFixed(2)} Bs
                    </td>
                    <td className="p-2.5 font-bold text-[#0F172A]">{product.stock} uds.</td>
                    <td className="p-2.5">
                      {product.deletedAt ? (
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[11px] font-medium">
                          Inactivo: {new Date(product.deletedAt).toLocaleString()}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[11px] font-semibold">
                          Activo
                        </span>
                      )}
                    </td>
                    {user.role === 'admin' && (
                      <td className="p-2.5 text-right space-x-1.5">
                        {!product.deletedAt ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEdit(product)}
                              className="p-1.5 bg-slate-100 text-[#0F172A] rounded-lg hover:bg-slate-200"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLogicalDelete(product.id, product.nombre)}
                              className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRestore(product.id, product.nombre)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-bold rounded-lg transition"
                          >
                            <RotateCcw className="w-3 h-3" /> Restaurar
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}