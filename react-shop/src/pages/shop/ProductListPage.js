import React, { useEffect, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import productApi from "../../api/productApi";
import categoryApi from "../../api/categoryApi";
import PriceDisplay from "../../components/PriceDisplay";
import ReactPaginate from "react-paginate";

const ProductListPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get("search") || "";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchTerm, setSearchTerm] = useState(searchQuery);

  // Filter price
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Suggestions & history
  const [suggestions, setSuggestions] = useState([]);
  const [searchHistory, setSearchHistory] = useState(
    JSON.parse(localStorage.getItem("searchHistory") || "[]")
  );

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [productsPerPage, setProductsPerPage] = useState(8);

  // -----------------------------
  const unwrapEntity = (item) => item?.content || item;
  const normalizeResponse = (data) => {
    if (!data) return [];
    if (data?.data) return data.data.map(unwrapEntity);
    if (Array.isArray(data)) return data.map(unwrapEntity);
    if (data._embedded) {
      const arr = Object.values(data._embedded).find(Array.isArray);
      if (arr) return arr.map(unwrapEntity);
    }
    return [unwrapEntity(data)];
  };
  const getImageUrl = (p) => {
    const img = p.imageUrl || p.image;
    if (!img) return "https://placehold.co/400x400/e2e8f0/94a3b8?text=No+Image";
    return img.startsWith("http") ? img : `http://localhost:8080/${img.replace(/^\//, "")}`;
  };

  const loadProducts = async (categoryId = "", search = "") => {
    setLoading(true);
    setError(null);
    try {
      const data = await productApi.getAll();
      let list = normalizeResponse(data);

      if (categoryId) {
        list = list.filter(
          (p) =>
            p.categoryId === parseInt(categoryId) ||
            p.category?.id === parseInt(categoryId)
        );
      }

      if (search) {
        const lowerSearch = search.toLowerCase();
        list = list.filter((p) => p.name?.toLowerCase().includes(lowerSearch));
      }

      if (minPrice) list = list.filter((p) => (p.salePrice || p.price) >= Number(minPrice));
      if (maxPrice) list = list.filter((p) => (p.salePrice || p.price) <= Number(maxPrice));

      setProducts(list);

      // Update suggestions (top 5)
      if (search) {
        const suggestionList = list.slice(0, 5).map((p) => ({
          id: p.id,
          name: p.name,
          price: p.salePrice || p.price,
          salePrice: p.salePrice,
          image: getImageUrl(p)
        }));
        setSuggestions(suggestionList);
      } else {
        setSuggestions([]);
      }
    } catch (err) {
      console.error(err);
      setError("❌ Lỗi tải sản phẩm.");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await categoryApi.getAll();
      setCategories(normalizeResponse(data));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setCurrentPage(0);
    const categoryIdFromQuery = queryParams.get("categoryId");
    if (categoryIdFromQuery) {
      setSelectedCategory(categoryIdFromQuery);
      loadProducts(categoryIdFromQuery, searchQuery);
    } else {
      loadProducts(selectedCategory, searchQuery);
    }
    loadCategories();
  }, [location.search, minPrice, maxPrice]);

  const handleSearch = (term) => {
    setSearchTerm(term);
    const params = new URLSearchParams();
    if (selectedCategory) params.set("categoryId", selectedCategory);
    if (term) params.set("search", term);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    navigate({ pathname: "/products", search: params.toString() });

    if (term && !searchHistory.includes(term)) {
      const newHistory = [term, ...searchHistory].slice(0, 10);
      setSearchHistory(newHistory);
      localStorage.setItem("searchHistory", JSON.stringify(newHistory));
    }
    setSuggestions([]);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch(searchTerm);
  };

  const handleCategoryChange = (e) => {
    const categoryId = e.target.value;
    setSelectedCategory(categoryId);
    handleSearch(searchTerm);
  };

  const handlePageClick = (event) => {
    setCurrentPage(event.selected);
    window.scrollTo(0, 0);
  };

  const offset = currentPage * productsPerPage;
  const currentProducts = products.slice(offset, offset + productsPerPage);
  const pageCount = Math.ceil(products.length / productsPerPage);

  const highlightText = (text, query) => {
    if (!query) return text;
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return parts.map((part, i) => part.toLowerCase() === query.toLowerCase() ? <span key={i} className="bg-yellow-200">{part}</span> : part);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Danh sách Sản phẩm</h1>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-2 md:space-y-0 relative">
        <div className="flex-1 relative">
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Tìm sản phẩm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
          />

          {/* Suggestions with image */}
          {suggestions.length > 0 && (
            <ul className="absolute bg-white border border-gray-300 w-full mt-1 rounded-md shadow-lg z-10 max-h-60 overflow-auto">
              {suggestions.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-indigo-100 cursor-pointer"
                  onClick={() => handleSearch(s.name)}
                >
                  <img src={s.image} alt={s.name} className="w-10 h-10 object-cover rounded" />
                  <div className="flex flex-col text-sm">
                    <span>{highlightText(s.name, searchTerm)}</span>
                    <span className="text-gray-500">{s.salePrice ? <><span className="line-through">{s.price}</span> <span className="text-red-600">{s.salePrice}</span></> : s.price} đ</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          onClick={() => handleSearch(searchTerm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 shadow-sm"
        >
          🔍
        </button>

        <select
          value={selectedCategory}
          onChange={handleCategoryChange}
          className="border border-gray-300 rounded-lg px-3 py-2 shadow-sm"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* Price Filter */}
        <div className="flex space-x-2">
          <input
            type="number"
            placeholder="Giá từ"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-24 border border-gray-300 rounded-lg px-2 py-1"
          />
          <input
            type="number"
            placeholder="đến"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-24 border border-gray-300 rounded-lg px-2 py-1"
          />
        </div>
      </div>

      {/* Search history */}
      {searchHistory.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {searchHistory.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSearch(s)}
              className="bg-gray-200 px-3 py-1 rounded-full text-sm hover:bg-gray-300"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 rounded-lg text-sm font-medium bg-red-100 text-red-700 border border-red-400">
          {error}
        </div>
      )}

      {/* Product grid */}
      {loading ? (
        <div className="text-center py-10 text-gray-500">Đang tải sản phẩm... ⏳</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {currentProducts.length === 0 ? (
              <p className="col-span-full text-center text-gray-500 py-10">
                Không tìm thấy sản phẩm nào.
              </p>
            ) : (
              currentProducts.map((p) => (
                <div
                  key={p.id}
                  className="border rounded-lg shadow-md overflow-hidden bg-white hover:shadow-lg transition duration-200 flex flex-col group"
                >
                  <Link to={`/product/${p.id}`} className="block relative overflow-hidden">
                    <img
                      src={getImageUrl(p)}
                      alt={p.name}
                      className="w-full h-48 object-cover"
                      onError={(e) => { e.target.onerror = null; e.target.src = "https://placehold.co/400x400/e2e8f0/94a3b8?text=Image+Error"; }}
                    />
                    {p.salePrice && p.price > p.salePrice && (
                      <span className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        -{Math.round(((p.price - p.salePrice) / p.price) * 100)}%
                      </span>
                    )}
                  </Link>

                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-lg font-semibold text-gray-800 mb-1 truncate">
                      <Link to={`/product/${p.id}`} className="hover:text-indigo-600">
                        {p.name}
                      </Link>
                    </h3>
                    <p className="text-sm text-gray-500 mb-2">{p.categoryName || p.category?.name || "Chưa phân loại"}</p>
                    <div className="mb-3 mt-auto">
                      <PriceDisplay price={p.price} salePrice={p.salePrice} />
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");
                        const key = p.id.toString();
                        const existingIndex = storedCart.findIndex((item) => item.key === key);
                        if (existingIndex >= 0) storedCart[existingIndex].quantity += 1;
                        else storedCart.push({
                          key, id: p.id, productId: p.id, name: p.name,
                          price: (p.salePrice && p.salePrice > 0) ? Number(p.salePrice) : Number(p.price),
                          size: null, quantity: 1, image: getImageUrl(p)
                        });
                        localStorage.setItem("cart", JSON.stringify(storedCart));
                        window.dispatchEvent(new Event("cartUpdated"));
                        alert(`✅ Đã thêm "${p.name}" vào giỏ hàng!`);
                      }}
                      className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition duration-150 font-medium text-sm"
                    >
                      {(p.sizes && p.sizes.length > 0) ? 'Chọn tùy chọn' : 'Thêm vào giỏ'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {pageCount > 1 && (
            <ReactPaginate
              previousLabel={"< Trước"}
              nextLabel={"Sau >"}
              breakLabel={"..."}
              pageCount={pageCount}
              marginPagesDisplayed={2}
              pageRangeDisplayed={3}
              onPageChange={handlePageClick}
              forcePage={currentPage}
              containerClassName={"flex items-center justify-center list-none mt-8"}
              pageLinkClassName={"block px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-100 mx-1 text-gray-700"}
              previousLinkClassName={"block px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-100 mx-1 text-gray-700 font-medium"}
              nextLinkClassName={"block px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-100 mx-1 text-gray-700 font-medium"}
              breakLinkClassName={"block px-3 py-2 text-gray-500 mx-1"}
              activeLinkClassName={"bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700"}
              disabledClassName={"opacity-50 cursor-not-allowed"}
            />
          )}
        </>
      )}
    </div>
  );
};

export default ProductListPage;
