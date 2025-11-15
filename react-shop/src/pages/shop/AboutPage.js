// src/pages/shop/AboutPage.js
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import reviewApi from "../../api/reviewApi";
import userApi from "../../api/userApi";

// Component hiển thị sao
const StarRating = ({ rating }) => (
  <div className="flex justify-center mb-2 text-yellow-400 text-xl">
    {[...Array(5)].map((_, i) => (
      <span key={i} className={i < rating ? 'text-yellow-400' : 'text-gray-300'}>
        ★
      </span>
    ))}
  </div>
);

// Helper lấy URL ảnh
const getImageUrl = (item) => {
  const img = item.imageUrl || item.image || item.avatar;
  if (!img) return "/placeholder.png";
  if (img.startsWith("http")) return img;
  const cleanPath = img.startsWith("/") ? img.slice(1) : img;
  return `http://localhost:8080/${cleanPath}`;
};

const AboutPage = () => {
  const [reviews, setReviews] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadingAdmins, setLoadingAdmins] = useState(true);

  useEffect(() => {
    // Lấy review thật
    const fetchReviews = async () => {
      try {
        const data = await reviewApi.getAllSiteReviews();
        if (Array.isArray(data)) setReviews(data.slice(0, 6));
        else if (Array.isArray(data.content)) setReviews(data.content.slice(0,6));
        else setReviews([]);
      } catch (err) {
        console.error("Lỗi tải review:", err);
      } finally {
        setLoadingReviews(false);
      }
    };

    // Lấy đội ngũ admin
    const fetchAdmins = async () => {
      try {
        const data = await userApi.getAllAdmins(); // API giả sử trả về mảng admin
        if (Array.isArray(data)) setAdmins(data);
        else setAdmins([]);
      } catch (err) {
        console.error("Lỗi tải admin:", err);
      } finally {
        setLoadingAdmins(false);
      }
    };

    fetchReviews();
    fetchAdmins();
  }, []);

  // Timeline tĩnh
  const timeline = [
    { year: 2024, title: "Thành lập DecaShop", desc: "Nhóm những người trẻ đam mê thể thao ra đời DecaShop." },
    { year: 2025, title: "Mở rộng danh mục", desc: "Bổ sung thêm chạy bộ, gym, yoga, bơi lội..." },
    { year: 2025, title: "Phát triển nền tảng trực tuyến", desc: "Ra mắt website tiện lợi, chuyên nghiệp." },
  ];

  return (
    <div className="space-y-24 animate-fadeIn px-4 md:px-12 lg:px-24">

      {/* 1. HERO SECTION */}
      <section className="relative bg-gradient-to-r from-indigo-700 to-purple-800 text-white py-24 rounded-2xl shadow-2xl text-center overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4 drop-shadow-lg">
            Về DecaShop
          </h1>
          <p className="text-xl md:text-2xl text-indigo-100 max-w-3xl mx-auto">
            Đam mê thể thao, nâng tầm cuộc sống
          </p>
        </div>
        <div className="absolute inset-0 bg-black opacity-20"></div>
      </section>

      {/* 2. SỨ MỆNH & GIÁ TRỊ CỐT LÕI */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}
          className="bg-indigo-50 p-10 rounded-2xl shadow-lg border border-indigo-100">
          <h2 className="text-4xl font-bold text-indigo-700 mb-6">Sứ mệnh của chúng tôi</h2>
          <blockquote className="text-lg text-gray-700 italic border-l-4 border-indigo-400 pl-6">
            "Mang đến cho mọi người dân Việt Nam những sản phẩm thể thao chất lượng, đa dạng với giá cả hợp lý nhất. Thể thao là chìa khóa để có cuộc sống khỏe mạnh và hạnh phúc."
          </blockquote>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 50 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}
          className="text-lg text-gray-700 space-y-4">
          <h2 className="text-4xl font-bold text-gray-800 mb-6">Câu chuyện DecaShop</h2>
          <p>
            DecaShop được thành lập vào năm 2024 từ một nhóm những người trẻ tuổi có chung niềm đam mê mãnh liệt với thể thao.
          </p>
          <p>
            Chúng tôi nhận thấy nhu cầu về một nền tảng mua sắm dụng cụ thể thao chuyên nghiệp, tiện lợi và đáng tin cậy tại Việt Nam.
          </p>
          <p>
            Từ những bước đi đầu tiên, DecaShop đã không ngừng nỗ lực để mở rộng danh mục sản phẩm.
          </p>
        </motion.div>
      </section>

      {/* 3. TIMELINE */}
      <section>
        <h2 className="text-4xl font-bold text-gray-800 mb-12 text-center">Hành trình của chúng tôi</h2>
        <div className="relative border-l-2 border-indigo-300 ml-4">
          {timeline.map((item, idx) => (
            <motion.div key={idx} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: idx * 0.2 }} className="mb-10 ml-6 relative">
              <div className="absolute -left-4 top-1 w-8 h-8 bg-indigo-600 rounded-full border-4 border-white"></div>
              <p className="text-indigo-600 font-bold text-lg">{item.year}</p>
              <h3 className="text-2xl font-semibold text-gray-800">{item.title}</h3>
              <p className="text-gray-600">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. ĐỘI NGŨ ADMIN */}
      <section>
        <h2 className="text-4xl font-bold text-gray-800 mb-12 text-center">Đội ngũ của chúng tôi</h2>
        {loadingAdmins ? (
          <p className="text-center text-gray-500">Đang tải đội ngũ...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-10">
            {admins.map((admin) => (
              <motion.div key={admin.id} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }} className="text-center p-6 rounded-xl shadow-md hover:shadow-xl transition-shadow">
                <img src={getImageUrl(admin)} alt={admin.username} className="mx-auto w-32 h-32 object-cover rounded-full mb-4" />
                <h3 className="text-xl font-semibold">{admin.username}</h3>
                <p className="text-gray-500">{admin.role || "Admin"}</p>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* 5. FEEDBACK KHÁCH HÀNG */}
      <section className="bg-indigo-50 p-12 rounded-2xl shadow-xl">
        <h2 className="text-4xl font-bold text-gray-800 mb-12 text-center">Khách hàng nói về chúng tôi</h2>
        {loadingReviews ? (
          <p className="text-center text-gray-500">Đang tải đánh giá...</p>
        ) : reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {reviews.map((r) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }} className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow flex flex-col">
                <StarRating rating={r.rating} />
                <p className="text-gray-600 italic mb-4 flex-grow">"{r.comment}"</p>
                <h4 className="font-semibold text-indigo-700 text-lg mt-auto">{r.userName || "Ẩn danh"}</h4>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500">Chưa có đánh giá nào.</p>
        )}
      </section>

      {/* 6. CALL TO ACTION */}
      <section className="text-center py-16 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl">
        <h2 className="text-4xl font-bold text-gray-800 mb-4">Sẵn sàng khám phá?</h2>
        <p className="text-lg text-gray-600 mb-8">Khám phá hàng ngàn sản phẩm thể thao đang chờ bạn.</p>
        <Link to="/products">
          <button className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-10 py-4 rounded-full text-lg font-semibold hover:opacity-90 transition-all shadow-lg">
            Bắt đầu mua sắm
          </button>
        </Link>
      </section>

    </div>
  );
};

export default AboutPage;
