import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import authUserApi from "../../api/authUserApi";
import toast, { Toaster } from "react-hot-toast";

const UserRegister = () => {
  const [formData, setFormData] = useState({
    username: "",
    name: "",
    email: "",
    phoneNumber: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });

    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: null });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const phoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})$/;

    if (!formData.username)
      newErrors.username = "Tên đăng nhập không được trống";
    else if (formData.username.length < 3)
      newErrors.username = "Tên đăng nhập phải ít nhất 3 ký tự";

    if (!formData.name) newErrors.name = "Họ tên không được trống";

    if (!formData.email) newErrors.email = "Email không được trống";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Email không đúng định dạng";

    if (!formData.phoneNumber)
      newErrors.phoneNumber = "Số điện thoại không được trống";
    else if (!phoneRegex.test(formData.phoneNumber))
      newErrors.phoneNumber =
        "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03, 05, 07, 08, 09)";

    if (!formData.address) newErrors.address = "Địa chỉ không được trống";

    if (!formData.password) newErrors.password = "Mật khẩu không được trống";
    else if (formData.password.length < 6)
      newErrors.password = "Mật khẩu phải ít nhất 6 ký tự";

    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin!");
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const { confirmPassword, ...dataToSend } = formData;

      await authUserApi.register(dataToSend);

      toast.success("Đăng ký thành công! Mời bạn đăng nhập.");
      setTimeout(() => navigate("/user/login"), 1200);
    } catch (err) {
      if (err.response) {
        const serverError = err.response.data;

        if (err.response.status === 409 && serverError.message) {
          const errorMessage = serverError.message.toLowerCase();
          const fieldErrors = {};

          if (errorMessage.includes("tên đăng nhập")) {
            fieldErrors.username = serverError.message;
          } else if (errorMessage.includes("email")) {
            fieldErrors.email = serverError.message;
          } else if (errorMessage.includes("số điện thoại")) {
            fieldErrors.phoneNumber = serverError.message;
          } else {
            toast.error("Đăng ký thất bại: " + serverError.message);
          }

          if (Object.keys(fieldErrors).length > 0) {
            setErrors(fieldErrors);
            toast.error("Thông tin đã tồn tại. Vui lòng kiểm tra lại!");
          }
        } else if (err.response.status === 400 && typeof serverError === "object") {
          setErrors(serverError);
          toast.error("Thông tin không hợp lệ!");
        } else {
          toast.error("Lỗi máy chủ: " + (serverError.message || "Không xác định"));
        }
      } else {
        toast.error("Không thể kết nối đến máy chủ.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBlur = () => validateForm();

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-green-200 to-emerald-300">
      <Toaster />
      <div className="bg-white shadow-xl shadow-green-300/40 border border-green-100 rounded-3xl px-10 py-8 w-[450px]">
        <h2 className="text-3xl font-extrabold mb-6 text-center text-green-700 drop-shadow">
          Đăng ký tài khoản
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {[
            { name: "username", placeholder: "Tên đăng nhập" },
            { name: "name", placeholder: "Họ và tên" },
            { name: "email", placeholder: "Email", type: "email" },
            { name: "phoneNumber", placeholder: "Số điện thoại" },
            { name: "address", placeholder: "Địa chỉ nhận hàng" },
            { name: "password", placeholder: "Mật khẩu", type: "password" },
            { name: "confirmPassword", placeholder: "Xác nhận mật khẩu", type: "password" },
          ].map((input) => (
            <div key={input.name}>
              <input
                name={input.name}
                type={input.type || "text"}
                placeholder={input.placeholder}
                value={formData[input.name]}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                className={`w-full p-3 rounded-xl border outline-none transition-all focus:ring-2 focus:ring-green-400 focus:shadow-md ${
                  errors[input.name] ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors[input.name] && (
                <p className="text-red-500 text-sm mt-1">{errors[input.name]}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            className={`${
              loading ? "bg-green-400" : "bg-green-600 hover:bg-green-700"
            } text-white py-3 rounded-xl font-semibold shadow transition-all hover:shadow-lg`}
          >
            {loading ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-700">
          Đã có tài khoản?{" "}
          <button
            onClick={() => navigate("/user/login")}
            className="text-green-600 hover:text-green-800 hover:underline font-semibold"
          >
            Đăng nhập
          </button>
        </p>
      </div>
    </div>
  );
};

export default UserRegister;
