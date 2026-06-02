import { PlusOutlined, SyncOutlined } from '@ant-design/icons';
import { Button, Input, Select, Space, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { productApi } from '../api/products';
import { BatchSyncPanel } from '../components/BatchSyncPanel';
import { ProductForm } from '../components/ProductForm';
import { ProductTable } from '../components/ProductTable';
import { useBatchSync } from '../hooks/useBatchSync';
import { useDebounce } from '../hooks/useDebounce';
import { useProductList } from '../hooks/useProductList';
import type { ProductPayload } from '../types/api';
import { channels, type Product, type SyncState } from '../types/product';
import { channelLabels, syncStateLabels } from '../utils/format';

const syncStateOptions: SyncState[] = ['not_synced', 'syncing', 'synced', 'failed'];

export function ProductListPage() {
  const productList = useProductList();
  const batchSync = useBatchSync(productList.refresh);
  const [keyword, setKeyword] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const debouncedKeyword = useDebounce(keyword, 300);

  useEffect(() => {
    productList.updateQuery({ keyword: debouncedKeyword });
  }, [debouncedKeyword]);

  const openCreate = () => {
    setEditingProduct(undefined);
    setFormOpen(true);
  };

  const handleSubmit = async (payload: ProductPayload) => {
    setSubmitting(true);
    try {
      if (editingProduct) {
        await productApi.update(editingProduct.id, payload);
        message.success('商品已更新');
      } else {
        await productApi.create(payload);
        message.success('商品已新增');
      }
      setFormOpen(false);
      await productList.refresh();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    try {
      await productApi.remove(product.id);
      message.success('商品已删除');
      await productList.refresh();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div className="page-toolbar">
        <div>
          <Typography.Title level={4} style={{ margin: 0 }}>
            商品列表
          </Typography.Title>
          <Typography.Text type="secondary">管理商品并批量同步到第三方渠道</Typography.Text>
        </div>
        <div className="toolbar-group">
          <Button icon={<PlusOutlined />} type="primary" onClick={openCreate}>
            新增商品
          </Button>
          <Button
            icon={<SyncOutlined />}
            disabled={productList.selectedProducts.length === 0}
            onClick={() => batchSync.openPanel(productList.selectedProducts, channels)}
          >
            批量同步（{productList.selectedProducts.length}）
          </Button>
        </div>
      </div>
      <div className="section-panel">
        <div className="page-toolbar">
          <div className="toolbar-group">
            <Input.Search
              placeholder="按名称或 ID 搜索"
              value={keyword}
              allowClear
              style={{ width: 240 }}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <Select
              placeholder="渠道"
              allowClear
              style={{ width: 150 }}
              onChange={(channel) => productList.updateQuery({ channel })}
              options={channels.map((channel) => ({ label: channelLabels[channel], value: channel }))}
            />
            <Select
              placeholder="同步状态"
              allowClear
              style={{ width: 140 }}
              onChange={(syncState) => productList.updateQuery({ syncState })}
              options={syncStateOptions.map((state) => ({ label: syncStateLabels[state], value: state }))}
            />
          </div>
        </div>
        <ProductTable
          products={productList.list}
          loading={productList.loading}
          total={productList.total}
          query={productList.query}
          selectedRowKeys={productList.selectedRowKeys}
          onSelectChange={productList.setSelectedRowKeys}
          onQueryChange={productList.updateQuery}
          onEdit={(product) => {
            setEditingProduct(product);
            setFormOpen(true);
          }}
          onDelete={handleDelete}
        />
      </div>
      <ProductForm
        open={formOpen}
        mode={editingProduct ? 'edit' : 'create'}
        initialValue={editingProduct}
        submitting={submitting}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />
      <BatchSyncPanel
        open={batchSync.visible}
        batchState={batchSync.batchState}
        tasks={batchSync.tasks}
        summary={batchSync.summary}
        onClose={batchSync.closePanel}
        onStart={() => void batchSync.startSync()}
        onRetryTask={(taskId) => void batchSync.retryTask(taskId)}
        onRetryFailed={() => void batchSync.retryFailedTasks()}
      />
    </Space>
  );
}
