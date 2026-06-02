import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Descriptions, Popconfirm, Space, Table, Tabs, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { productApi } from '../api/products';
import { ProductForm } from '../components/ProductForm';
import { SyncStatusTags } from '../components/SyncStatusTags';
import type { ProductPayload } from '../types/api';
import type { Product, Sku, SyncRecord } from '../types/product';
import { channelLabels, formatDuration } from '../utils/format';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product>();
  const [records, setRecords] = useState<SyncRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [productResp, recordResp] = await Promise.all([
        productApi.detail(id),
        productApi.syncRecords(id),
      ]);
      setProduct(productResp.data);
      setRecords(recordResp.data);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '详情加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const skuColumns: ColumnsType<Sku> = [
    { title: 'SKU 编码', dataIndex: 'skuCode' },
    { title: '规格', dataIndex: 'attributes' },
    { title: '价格', dataIndex: 'price' },
    { title: '库存', dataIndex: 'stock' },
  ];

  const recordColumns: ColumnsType<SyncRecord> = [
    { title: '渠道', dataIndex: 'channel', render: (channel) => channelLabels[channel as keyof typeof channelLabels] },
    { title: '结果', dataIndex: 'state', render: (state) => (state === 'success' ? '成功' : '失败') },
    { title: '耗时', dataIndex: 'durationMs', render: formatDuration },
    { title: '原因', dataIndex: 'message' },
    { title: '时间', dataIndex: 'createdAt', render: (value: string) => new Date(value).toLocaleString() },
  ];

  const handleSubmit = async (payload: ProductPayload) => {
    if (!product) return;
    await productApi.update(product.id, payload);
    message.success('商品已更新');
    setFormOpen(false);
    await load();
  };

  const handleDelete = async () => {
    if (!product) return;
    try {
      await productApi.remove(product.id);
      message.success('商品已删除');
      navigate('/products');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  if (!product) {
    return (
      <div className="section-panel">
        <Typography.Text>{loading ? '加载中...' : '商品不存在'}</Typography.Text>
      </div>
    );
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div className="page-toolbar">
        <Space>
          <Link to="/products">
            <Button icon={<ArrowLeftOutlined />}>返回</Button>
          </Link>
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {product.name}
            </Typography.Title>
            <Typography.Text type="secondary">{product.id}</Typography.Text>
          </div>
        </Space>
        <Space>
          <Button onClick={() => setFormOpen(true)}>编辑</Button>
          <Popconfirm title="确认删除该商品？" onConfirm={handleDelete}>
            <Button danger>删除</Button>
          </Popconfirm>
        </Space>
      </div>
      <div className="section-panel">
        <Tabs
          items={[
            {
              key: 'base',
              label: '基础信息',
              children: (
                <Descriptions bordered column={2}>
                  <Descriptions.Item label="商品名称">{product.name}</Descriptions.Item>
                  <Descriptions.Item label="分类">{product.category || '-'}</Descriptions.Item>
                  <Descriptions.Item label="创建时间">{new Date(product.createdAt).toLocaleString()}</Descriptions.Item>
                  <Descriptions.Item label="更新时间">{new Date(product.updatedAt).toLocaleString()}</Descriptions.Item>
                  <Descriptions.Item label="同步状态" span={2}>
                    <SyncStatusTags product={product} />
                  </Descriptions.Item>
                  <Descriptions.Item label="描述" span={2}>
                    {product.description || '-'}
                  </Descriptions.Item>
                </Descriptions>
              ),
            },
            {
              key: 'skus',
              label: 'SKU 列表',
              children: <Table rowKey="id" columns={skuColumns} dataSource={product.skus} pagination={false} />,
            },
            {
              key: 'records',
              label: '同步记录',
              children: <Table rowKey="id" columns={recordColumns} dataSource={records} pagination={{ pageSize: 8 }} />,
            },
          ]}
        />
      </div>
      <ProductForm
        open={formOpen}
        mode="edit"
        initialValue={product}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />
    </Space>
  );
}
