// src/layouts/UserLayout.js
import React, { useState, useEffect, Fragment, useRef } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import productApi from "../api/productApi";
import userApi from "../api/userApi";

// ✅ Hàm helper để lấy URL ảnh
const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `http://localhost:8080${path}`;
};

// --- LOGIC LỊCH SỬ TÌM KIẾM (MOCK BẰNG LOCALSTORAGE) ---
const getRecentSearches = () => JSON.parse(localStorage.getItem("searchHistory") || "[]");
const addRecentSearch = (term) => {
  if (!term) return;
  const current = getRecentSearches().filter(t => t.toLowerCase() !== term.toLowerCase());
  current.unshift(term);
  localStorage.setItem("searchHistory", JSON.stringify(current.slice(0, 5)));
};

// Helper để normalize dữ liệu
const normalizeResponse = (data) => {
  if (!data) return [];
  if (data && data.data && Array.isArray(data.data)) {
      return data.data.map(item => item.content || item);
  }
  if (data && data.content && Array.isArray(data.content)) {
      return data.content;
  }
  if (Array.isArray(data)) return data; 
  return [];
};

const UserLayout = () => {
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [initialSuggestions, setInitialSuggestions] = useState([]);
  const [currentSuggestions, setCurrentSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const profileRef = useRef();
  const searchRef = useRef();

  const [userInfo, setUserInfo] = useState({
    name: localStorage.getItem("userName") || "",
    username: localStorage.getItem("userUsername") || "",
    email: localStorage.getItem("userEmail") || "",
    avatar: localStorage.getItem("userAvatar") || null,
  });

  const isLoggedIn = Boolean(localStorage.getItem("userToken"));

  // Load profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!isLoggedIn) return;
      try {
        const data = await userApi.getProfile();
        const profileData = {
          name: data.name || data.username,
          username: data.username,
          email: data.email,
          avatar: data.avatar,
        };
        setUserInfo(profileData);
        localStorage.setItem("userName", profileData.name);
        localStorage.setItem("userUsername", profileData.username);
        localStorage.setItem("userEmail", profileData.email);
        localStorage.setItem("userAvatar", profileData.avatar || "");
      } catch (error) {
        console.error("Lỗi khi lấy profile:", error);
        if (error.response && error.response.status === 401) handleLogout();
      }
    };
    fetchUserProfile();
  }, [isLoggedIn]);

  // Load sản phẩm nổi bật làm gợi ý ban đầu
  useEffect(() => {
    const loadInitialSuggestions = async () => {
      try {
        const data = await productApi.getAll(); 
        const allProducts = normalizeResponse(data);
        const topProducts = allProducts
          .filter(p => (p.salePrice && p.price > p.salePrice) || p.isFeatured)
          .sort(() => 0.5 - Math.random())
          .slice(0, 8)
          .map((p) => ({
            id: p.id,
            name: p.name,
            image: getImageUrl(p.imageUrl || p.image),
            price: p.salePrice || p.price,
          }));
        setInitialSuggestions(topProducts);
      } catch (err) {
        console.error("Lỗi tải gợi ý ban đầu:", err);
      }
    };
    loadInitialSuggestions();
  }, []);

  // Cập nhật giỏ hàng
  const updateCartCount = () => {
    const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");
    const totalQty = storedCart.reduce((sum, item) => sum + item.quantity, 0);
    setCartCount(totalQty);
  };
  useEffect(() => {
    updateCartCount();
    window.addEventListener("cartUpdated", updateCartCount);
    return () => window.removeEventListener("cartUpdated", updateCartCount);
  }, []);

  // Đóng dropdowns khi click ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Đăng xuất
  const handleLogout = () => {
    ["userToken", "userRole", "userName", "userUsername", "userEmail", "userAvatar"].forEach(
      (key) => localStorage.removeItem(key)
    );
    window.location.href = "/home";
  };

  // Tìm kiếm
  const handleSearch = (term = searchTerm) => {
    const finalTerm = term.trim();
    if (!finalTerm) return;
    addRecentSearch(finalTerm); 
    navigate(`/products?search=${encodeURIComponent(finalTerm)}`);
    setShowSuggestions(false);
  };

  // Gợi ý sản phẩm khi nhập
  useEffect(() => {
    const fetchSuggestions = async () => {
      const trimmedSearch = searchTerm.trim();
      const recentSearches = getRecentSearches();

      if (!trimmedSearch) {
        setSuggestions([]);
        setCurrentSuggestions([
          { type: "history", title: "Lịch sử tìm kiếm gần đây", items: recentSearches },
          { type: "products", title: "Sản phẩm nổi bật", items: initialSuggestions },
        ]);
        return;
      }
      
      try {
        const data = await productApi.search(trimmedSearch);
        const productSuggestions = normalizeResponse(data).slice(0, 5).map((p) => ({
          id: p.id,
          name: p.name,
          image: getImageUrl(p.imageUrl || p.image),
          price: p.salePrice || p.price,
        }));

        setSuggestions(productSuggestions);
        setCurrentSuggestions([
          { type: "products", title: `Kết quả sản phẩm (${productSuggestions.length})`, items: productSuggestions },
        ]);
      } catch {
        setSuggestions([]);
        setCurrentSuggestions([]);
      }
    };
    const delay = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(delay);
  }, [searchTerm, initialSuggestions]);

  const renderSuggestions = () => {
    if (!showSuggestions) return null;

    const trimmedSearch = searchTerm.trim();

    if (trimmedSearch) {
      if (suggestions.length === 0) {
        return (
          <div className="absolute left-0 top-full mt-1 w-[400px] md:w-[500px] bg-white border rounded-lg shadow-lg z-60 p-3 text-sm text-gray-500">
            Không tìm thấy sản phẩm nào cho <strong>"{searchTerm}"</strong>.
          </div>
        );
      }
      
      const productGroup = currentSuggestions[0];
      return (
        <div className="absolute left-0 top-full mt-1 w-[400px] md:w-[500px] bg-white border rounded-lg shadow-lg z-60 p-2 max-h-96 overflow-y-auto">
          {productGroup && productGroup.items.length > 0 && (
             <div className="mb-2 last:mb-0">
               <h4 className="px-3 py-1 text-xs font-semibold text-gray-500">
                 {productGroup.title}
               </h4>
               {productGroup.items.map((item) => (
                 <div
                   key={item.id}
                   onClick={() => {
                     navigate(`/product/${item.id}`);
                     setShowSuggestions(false);
                     setSearchTerm("");
                   }}
                   className="flex items-center px-3 py-2 hover:bg-blue-100 cursor-pointer text-gray-700 transition duration-150 rounded-md"
                 >
                   {item.image && (
                     <img src={item.image} alt={item.name} className="w-8 h-8 object-cover rounded mr-2" />
                   )}
                   <span className="flex-1 truncate">{item.name}</span>
                   {item.price && (
                     <span className="ml-2 text-sm font-semibold text-indigo-600">
                       {item.price.toLocaleString()} VNĐ
                     </span>
                   )}
                 </div>
               ))}
             </div>
          )}
        </div>
      );
    }

    const historyGroup = currentSuggestions.find(g => g.type === 'history');
    const productsGroup = currentSuggestions.find(g => g.type === 'products');
    
    const hasHistory = historyGroup && historyGroup.items.length > 0;
    const hasProducts = productsGroup && productsGroup.items.length > 0;

    if (!hasHistory && !hasProducts) return null;

    return (
      <div className="absolute left-0 top-full mt-1 w-[400px] md:w-[800px] lg:w-[960px] bg-white border rounded-lg shadow-lg z-60 p-4 max-h-[70vh] overflow-y-auto">
        <div className="flex flex-col md:flex-row md:space-x-6">
          {hasHistory && (
            <div className="md:w-1/3 mb-4 md:mb-0 pr-0 md:pr-4 border-r border-gray-200">
              <h4 className="px-3 py-1 text-xs font-semibold text-indigo-600 mb-2">
                {historyGroup.title}
              </h4>
              {historyGroup.items.map((item) => (
                <div
                  key={item}
                  onClick={() => {
                    handleSearch(item);
                    setShowSuggestions(false);
                    setSearchTerm(item);
                  }}
                  className="flex items-center px-3 py-2 hover:bg-blue-100 cursor-pointer text-gray-700 transition duration-150 rounded-md"
                >
                  <span className="mr-2 text-gray-400">🕒</span>
                  <span className="flex-1 truncate font-medium text-sm">{item}</span>
                </div>
              ))}
            </div>
          )}

          {hasProducts && (
            <div className={hasHistory ? "md:w-2/3" : "w-full"}>
              <h4 className="px-3 py-1 text-xs font-semibold text-gray-500 mb-2">
                {productsGroup.title}
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {productsGroup.items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      navigate(`/product/${item.id}`);
                      setShowSuggestions(false);
                      setSearchTerm("");
                    }}
                    className="flex flex-col p-2 hover:bg-gray-100 rounded-lg cursor-pointer transition border"
                  >
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-full h-24 md:h-32 object-cover rounded-md mb-2 bg-gray-100" 
                    />
                    <span className="text-sm text-gray-800 font-medium truncate leading-tight mb-1 h-8" title={item.name}>
                      {item.name}
                    </span>
                    <span className="text-sm font-semibold text-indigo-600">
                      {item.price.toLocaleString()} VNĐ
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-[#0032A0] text-white shadow-md">
        <nav className="flex justify-between items-center px-6 md:px-12 py-3 max-w-7xl mx-auto">
          <Link to="/home" className="text-2xl font-bold tracking-wide">DECASHOP</Link>

          <div className="hidden md:flex space-x-8 font-medium">
            <Link to="/home" className="hover:text-yellow-400">Trang chủ</Link>
            <Link to="/products" className="hover:text-yellow-400">Sản phẩm</Link>
            <Link to="/categories" className="hover:text-yellow-400">Danh mục</Link>
            <Link to="/about" className="hover:text-yellow-400">Giới thiệu</Link>
          </div>

          {/* Thanh tìm kiếm */}
          <div 
            className="relative w-40 sm:w-64 md:w-72 text-black flex items-center bg-white rounded-lg transition-all duration-300 shadow-sm focus-within:shadow-lg focus-within:ring-2 focus-within:ring-yellow-400"
            ref={searchRef}
          >
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm, môn thể thao..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearch(searchTerm);
                }
              }}
              className="flex-1 w-full px-2 py-2 rounded-l-lg bg-white focus:outline-none focus:ring-0 text-sm"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="text-gray-400 px-2 py-2 text-xl hover:text-gray-600 transition"
              >
                ✕
              </button>
            )}
            
            <button
              type="button" 
              onClick={() => handleSearch(searchTerm)}
              className="text-white bg-indigo-600 h-full px-3 py-2 rounded-r-lg text-lg hover:bg-indigo-700 transition"
            >
              🔍
            </button>

            {renderSuggestions()}
          </div>

          <div className="flex items-center space-x-4">
            <Link to="/cart" className="relative text-2xl">
              🛒
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>

            {isLoggedIn ? (
              <Fragment>
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setShowProfile((v) => !v)}
                    className="flex items-center gap-2 px-2 py-1 rounded-lg bg-yellow-300 text-[#0032A0] hover:bg-yellow-400 transition"
                  >
                    <span className="font-semibold">{userInfo.name || userInfo.username}</span>
                    <span className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-lg font-bold overflow-hidden">
                      {userInfo.avatar ? (
                        <img src={getImageUrl(userInfo.avatar)} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (userInfo.name || userInfo.username).charAt(0).toUpperCase()}
                    </span>
                  </button>

                  {showProfile && (
                    <div className="absolute right-0 mt-2 w-64 bg-white text-gray-800 rounded-lg shadow-lg border z-60 py-2">
                      <div className="px-4 py-2 border-b">
                        <div className="font-bold text-lg mb-1">{userInfo.name || userInfo.username}</div>
                        <div className="text-sm text-gray-500">{userInfo.email}</div>
                      </div>
                      <nav className="py-2">
                        <Link to="/tai-khoan" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Thông tin tài khoản</Link>
                        <Link to="/orders" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Lịch sử đơn hàng</Link>
                        <Link to="/ho-tro" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Hỗ trợ của tôi</Link>
                        <Link to="/lien-he" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Gửi yêu cầu mới</Link>
                        <Link to="/danh-gia-web" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Gửi đánh giá Web</Link>
                        <Link to="/xem-danh-gia" onClick={() => setShowProfile(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Xem đánh giá</Link>
                      </nav>
                      <div className="px-4 py-2 border-t">
                        <button
                          onClick={handleLogout}
                          className="w-full bg-yellow-400 text-[#0032A0] py-2 rounded-lg font-semibold hover:bg-yellow-300 transition"
                        >
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </Fragment>
            ) : (
              <>
                <Link to="/user/login" className="bg-yellow-400 text-[#0032A0] px-3 py-1.5 rounded-lg text-sm hover:bg-yellow-300 transition">Đăng nhập</Link>
                <Link to="/user/register" className="border border-yellow-400 text-yellow-400 px-3 py-1.5 rounded-lg text-sm hover:bg-yellow-100 hover:text-[#0032A0] transition">Đăng ký</Link>
              </>
            )}

            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-2xl focus:outline-none">☰</button>
          </div>
        </nav>

        {/* MENU MOBILE */}
        {menuOpen && (
          <div className="md:hidden bg-white text-[#0032A0] border-t shadow-lg">
            <Link to="/home" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Trang chủ</Link>
            <Link to="/products" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Sản phẩm</Link>
            <Link to="/categories" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Danh mục</Link>
            <Link to="/cart" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Giỏ hàng</Link>
            {isLoggedIn && (
              <>
                <Link to="/tai-khoan" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Tài khoản</Link>
                <Link to="/orders" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Lịch sử đơn hàng</Link>
                <Link to="/ho-tro" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Hỗ trợ của tôi</Link>
                <Link to="/lien-he" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Gửi yêu cầu mới</Link>
              </>
            )}
            {isLoggedIn ? (
              <button
                onClick={() => { handleLogout(); setMenuOpen(false); }}
                className="w-full text-left px-6 py-3 hover:bg-red-50 text-red-600 font-medium"
              >
                Đăng xuất
              </button>
            ) : (
              <>
                <Link to="/user/login" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Đăng nhập</Link>
                <Link to="/user/register" className="block px-6 py-3 hover:bg-blue-50" onClick={() => setMenuOpen(false)}>Đăng ký</Link>
              </>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-6 md:px-12 py-8 w-full">
        <Outlet />
      </main>

      {/* FOOTER MỚI */}
      <footer className="bg-[#0032A0] text-white pt-12 pb-6">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Về DecaShop */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Về DecaShop</h4>
            <p className="text-sm text-gray-300">
              DecaShop - Nơi mua sắm dụng cụ và trang phục thể thao chất lượng cao, giá tốt, dịch vụ nhanh chóng.
            </p>
          </div>

          {/* Liên hệ */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Liên hệ</h4>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>📞 <a href="tel:0123456789" className="hover:text-yellow-400">0123 456 789</a></li>
              <li>📧 <a href="mailto:support@decashop.com" className="hover:text-yellow-400">support@decashop.com</a></li>
              <li>🏠 TP. Hồ Chí Minh, Việt Nam</li>
            </ul>
          </div>

          {/* Dịch vụ */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Dịch vụ</h4>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li><Link to="/tai-khoan" className="hover:text-yellow-400">Tài khoản</Link></li>
              <li><Link to="/orders" className="hover:text-yellow-400">Lịch sử đơn hàng</Link></li>
              <li><Link to="/ho-tro" className="hover:text-yellow-400">Hỗ trợ</Link></li>
              <li><Link to="/lien-he" className="hover:text-yellow-400">Gửi yêu cầu</Link></li>
            </ul>
          </div>

          {/* Theo dõi chúng tôi */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Theo dõi</h4>
            <div className="flex space-x-4 text-2xl">
              <a href="#" className="hover:text-yellow-400">🌐</a>
              <a href="#" className="hover:text-yellow-400">📸</a>
              <a href="#" className="hover:text-yellow-400">📘</a>
              <a href="#" className="hover:text-yellow-400">🐦</a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-700 pt-4">
          <p className="text-center text-gray-400 text-sm">
            © {new Date().getFullYear()} DecaShop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default UserLayout;
