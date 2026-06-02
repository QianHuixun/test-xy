import { Form, Input, Modal, message } from 'antd';
import { useEffect } from 'react';
import type { ProductPayload } from '../../types/api';
import type { Product } from '../../types/product';
import { SkuEditor } from '../SkuEditor';

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  initialValue?: Product;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (payload: ProductPayload) => Promise<void>;
}

export function ProductForm({ open, mode, initialValue, submitting, onCancel, onSubmit }: Props) {
  const [form] = Form.useForm<ProductPayload>();

  useEffect(() => {
    if (!open) return;
    if (initialValue) {
      form.setFieldsValue({
        name: initialValue.name,
        description: initialValue.description,
        category: initialValue.category,
        skus: initialValue.skus,
      });
    } else {
      form.setFieldsValue({
        name: '',
        description: '',
        category: '',
        skus: [{ skuCode: '', attributes: '', price: 0, stock: 0 }],
      });
    }
  }, [form, initialValue, open]);

  const handleOk = async () => {
    const values = await form.validateFields();
    const skuCodes = values.skus.map((sku) => sku.skuCode.trim());
    const duplicated = skuCodes.find((code, index) => skuCodes.indexOf(code) !== index);
    if (duplicated) {
      message.error(`SKU 编码重复：${duplicated}`);
      return;
    }
    await onSubmit(values);
  };

  return (
    <Modal
      title={mode === 'create' ? '新增商品' : '编辑商品'}
      open={open}
      width={820}
      confirmLoading={submitting}
      onCancel={onCancel}
      onOk={handleOk}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="商品名称" rules={[{ required: true, message: '请输入商品名称' }, { max: 60, message: '商品名称不能超过 60 个字符' }]}>
          <Input placeholder="请输入商品名称" />
        </Form.Item>
        <Form.Item name="category" label="分类">
          <Input placeholder="请输入分类" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input.TextArea rows={3} placeholder="请输入描述" />
        </Form.Item>
        <Form.Item
          label="SKU 列表"
          required
          rules={[
            {
              validator: async () => {
                const skus = form.getFieldValue('skus') as ProductPayload['skus'];
                if (!skus || skus.length === 0) throw new Error('至少保留一条 SKU');
              },
            },
          ]}
        >
          <SkuEditor />
        </Form.Item>
      </Form>
    </Modal>
  );
}
