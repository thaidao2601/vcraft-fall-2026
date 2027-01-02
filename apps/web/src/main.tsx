import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, AuthPage, RequireAuth } from './features/identity/Auth';
import { Layout, WorkspaceLayout } from './ui/Layout';
import { Home } from './features/catalog/Home';
import { CatalogPage, ProductPage } from './features/catalog/PublicCatalog';
import { ProductManager } from './features/catalog/ManageProducts';
import { WorkshopsPage, WorkshopPage, MapPage } from './features/workshops/PublicWorkshops';
import { WorkshopProfilePage, ReviewProfilesPage } from './features/workshops/ManageWorkshops';
import { NewsPage, NewsDetailPage } from './features/community/PublicNews';
import { NewsManager } from './features/community/ManageNews';
import { TracePage } from './features/traceability/PublicTrace';
import { BatchManager } from './features/traceability/ManageBatches';
import { RequestList, RequestComposer, RequestDetail } from './features/quotations/Requests';
import {
  OrderList,
  OrderDetail,
  CancellationQueue,
  AdminHistory,
} from './features/quotations/Orders';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="san-pham" element={<CatalogPage />} />
          <Route path="san-pham/:id" element={<ProductPage />} />
          <Route path="xuong" element={<WorkshopsPage />} />
          <Route path="xuong/:id" element={<WorkshopPage />} />
          <Route path="ban-do" element={<MapPage />} />
          <Route path="tin-tuc" element={<NewsPage />} />
          <Route path="tin-tuc/:id" element={<NewsDetailPage />} />
          <Route path="truy-xuat/:code" element={<TracePage />} />
          <Route path="dang-nhap" element={<AuthPage />} />
          <Route element={<RequireAuth />}>
            <Route path="yeu-cau/moi" element={<RequestComposer />} />
            <Route path="yeu-cau/:id/sua" element={<RequestComposer />} />
            <Route path="yeu-cau/:id" element={<RequestDetail />} />
            <Route path="don-hang/:id" element={<OrderDetail />} />
            <Route path="khong-gian" element={<WorkspaceLayout />}>
              <Route path="ho-so" element={<WorkshopProfilePage />} />
              <Route path="duyet" element={<ReviewProfilesPage />} />
              <Route path="san-pham" element={<ProductManager />} />
              <Route path="yeu-cau" element={<RequestList />} />
              <Route path="don-hang" element={<OrderList />} />
              <Route path="lo" element={<BatchManager />} />
              <Route path="huy" element={<CancellationQueue />} />
              <Route path="tin" element={<NewsManager />} />
              <Route path="lich-su" element={<AdminHistory />} />
            </Route>
          </Route>
          <Route
            path="*"
            element={
              <div className="container">
                <h1>Không tìm thấy trang</h1>
                <Link className="button" to="/">
                  Trở về làng gốm
                </Link>
              </div>
            }
          />
        </Route>
      </Routes>
    </AuthProvider>
  </BrowserRouter>,
);
