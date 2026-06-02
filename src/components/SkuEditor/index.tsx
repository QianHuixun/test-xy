import { Button, Form, Input, InputNumber, Space } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';

export function SkuEditor() {
  return (
    <Form.List name="skus">
      {(fields, { add, remove }) => (
        <div className="sku-editor">
          {fields.map((field) => (
            <Space key={field.key} align="baseline" wrap>
              <Form.Item name={[field.name, 'id']} hidden>
                <Input />
              </Form.Item>
              <Form.Item
                name={[field.name, 'skuCode']}
                rules={[{ required: true, message: '请输入 SKU 编码' }]}
              >
                <Input placeholder="SKU 编码" style={{ width: 160 }} />
              </Form.Item>
              <Form.Item name={[field.name, 'attributes']}>
                <Input placeholder="规格" style={{ width: 180 }} />
              </Form.Item>
              <Form.Item
                name={[field.name, 'price']}
                rules={[{ required: true, message: '请输入价格' }]}
              >
                <InputNumber min={0} precision={2} placeholder="价格" style={{ width: 120 }} />
              </Form.Item>
              <Form.Item
                name={[field.name, 'stock']}
                rules={[{ required: true, message: '请输入库存' }]}
              >
                <InputNumber min={0} precision={0} placeholder="库存" style={{ width: 120 }} />
              </Form.Item>
              <Button
                icon={<MinusCircleOutlined />}
                disabled={fields.length <= 1}
                onClick={() => remove(field.name)}
              />
            </Space>
          ))}
          <Button icon={<PlusOutlined />} type="dashed" onClick={() => add({ price: 0, stock: 0 })}>
            新增 SKU
          </Button>
        </div>
      )}
    </Form.List>
  );
}
