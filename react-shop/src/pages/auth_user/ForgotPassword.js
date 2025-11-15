import React, { useState, Fragment } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import toast, { Toaster } from "react-hot-toast";

const ForgotPassword = ({ isAdmin }) => {
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Gửi OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axiosClient.post("/auth/user/forgot-password", {
        usernameOrEmail,
      });

      setOtpSent(true);
      toast.success("OTP đã được gửi! Vui lòng kiểm tra email.");
    } catch (err) {
      const message = err.response?.data?.message || "Không tìm thấy tài khoản!";
      toast.error(message);
    }

    setLoading(false);
  };

  // Đặt lại mật khẩu
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("❌ Mật khẩu xác nhận không khớp!");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("❌ Mật khẩu phải có ít nhất 6 ký tự!");
      return;
    }

    setLoading(true);
    try {
      await axiosClient.post("/auth/user/reset-password", {
        usernameOrEmail,
        otp,
        newPassword,
      });

      toast.success("Đặt lại mật khẩu thành công! Mời bạn đăng nhập.");

      setTimeout(() => {
        if (isAdmin) {
          navigate("/login");
        } else {
          navigate("/user/login");
        }
      }, 1500);

    } catch (error) {
      const message = error.response?.data?.message || "Mã OTP không hợp lệ hoặc lỗi!";
      toast.error(message);
    }

    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <Toaster />
      <div className="max-w-md mx-auto bg-white p-8 rounded-xl shadow-xl border border-gray-200 w-full">
        <h2 className="text-2xl font-bold mb-6 text-center text-indigo-700">
          {isAdmin ? "Quên mật khẩu Admin" : "Quên mật khẩu"}
        </h2>

        {!otpSent ? (
          <Fragment>
            <p className="text-sm text-gray-500 mb-6 text-center">
              Bước 1: Nhập Email hoặc Tên đăng nhập để nhận mã xác thực (OTP).
            </p>
            <form onSubmit={handleSendOtp}>
              <input
                type="text"
                placeholder="Nhập email hoặc tên đăng nhập"
                className="w-full p-3 border rounded-lg mb-4 focus:ring-indigo-500 focus:border-indigo-500"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white p-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400"
              >
                {loading ? "Đang gửi..." : "Gửi OTP"}
              </button>
              <Link
                to={isAdmin ? "/login" : "/user/login"}
                className="block mt-4 text-center text-sm text-indigo-600 hover:underline"
              >
                Quay lại Đăng nhập
              </Link>
            </form>
          </Fragment>
        ) : (
          <Fragment>
            <p className="text-sm text-gray-500 mb-6 text-center font-medium">
              Bước 2: Nhập mã OTP đã nhận được và đặt lại mật khẩu.
            </p>
            <form onSubmit={handleResetPassword}>
              <input
                type="text"
                placeholder="Nhập mã OTP"
                className="w-full p-3 border rounded-lg mb-3 focus:ring-indigo-500 focus:border-indigo-500"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Mật khẩu mới (ít nhất 6 ký tự)"
                className="w-full p-3 border rounded-lg mb-3 focus:ring-indigo-500 focus:border-indigo-500"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Xác nhận mật khẩu"
                className="w-full p-3 border rounded-lg mb-4 focus:ring-indigo-500 focus:border-indigo-500"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-400"
              >
                {loading ? "Đang xử lý..." : "Đặt lại mật khẩu"}
              </button>
            </form>
          </Fragment>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
