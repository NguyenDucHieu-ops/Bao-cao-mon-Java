package com.example.demo.dto;

import com.example.demo.entity.UserEntity;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class UserProfileDto {
    private String username; // Thường là read-only, không cần validate

    @NotBlank(message = "Họ tên không được để trống")
    private String name;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    private String email;

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(regexp = "^(0[3|5|7|8|9])+([0-9]{8})$", message = "Số điện thoại không hợp lệ")
    private String phoneNumber;

    @NotBlank(message = "Địa chỉ không được để trống")
    private String address;

    private String avatar; // Sẽ được xử lý riêng khi upload, không validate ở đây

    // Chuyển đổi từ UserEntity (Database) sang UserProfileDto (API Response)
    public static UserProfileDto fromEntity(UserEntity entity) {
        if (entity == null) {
            return null;
        }
        UserProfileDto dto = new UserProfileDto();
        dto.setUsername(entity.getUsername());
        dto.setName(entity.getName());
        dto.setEmail(entity.getEmail());
        dto.setPhoneNumber(entity.getPhoneNumber());
        dto.setAddress(entity.getAddress());
        dto.setAvatar(entity.getAvatar());
        return dto;
    }
}
