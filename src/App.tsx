import { Layout, Typography } from 'antd';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductListPage } from './pages/ProductListPage';

const { Header, Content } = Layout;

export function App() {
  return (
    <Router>
      <Layout className="app-shell">
        <Header className="app-header">
          <Typography.Title level={3} className="app-title">
            商品同步管理系统
          </Typography.Title>
        </Header>
        <Content className="app-content">
          <Routes>
            <Route path="/" element={<Navigate to="/products" replace />} />
            <Route path="/products" element={<ProductListPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
          </Routes>
        </Content>
      </Layout>
    </Router>
  );
}
