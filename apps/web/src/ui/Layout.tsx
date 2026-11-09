import { Link, NavLink, Outlet } from 'react-router-dom';
import { labels } from '@vcraft/contracts';
import { useAuth } from '../features/identity/Auth';
import { useState } from 'react';
import { ErrorBox } from './forms';

export function Layout() {
  const { actor, logout } = useAuth();
  const [error, setError] = useState<unknown>();
  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="vCraft trang chủ">
          <span className="brand-symbol" aria-hidden="true">
            v
          </span>
          vCraft<span className="brand-sub">BÁT TRÀNG</span>
        </Link>
        <nav aria-label="Điều hướng chính">
          <NavLink to="/san-pham">Sản phẩm</NavLink>
          <NavLink to="/xuong">Các xưởng</NavLink>
          <NavLink to="/ban-do">Bản đồ</NavLink>
          <NavLink to="/tin-tuc">Chuyện trong làng</NavLink>
        </nav>
        <div className="account-nav">
          {actor ? (
            <>
              <Link className="button small secondary" to="/khong-gian">
                {labels[actor.role]}
              </Link>
              <button className="text-button" onClick={() => logout().catch(setError)}>
                Đăng xuất
              </button>
            </>
          ) : (
            <Link className="button small" to="/dang-nhap">
              Tham gia làng nghề ↗
            </Link>
          )}
        </div>
      </header>
      {error && <ErrorBox error={error} />}
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div>
          <Link className="brand" to="/">
            vCraft
          </Link>
          <p>Tinh hoa làng nghề, muôn phương lan tỏa.</p>
        </div>
        <div>
          <span className="eyebrow">GIỮ LỬA NGHỀ · KẾT NỐI HÔM NAY</span>
          <p>Triển lãm số · Truy xuất theo lô · Đơn hàng nhiều xưởng</p>
          <small>Dữ liệu xưởng, hình ảnh và chứng nhận mẫu được ghi rõ là minh họa.</small>
        </div>
      </footer>
    </>
  );
}
export function WorkspaceLayout() {
  const { actor } = useAuth();
  const links =
    actor?.role === 'ARTISAN'
      ? [
          ['/khong-gian/ho-so', 'Hồ sơ xưởng'],
          ['/khong-gian/san-pham', 'Sản phẩm'],
          ['/khong-gian/yeu-cau', 'Yêu cầu báo giá'],
          ['/khong-gian/don-hang', 'Phần việc'],
          ['/khong-gian/lo', 'Lô & nhật ký'],
        ]
      : actor?.role === 'ADMIN'
        ? [
            ['/khong-gian/duyet', 'Duyệt hồ sơ'],
            ['/khong-gian/san-pham', 'Kiểm tra sản phẩm'],
            ['/khong-gian/yeu-cau', 'Yêu cầu'],
            ['/khong-gian/don-hang', 'Giám sát đơn'],
            ['/khong-gian/lo', 'Kiểm tra lô'],
            ['/khong-gian/huy', 'Yêu cầu hủy'],
            ['/khong-gian/tin', 'Tin cộng đồng'],
            ['/khong-gian/lich-su', 'Lịch sử'],
          ]
        : [
            ['/khong-gian/yeu-cau', 'Yêu cầu của tôi'],
            ['/yeu-cau/moi', 'Tạo yêu cầu'],
            ['/khong-gian/don-hang', 'Đơn hàng'],
          ];
  return (
    <div className="workspace">
      <aside className="workspace-nav">
        <p className="eyebrow">KHÔNG GIAN CỦA BẠN</p>
        <strong>{actor?.name}</strong>
        <small>{actor && labels[actor.role]}</small>
        <nav aria-label="Điều hướng không gian">
          {links.map(([to, text]) => (
            <NavLink key={to} to={to!}>
              {text}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="workspace-content">
        <Outlet />
      </div>
    </div>
  );
}
