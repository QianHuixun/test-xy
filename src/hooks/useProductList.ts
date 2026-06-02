import { message } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { productApi } from '../api/products';
import type { ProductQuery } from '../types/api';
import type { Product } from '../types/product';

const defaultQuery: ProductQuery = {
  page: 1,
  pageSize: 10,
  keyword: '',
  sortBy: 'updatedAt',
  order: 'desc',
};

export function useProductList() {
  const [query, setQuery] = useState<ProductQuery>(defaultQuery);
  const [list, setList] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const selectedProducts = useMemo(
    () => list.filter((product) => selectedRowKeys.includes(product.id)),
    [list, selectedRowKeys],
  );

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await productApi.list(query);
      setList(response.data.list);
      setTotal(response.data.total);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '商品列表加载失败');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const updateQuery = (patch: Partial<ProductQuery>, resetPage = true) => {
    setSelectedRowKeys([]);
    setQuery((current) => ({
      ...current,
      ...patch,
      page: resetPage ? 1 : (patch.page ?? current.page),
    }));
  };

  return {
    query,
    list,
    total,
    loading,
    selectedRowKeys,
    selectedProducts,
    setSelectedRowKeys,
    updateQuery,
    refresh: fetchProducts,
  };
}
