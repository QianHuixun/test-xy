import { Button, Popconfirm, Space, Table } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { Link } from 'react-router-dom';
import type { ProductQuery } from '../../types/api';
import type { Product } from '../../types/product';
import { SyncStatusTags } from '../SyncStatusTags';

interface Props {
  products: Product[];
  loading: boolean;
  total: number;
  query: ProductQuery;
  selectedRowKeys: React.Key[];
  onSelectChange: (keys: React.Key[]) => void;
  onQueryChange: (patch: Partial<ProductQuery>, resetPage?: boolean) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function ProductTable({
  products,
  loading,
  total,
  query,
  selectedRowKeys,
  onSelectChange,
  onQueryChange,
  onEdit,
  onDelete,
}: Props) {
  const columns: ColumnsType<Product> = [
    { title: '商品ID', dataIndex: 'id', width: 120 },
    {
      title: '商品名称',
      dataIndex: 'name',
      sorter: true,
      render: (name, record) => <Link to={`/products/${record.id}`}>{name}</Link>,
    },
    {
      title: 'SKU数量',
      key: 'skuCount',
      sorter: true,
      width: 110,
      render: (_, record) => record.skus.length,
    },
    {
      title: '同步状态',
      key: 'syncStatus',
      render: (_, record) => <SyncStatusTags product={record} />,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      sorter: true,
      width: 190,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '操作',
      width: 180,
      render: (_, record) => (
        <Space>
          <Link to={`/products/${record.id}`}>
            <Button type="link">详情</Button>
          </Link>
          <Button type="link" onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除该商品？" onConfirm={() => onDelete(record)}>
            <Button type="link" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const handleChange = (
    pagination: TablePaginationConfig,
    _filters: unknown,
    sorter: unknown,
  ) => {
    const sort = Array.isArray(sorter) ? sorter[0] : sorter;
    const patch: Partial<ProductQuery> = {
      page: pagination.current ?? 1,
      pageSize: pagination.pageSize ?? query.pageSize,
    };

    if (sort && typeof sort === 'object' && 'field' in sort && 'order' in sort) {
      const field = sort.field === 'skus' ? 'skuCount' : sort.field;
      if (field === 'updatedAt' || field === 'skuCount' || field === 'name') {
        patch.sortBy = field;
        patch.order = sort.order === 'ascend' ? 'asc' : 'desc';
      }
    }

    onQueryChange(patch, false);
  };

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={products}
      loading={loading}
      rowSelection={{ selectedRowKeys, onChange: onSelectChange }}
      pagination={{
        current: query.page,
        pageSize: query.pageSize,
        total,
        showSizeChanger: true,
        showTotal: (count) => `共 ${count} 条`,
      }}
      onChange={handleChange}
    />
  );
}
