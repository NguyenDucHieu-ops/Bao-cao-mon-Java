package com.example.demo.service;

import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.dto.UserProfileDto;
import com.example.demo.entity.UserEntity;
import com.example.demo.exception.OtpExpiredException; // ✅ MỚI
import com.example.demo.exception.ResourceNotFoundException; // ✅ MỚI
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

public interface UserService {

    // Đăng ký tài khoản mới
    Map<String, Object> register(RegisterRequest request);

    // Đăng nhập
    Map<String, Object> login(LoginRequest request);

    // Lấy danh sách tất cả người dùng
    List<UserEntity> getAllUsers();

    // Lấy thông tin người dùng theo ID
    UserEntity getUserById(Long id);

    // Tạo người dùng mới
    UserEntity createUser(UserEntity user);

    // Cập nhật thông tin người dùng
    UserEntity updateUser(Long id, UserEntity updatedUser);

    // Xóa người dùng
    boolean deleteUser(Long id);

    // Gửi OTP khi quên mật khẩu
    boolean sendOtpForForgotPassword(String usernameOrEmail);

    // ✅ Đặt lại mật khẩu với OTP (ném Exception khi OTP hết hạn hoặc không tìm thấy
    // user)
    boolean resetPasswordWithOtp(String usernameOrEmail, String otp, String newPassword)
            throws OtpExpiredException, ResourceNotFoundException;

    // ✅ Lấy thông tin profile người dùng theo username
    UserProfileDto getProfileByUsername(String username);

    // ✅ Cập nhật thông tin profile
    UserProfileDto updateProfile(String username, UserProfileDto profileDto);

    // ✅ Cập nhật avatar
    UserProfileDto updateAvatar(String username, MultipartFile file);
}
