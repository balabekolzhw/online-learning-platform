package com.onlinelearning.dto.request;

import lombok.Data;

@Data
public class ProfileUpdateRequest {
    private String full_name;
    private String bio;
    private String avatar;
    private String currentPassword;
    private String newPassword;
}
